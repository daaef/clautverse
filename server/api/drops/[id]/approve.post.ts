import { eq } from 'drizzle-orm'

// POST-03: the Star or an admin approves a held fan post; it is published and the author is told.
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  const row = await useDb().transaction(async (tx) => {
    const r = await loadDrop(id, u, tx, true)
    if (!r.canReview) throw apiError('FORBIDDEN', 'Only the community\'s talent can review posts.')
    if (r.drop.status !== 'pending_review') throw apiError('INVALID_STATE', 'This post is not waiting for review.')
    const now = new Date()
    const [updated] = await tx.update(schema.drop).set({ status: 'published', publishAt: now, reviewedBy: u.id, reviewedAt: now })
      .where(eq(schema.drop.id, id)).returning()
    await decidePendingPost(tx, u, updated!, 'post.approved', r.drop.reviewReason)
    if (updated!.authorId) await completeMissionsFor(tx, updated!.authorId, updated!.communityId, { kind: 'post' })
    return updated!
  })
  const r = await loadDrop(id, u)
  return dropView(row, r.talent, true, false, r.author)
})
