import { eq } from 'drizzle-orm'

// POST-04: the Star or an admin rejects a held fan post; it stays hidden and the author is told (no reason is shared).
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  const row = await useDb().transaction(async (tx) => {
    const r = await loadDrop(id, u, tx, true)
    if (!r.canReview) throw apiError('FORBIDDEN', 'Only the community\'s talent can review posts.')
    if (r.drop.status !== 'pending_review') throw apiError('INVALID_STATE', 'This post is not waiting for review.')
    const [updated] = await tx.update(schema.drop).set({ status: 'rejected', reviewedBy: u.id, reviewedAt: new Date() })
      .where(eq(schema.drop.id, id)).returning()
    await decidePendingPost(tx, u, updated!, 'post.rejected', r.drop.reviewReason)
    return updated!
  })
  const r = await loadDrop(id, u)
  return dropView(row, r.talent, true, false, r.author)
})
