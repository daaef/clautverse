import { asc, eq } from 'drizzle-orm'

// MOD-01: the community's moderators. Visible to the Star, admins and the moderators themselves.
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  const comm = await loadVisibleCommunity(id, u)
  if (!(await canModerate(comm, u))) throw apiError('FORBIDDEN', 'Only the community\'s Star or moderators can see this.')
  const cm = schema.communityModerator
  const rows = await useDb().select({ cm, user: schema.user }).from(cm).innerJoin(schema.user, eq(schema.user.id, cm.userId))
    .where(eq(cm.communityId, id)).orderBy(asc(cm.createdAt), asc(cm.userId))
  return list(rows.map(r => ({ user: publicUser(r.user), addedAt: r.cm.createdAt.toISOString() })))
})
