// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  // Generated tutorial site: not project source.
  { ignores: ['tutorial/**', '.data/**'] },
  {
    // Tests poke at loosely-typed API responses.
    files: ['tests/**'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
)
