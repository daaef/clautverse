import { z } from 'zod'

// FBK-01: "Send Feedback". Signed-in fans only; a few a day; admins read them (FBK-02).
const body = z.object({
  kind: z.enum(['idea', 'problem', 'other']),
  message: z.string().trim().min(5, 'Tell us a little more').max(1000),
}).strict()

export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  await rateLimit(event, 'feedback', u.id, 5, 3600)
  const input = await readJsonBody(event, body)
  const [row] = await useDb().insert(schema.feedback).values({ userId: u.id, kind: input.kind, message: input.message }).returning()
  setResponseStatus(event, 201)
  return { id: row!.id, kind: row!.kind, createdAt: row!.createdAt.toISOString() }
})
