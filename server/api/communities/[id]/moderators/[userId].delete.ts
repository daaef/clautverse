import { and, eq } from 'drizzle-orm'

// MOD-03: the Star or an admin removes a moderator; a moderator may also step down. Idempotent (204 either way).
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  const userId = getRouterParam(event, 'userId')
  if (!userId || userId.length > 100 || !/^[\w-]+$/.test(userId)) throw apiError('NOT_FOUND', 'Not found.')
  await useDb().transaction(async (tx) => {
    const comm = await loadVisibleCommunity(id, u, tx)
    const selfService = userId === u.id
    if (!selfService && !isAdmin(u) && !(await isCommunityOwner(comm, u.id, tx))) throw apiError('FORBIDDEN', 'Only the community\'s Star or an admin can remove moderators.')
    const cm = schema.communityModerator
    const removed = await tx.delete(cm).where(and(eq(cm.communityId, id), eq(cm.userId, userId))).returning()
    if (removed.length) await audit(tx, u.id, 'moderator.removed', 'community', id, { userId, selfService })
  })
  setResponseStatus(event, 204)
  return null
})
