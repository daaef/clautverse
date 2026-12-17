import { parse } from 'yaml'

// Serves openapi/clautverse.yaml as JSON for the /docs API Explorer, enriched
// with `xServices` per operation — derived by scanning the real route files
// and server/utils exports, so it stays accurate as the code changes.
//
// The files are read from Nitro server assets (see `nitro.serverAssets` in nuxt.config.ts), not from
// disk: a serverless deployment (Vercel) does not ship the project folders next to the server.
let cached: Record<string, unknown> | null = null

const METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options'])

// Human labels for server/utils/* files (keyed by util filename).
const UTIL_LABELS: Record<string, string> = {
  'db.ts': 'PostgreSQL · Drizzle',
  'auth.ts': 'Session guard',
  'admin.ts': 'Admin guard',
  'rate-limit.ts': 'Rate limiting',
  'validate.ts': 'Zod validation',
  'cursor.ts': 'Cursor pagination',
  'paginate.ts': 'Cursor pagination',
  'email.ts': 'Mailtrap email',
  'notifications.ts': 'Notifications',
  'api-error.ts': 'Error envelope',
  'cron.ts': 'Cron auth',
  'demo.ts': 'Demo mode (temporary)',
  'auth-messages.ts': 'Friendly auth errors',
  'vercel-origins.ts': 'Trusted origins',
  'age.ts': 'Age rules',
  'catalog.ts': 'Catalog domain',
  'community.ts': 'Community domain',
  'drops.ts': 'Drops domain',
  'missions.ts': 'Missions domain',
  'onboarding.ts': 'Onboarding domain',
  'reports.ts': 'Reports domain',
  'talent-applications.ts': 'Applications domain',
  'talentProfile.ts': 'Talent profile domain',
  'watchParties.ts': 'Watch parties domain',
}

/** Every file of a server-asset mount as `relative/path.ts` → source text. */
async function readAssets(baseName: string) {
  const storage = useStorage(`assets:${baseName}`)
  const files = new Map<string, string>()
  for (const key of await storage.getKeys()) {
    const raw = await storage.getItem(key)
    if (raw == null) continue
    // Text assets (the .yaml) come back as strings, other files (.ts sources) as raw bytes.
    files.set(key.replace(/:/g, '/'), typeof raw === 'string' ? raw : new TextDecoder().decode(raw as Uint8Array))
  }
  return files
}

// util filename → exported function names → label, so auto-imported helpers
// (requireUser, rateLimit, useDb…) can be detected inside route source.
function utilExports(utils: Map<string, string>) {
  const fnToLabel = new Map<string, string>()
  for (const [file, src] of utils) {
    if (!file.endsWith('.ts')) continue
    const name = file.split('/').pop()!
    const label = UTIL_LABELS[name] ?? `${name.replace(/\.ts$/, '')} domain`
    for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function|const|let)\s+(\w+)/g)) {
      fnToLabel.set(m[1]!, label)
    }
  }
  return fnToLabel
}

// route filename → OpenAPI path + method. [id] → {id}, index.x → dir, catch-all → prefix.
function routeKey(file: string) {
  const rel = ('/' + file).replace(/\.ts$/, '')
  const segs = rel.split('/').filter(Boolean)
  let method: string | null = null
  const last = segs[segs.length - 1]!
  const dot = last.lastIndexOf('.')
  if (dot > 0 && METHODS.has(last.slice(dot + 1))) {
    method = last.slice(dot + 1)
    segs[segs.length - 1] = last.slice(0, dot)
  }
  const parts = segs
    .map(s => s === 'index' ? '' : s.replace(/^\[\.\.\.(.+)\]$/, '*').replace(/^\[(.+)\]$/, '{$1}'))
    .filter(Boolean)
  return { path: '/api/' + parts.join('/'), method, catchAll: rel.includes('[...') }
}

function servicesPerRoute(api: Map<string, string>, utils: Map<string, string>) {
  const fnToLabel = utilExports(utils)
  const byOp = new Map<string, Set<string>>() // `${method} ${path}` → labels
  const catchAll: { prefix: string, labels: Set<string> }[] = []

  for (const [file, src] of api) {
    if (!file.endsWith('.ts')) continue
    const labels = new Set<string>()
    for (const [fn, label] of fnToLabel) {
      if (new RegExp(`\\b${fn}\\b`).test(src)) labels.add(label)
    }
    if (/from\s+['"]drizzle-orm['"]/.test(src)) labels.add('PostgreSQL · Drizzle')
    if (/from\s+['"]zod['"]/.test(src)) labels.add('Zod validation')
    if (/\bmailtrap\b|sendEmail/i.test(src)) labels.add('Mailtrap email')
    if (/\bauth\.api\b|\[\.{3}all\]/.test(src)) labels.add('Better Auth')
    if (/idempotency|Idempotency-Key/i.test(src)) labels.add('Idempotency')

    const { path, method, catchAll: isCatchAll } = routeKey(file)
    if (isCatchAll) catchAll.push({ prefix: path.replace(/\/\*$/, '').replace(/\/$/, ''), labels })
    else if (method) {
      const key = `${method} ${path}`
      byOp.set(key, new Set([...(byOp.get(key) ?? []), ...labels]))
    }
  }
  return { byOp, catchAll }
}

async function buildSpec() {
  const yaml = await useStorage('assets:docs-openapi').getItem<string>('clautverse.yaml')
  if (!yaml) throw new Error('openapi/clautverse.yaml is not bundled')
  const spec = parse(String(yaml)) as Record<string, unknown>
  const { byOp, catchAll } = servicesPerRoute(await readAssets('docs-api'), await readAssets('docs-utils'))

  const paths = (spec.paths ?? {}) as Record<string, Record<string, Record<string, unknown>>>
  for (const [path, item] of Object.entries(paths)) {
    for (const method of Object.keys(item)) {
      const labels = new Set(byOp.get(`${method} ${path}`) ?? [])
      for (const c of catchAll) {
        if (path.startsWith(c.prefix + '/')) c.labels.forEach(l => labels.add(l))
      }
      const op = item[method]
      if (op && labels.size) op['x-services'] = [...labels].sort()
    }
  }
  return spec
}

export default defineEventHandler(async () => {
  try {
    // In dev the files change while you work, so only cache in production.
    if (import.meta.dev || !cached) cached = await buildSpec()
    return cached
  }
  catch (err) {
    console.error('[docs] could not build the OpenAPI spec:', err)
    throw createError({ statusCode: 500, statusMessage: 'OpenAPI spec unavailable' })
  }
})
