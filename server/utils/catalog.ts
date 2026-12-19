import { eq, inArray } from 'drizzle-orm'

export const list = <T>(items: T[]) => ({ items, nextCursor: null as string | null })

const uniq = <T>(xs: T[]) => [...new Set(xs)]

export interface Selections { categoryId?: string | null, categoryIds?: string[], notifyCategoryIds?: string[], countryId?: string | null, showIds?: string[], seasonIds?: string[], talentIds?: string[] }

/** Checks every picked ID exists and is selectable; throws VALIDATION_FAILED with per-field details. */
export async function validateSelections(sel: Selections) {
  const db = useDb()
  const fields: Record<string, string> = {}
  // Interests: one or more, the first is the primary that the show, country and Star steps follow.
  const categoryIds = uniq(sel.categoryIds ?? (sel.categoryId ? [sel.categoryId] : []))
  const primary = categoryIds[0] ?? null
  if (categoryIds.length) {
    const rows = await db.select().from(schema.category).where(inArray(schema.category.id, categoryIds))
    const byId = new Map(rows.map(r => [r.id, r]))
    categoryIds.forEach((id, i) => {
      const c = byId.get(id)
      const key = categoryIds.length === 1 ? 'categoryId' : `categoryIds[${i}]`
      if (!c) fields[key] = 'unknown'
      else if (!c.active) fields[key] = 'inactive'
    })
  }
  if (sel.countryId) {
    const [c] = await db.select({ id: schema.country.id }).from(schema.country).where(eq(schema.country.id, sel.countryId))
    if (!c) fields.countryId = 'unknown'
  }
  const showIds = uniq(sel.showIds ?? [])
  if (showIds.length) {
    const rows = await db.select().from(schema.show).where(inArray(schema.show.id, showIds))
    const byId = new Map(rows.map(r => [r.id, r]))
    showIds.forEach((id, i) => {
      const s = byId.get(id)
      if (!s) fields[`showIds[${i}]`] = 'unknown'
      else if (!s.active) fields[`showIds[${i}]`] = 'inactive'
      else if (primary && s.categoryId !== primary) fields[`showIds[${i}]`] = 'not_in_category'
      else if (sel.countryId && s.countryId !== sel.countryId) fields[`showIds[${i}]`] = 'not_in_country'
    })
  }
  const seasonIds = uniq(sel.seasonIds ?? [])
  if (seasonIds.length) {
    const rows = await db.select().from(schema.season).where(inArray(schema.season.id, seasonIds))
    const byId = new Map(rows.map(r => [r.id, r]))
    seasonIds.forEach((id, i) => {
      const s = byId.get(id)
      if (!s) fields[`seasonIds[${i}]`] = 'unknown'
      else if (!showIds.includes(s.showId)) fields[`seasonIds[${i}]`] = 'not_in_selected_shows'
    })
  }
  // "Notify me" interests are the ones that are not open yet; an open one belongs in categoryIds.
  const notifyCategoryIds = uniq(sel.notifyCategoryIds ?? [])
  if (notifyCategoryIds.length) {
    const rows = await db.select().from(schema.category).where(inArray(schema.category.id, notifyCategoryIds))
    const byId = new Map(rows.map(r => [r.id, r]))
    notifyCategoryIds.forEach((id, i) => {
      const c = byId.get(id)
      if (!c) fields[`notifyCategoryIds[${i}]`] = 'unknown'
      else if (c.active) fields[`notifyCategoryIds[${i}]`] = 'already_open'
    })
  }
  const talentIds = uniq(sel.talentIds ?? [])
  if (talentIds.length) {
    const rows = await db.select({ id: schema.talent.id, categoryId: schema.talent.categoryId }).from(schema.talent).where(inArray(schema.talent.id, talentIds))
    const byId = new Map(rows.map(r => [r.id, r]))
    talentIds.forEach((id, i) => {
      const t = byId.get(id)
      if (!t) fields[`talentIds[${i}]`] = 'unknown'
      else if (primary && t.categoryId !== primary) fields[`talentIds[${i}]`] = 'not_in_category'
    })
  }
  if (Object.keys(fields).length) throw apiError('VALIDATION_FAILED', 'Some selections are invalid.', { fields })
  return { categoryId: primary, categoryIds, notifyCategoryIds, countryId: sel.countryId ?? null, showIds, seasonIds, talentIds }
}
