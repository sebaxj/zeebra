/**
 * Local tsconfig file for the landing page application
 */

module.exports = {
  root: true,
  plugins: ['react'],
  extends: ['../config/index.js', 'airbnb/hooks'],
  parserOptions: {
    ecmaVersion: 2020,
    project: './tsconfig.json',
  },
  rules: {
    // 0 = 'off', 1 = 'warn', 2 = 'error'
    '@typescript-eslint/no-explicit-any': 'error',
    // to enforce using type for object type definitions, can be type or interface
    '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
    'no-use-before-define': 'off',
    'react/jsx-filename-extension': 'off',
    'react/prop-types': 'off',
    'comma-dangle': 'off',
  },
};
