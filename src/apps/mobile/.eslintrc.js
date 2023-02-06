module.exports = {
  root: true,
  plugins: ['react', '@typescript-eslint'],
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:@typescript-eslint/recommended',
    'airbnb',
    'airbnb/hooks',
    'airbnb-typescript',
    'prettier/prettier',
    // 'plugin:prettier/recommended',
  ],
  // parser options for typescript
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: './tsconfig.json',
    sourceType: 'module',
  },
  rules: {
    // 0 = 'off', 1 = 'warn', 2 = 'error'
    '@typescript-eslint/no-explicit-any': 'warn',
    // to enforce using type for object type definitions, can be type or interface
    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
    'no-console': 'warn',
    'no-unreachable': 'error',
    'no-unreachable-loop': 'error',
    'no-use-before-define': 'off',
    'react/jsx-filename-extension': 'off',
    'react/prop-types': 'off',
    'comma-dangle': 'off',
    'no-underscore-dangle': 'off',
  },
  env: {
    jest: true,
    node: true,
  },
};
