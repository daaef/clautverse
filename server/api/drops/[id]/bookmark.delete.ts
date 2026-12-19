import { and, eq } from 'drizzle-orm'

// BKM-02: remove a post from my bookmarks. Removing one that is not saved is a no-op.
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  await useDb().delete(schema.dropBookmark).where(and(eq(schema.dropBookmark.userId, u.id), eq(schema.dropBookmark.dropId, id)))
  return { dropId: id, bookmarked: false }
})
