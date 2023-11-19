/**
 * Eslint configuration
 */

module.exports = {
  root: true,
  extends: ['../config/index.js'],
  parserOptions: {
    ecmaVersion: 2020,
    project: './tsconfig.json',
  },
  rules: {
    // 0 = 'off', 1 = 'warn', 2 = 'error'
    '@typescript-eslint/no-explicit-any': 'error',
    // to enforce using type for object type definitions, can be type or interface
    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
    '@typescript-eslint/lines-between-class-members': 'off',
    'no-use-before-define': 'off',
    'comma-dangle': 'off',
    'max-classes-per-file': 'off',
    '@typescript-eslint/no-namespace': 'off',
  },
};
