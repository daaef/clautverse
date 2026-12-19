// https://nuxt.com/docs/api/configuration/nuxt-config
const SESSION_PAGE_HEADERS = { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' }

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  experimental: { viewTransition: true },
  devtools: { enabled: true },
  css: ['~/assets/css/docs.css','~/assets/css/main.css'],
  // Iconsax icons (hero features, app shell) live in app/assets/icons; every colour is currentColor so text colour themes them and render with <UIcon name="i-cv-...">.
  icon: {
    customCollections: [{ prefix: 'cv', dir: './app/assets/icons' }],
    clientBundle: {
      icons: [
        'cv:users', 'cv:users-outline', 'cv:smartlock', 'cv:smartlock-outline', 'cv:magic-star', 'cv:magic-star-outline',
        // App shell: always on screen, so they ship with the page instead of loading one by one.
        'cv:home', 'cv:discover', 'cv:missions', 'cv:missions-outline', 'cv:more', 'cv:notification', 'cv:profile', 'cv:back', 'cv:saved',
      ],
    },
  },
  colorMode: {
    preference: 'dark',
    fallback: 'dark'
  },
  modules: ['@nuxt/ui', '@nuxt/image', '@nuxt/eslint'],
  // @nuxt/fonts (bundled with @nuxt/ui) downloads and self-hosts these from Fontshare
  fonts: {
    families: [
      { name: 'Clash Display', provider: 'fontshare', weights: [500, 600, 700] },
      { name: 'Switzer', provider: 'fontshare', weights: [400, 500, 600, 700] },
    ],
  },
  runtimeConfig: {
    databaseUrl: '',
    betterAuthSecret: '',
    betterAuthUrl: 'http://localhost:3000',
    mailtrapApiToken: '',
    mailtrapInboxId: '',
    emailFrom: 'Clautverse <no-reply@clautverse.local>',
    cursorSecret: '',
    appVersion: 'dev',
    authRateLimitEnabled: true,
    cronSecret: '',
    public: {
      // DEMO MODE (temporary): NUXT_PUBLIC_DEMO_MODE=true enables /api/demo/* and shows the Demo badge.
      demoMode: false,
    },
  },
  // Pages whose content depends on the session must never be cached or shared (CDN, browser, proxy):
  // a guest's landing page served to a signed-in user, or a user's feed served to a guest, is the failure to rule out.
  // Page payloads (_payload.json) inherit these rules. Never prerender or `swr` these routes.
  routeRules: {
    '/': { headers: SESSION_PAGE_HEADERS },
    '/auth/**': { headers: SESSION_PAGE_HEADERS },
    '/onboarding': { headers: SESSION_PAGE_HEADERS },
    '/api/me': { headers: SESSION_PAGE_HEADERS },
  },
  nitro: {
    errorHandler: '~~/server/error-handler.ts',
    // The /docs API Explorer reads these at runtime; bundling them makes it work on serverless hosts (Vercel).
    serverAssets: [
      { baseName: 'docs-openapi', dir: './openapi' },
      { baseName: 'docs-api', dir: './server/api' },
      { baseName: 'docs-utils', dir: './server/utils' },
    ],
  },
})
