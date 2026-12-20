import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

// POST-01: a fan writes a post in a community they belong to (PRD §6.3/§6.7: fans publish content).
// The server checks the text on its own; the author is never asked to review anything.
//   clean + community on "auto"   -> published straight away
//   clean + community on "manual" -> held for the Star/admin (reason manual_approval)
//   flagged by the check          -> held for the Star/admin (reason auto_flagged)
// Text only for now: pictures arrive with uploads (and cannot be checked automatically, so they will always be held).
const body = z.object({ body: z.string().trim().min(1, 'Write something first').max(2000) }).strict()

export default defineEventHandler(async (event) => {
  const u = await requireUser(event, { onboarded: true })
  const id = readIdParam(event)
  const key = idempotencyHeader(event)
  const input = await readJsonBody(event, body)
  const replay = await findIdempotent(u.id, 'post.create', key)
  if (replay) {
    setResponseStatus(event, 201)
    const r = await loadDrop(replay, u)
    return dropView(r.drop, r.talent, true, false, r.author)
  }
  await rateLimit(event, 'fan-post', u.id, 10, 60)
  await rateLimit(event, 'fan-post-day', u.id, 100, 86400)

  const comm = await loadVisibleCommunity(id, u)
  const m = schema.membership
  const [membership] = await useDb().select().from(m).where(and(eq(m.userId, u.id), eq(m.communityId, comm.id))).limit(1)
  if (!membership || membership.status !== 'active') throw apiError('FORBIDDEN', 'Join this community to post.', { reason: 'not_member' })
  if (isAdmin(u) || (await isCommunityOwner(comm, u.id))) throw apiError('FORBIDDEN', 'Stars and admins post with POST /api/drops.')

  const screen = await screenText(input.body)
  const heldFor = screen.flagged ? 'auto_flagged' : comm.fanPostApproval === 'manual' ? 'manual_approval' : null
  const now = new Date()

  const created = await useDb().transaction(async (tx) => {
    const [row] = await tx.insert(schema.drop).values({
      communityId: comm.id, authorId: u.id, type: 'text', body: input.body, audience: 'members',
      status: heldFor ? 'pending_review' : 'published', publishAt: heldFor ? null : now, reviewReason: heldFor,
    }).returning()
    await saveIdempotent(tx, u.id, 'post.create', key, row!.id)
    if (heldFor) await notifyStarOfPendingPost(tx, comm, row!)
    else await completeMissionsFor(tx, u.id, comm.id, { kind: 'post' }) // "post in the community" missions finish by themselves
    return row!
  })
  const [tal] = comm.ownerTalentId ? await useDb().select().from(schema.talent).where(eq(schema.talent.id, comm.ownerTalentId)).limit(1) : []
  setResponseStatus(event, 201)
  return dropView(created, tal ?? null, true, false, u)
})
