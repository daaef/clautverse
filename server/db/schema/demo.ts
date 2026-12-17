import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

// DEMO MODE (temporary): copy of every email the app "sends" while NUXT_PUBLIC_DEMO_MODE=true, so testers can
// read it through GET /api/demo/emails. Drop this table (new migration) when demo mode is removed.
export const demoEmail = pgTable('demo_email', {
  id: uuid('id').primaryKey().defaultRandom(),
  to: text('to').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('demo_email_to_idx').on(t.to, t.createdAt)])
