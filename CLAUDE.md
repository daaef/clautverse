# Project rules

## Pre-push review (mandatory)

Before any push, every new or changed component and page is reviewed against these rules.

0. **Automated gate first.** `pnpm check` (ESLint + `nuxt typecheck`) must pass. It runs on pre-push
   (husky) and in CI. Do not bypass hooks.
1. **Nuxt 4 compliance.** Follow Nuxt 4 specifics: the `app/` directory structure, auto-imports,
   `useState`/`useFetch`/`useAsyncData` conventions, layouts, SSR-safe browser access (`document`/`window`
   only in `onMounted`). Verify non-trivial or version-sensitive APIs against the `nuxt` MCP server
   (`https://nuxt.com/mcp`), not memory.
2. **Nuxt UI compliance.** Use Nuxt UI components, props, slots, `app.config.ts` theming and composables as
   documented. Verify against the `nuxt-ui` MCP server (`https://ui.nuxt.com/mcp`). No hard-coded colors:
   use theme tokens.
3. **Replace custom elements where Nuxt UI does it better.** If an existing Nuxt UI component or composable
   (or both) solves it better, update the code to use it. Custom is allowed when Nuxt UI has no equivalent
   (for example the loader-to-header logo morph); the review must say why.
4. **Review for abstraction (during the work, not only at the end).** Look for repeated markup, schemas or
   logic, and logic a second screen will certainly need. Extract it into a component, composable, route
   middleware or `shared/` util when the duplication is real; skip trivial repetition. Report what was
   extracted or flagged.
5. **State it in the review.** List each custom element that was replaced or kept, what Nuxt UI component or
   composable applies, and why. If nothing applied, say so.
6. **Older-device support.** Baseline is the `browserslist` in `package.json` (iOS/Safari 16, Chrome/Android 100,
   which covers an iPhone 8 on its last iOS). `eslint-plugin-compat` enforces it for JS/Web APIs inside `pnpm check`.
   CSS is not linted, so for every new CSS feature (view transitions, `:has()`, `aspect-ratio`, container queries,
   `color-mix`, `@property`, big `filter: blur()`, etc.) check support on caniuse/MDN, and for anything newer than the
   baseline either use a plain alternative or feature-detect with a working fallback (`@supports`, `typeof x === 'function'`).
   Prefer CSS animations/transitions over SMIL, and gradients over large blurs. Nuxt UI/Tailwind v4 itself needs Safari 16.4+,
   so below that only the loader and static content are expected to work. The review states which features were
   checked and what the fallback is. If a change can't be verified on a real old device, say so.

## Demo mode (temporary: remove when the client approves)

While no real email provider is set up, `NUXT_PUBLIC_DEMO_MODE=true` turns on:
- `GET /api/demo/emails?to=` (`server/api/demo/emails.get.ts`): the emails the app "sent" to an address, newest first
  (e.g. the sign-up code email for a tester's address). While demo mode is on, `sendEmail` keeps a copy in the
  `demo_email` table, and with no Mailtrap token that copy is the only delivery (it does not throw).
- `GET /api/demo/codes?email=` (`server/api/demo/codes.get.ts`): the newest unexpired verification / reset code for
  an email, plus `exists`, `emailVerified` and `profileComplete`.
- Both answer 404 when demo mode is off, and otherwise only to a signed-in admin (sign in as an admin in the
  API Explorer at `/docs`). Anything that can read these codes can take over any account, so never enable demo
  mode with real users.
- A "Demo mode" badge on every page (`app/components/DemoBadge.vue`, mounted in `app/app.vue`).

**To remove:** delete `server/api/demo/`, `server/utils/demo.ts`, `server/plugins/demo-warning.ts`,
`server/db/schema/demo.ts` (and its export in `schema/index.ts`), `app/components/DemoBadge.vue` and
`<DemoBadge />` in `app/app.vue`; add a migration that drops `demo_email`; remove the `demoMode` blocks from
`sendEmail` in `server/utils/email.ts`; remove `public.demoMode` from `nuxt.config.ts`, the `NUXT_PUBLIC_DEMO_MODE`
line in `.env.example`, the `/api/demo/*` paths in `openapi/clautverse.yaml` and
`tests/e2e/demo-codes.test.ts`.
