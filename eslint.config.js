import antfu from '@antfu/eslint-config'

export default antfu({
  type: 'app',
  typescript: true,
  stylistic: {
    indent: 2,
    quotes: 'single',
    semi: false,
  },
  rules: {
    'no-console': 'off',
    'node/prefer-global/process': 'off',
  },
})
