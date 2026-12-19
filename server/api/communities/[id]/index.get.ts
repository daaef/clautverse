// COM-02
export default defineEventHandler(async (event) => {
  const id = readIdParam(event)
  const viewer = await optionalUser(event)
  if (!viewer) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const c = await loadVisibleCommunity(id, viewer)
  const mine = await viewerMemberships(viewer?.id, [c.id])
  return communityDetailView(c, mine.get(c.id))
})
