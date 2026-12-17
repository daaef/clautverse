// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  experimental: { viewTransition: true },
  devtools: { enabled: true },
  css: ['~/assets/css/docs.css','~/assets/css/main.css'],
  // Hero feature icons (Iconsax, filled when active / outline when not) live in app/assets/icons and render with <UIcon name="i-cv-...">.
  icon: {
    customCollections: [{ prefix: 'cv', dir: './app/assets/icons' }],
    clientBundle: { icons: ['cv:users', 'cv:users-outline', 'cv:smartlock', 'cv:smartlock-outline', 'cv:magic-star', 'cv:magic-star-outline'] },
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
