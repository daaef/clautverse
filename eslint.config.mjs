// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'
import compat from 'eslint-plugin-compat'

export default withNuxt(
  // Generated tutorial site: not project source.
  { ignores: ['tutorial/**', '.data/**'] },
  // Older-device gate: flags JS/Web APIs the `browserslist` targets in package.json don't support.
  // Browser-only code behind a feature check (e.g. `typeof x === 'function'`) is accepted by the plugin.
  { ...compat.configs['flat/recommended'], files: ['app/**/*.{ts,vue}', 'shared/**/*.ts'] },
  {
    // Tests poke at loosely-typed API responses.
    files: ['tests/**'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
)
