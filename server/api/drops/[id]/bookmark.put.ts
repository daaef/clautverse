// BKM-01: save a post to my bookmarks. Only posts I am allowed to read; saving twice is a no-op.
export default defineEventHandler(async (event) => {
  const u = await requireUser(event, { onboarded: true })
  const id = readIdParam(event)
  await rateLimit(event, 'bookmark', u.id, 120, 60)
  const r = await loadDrop(id, u)
  if (!isLive(r.drop)) throw apiError('INVALID_STATE', 'This post is not published.')
  if (!r.canSee) throw apiError('FORBIDDEN', 'Join to unlock this post.', { reason: 'locked' })
  await useDb().insert(schema.dropBookmark).values({ userId: u.id, dropId: id }).onConflictDoNothing()
  return { dropId: id, bookmarked: true }
})
