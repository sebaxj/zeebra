/**
 * Local tsconfig file for the landing page application
 */
module.exports = {
  root: true,
  extends: ['../../node_modules/config/index.js', 'airbnb/hooks', 'plugin:@next/next/recommended'],
  settings: {
    // settings for Next.js applications
    next: {
      rootDir: __dirname,
    },
  },
  // parser options for typescript
  parserOptions: {
    tsconfigRootDir: __dirname,
    project: './tsconfig.json',
  },

  rules: {
    // 0 = 'off', 1 = 'warn', 2 = 'error'
    '@next/next/no-html-link-for-pages': 'off',
    'react/react-in-jsx-scope': 'off',
    '@typescript-eslint/no-explicit-any': 'error',
    // to enforce using type for object type definitions, can be type or interface
    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
    'no-use-before-define': 'off',
    'react/jsx-filename-extension': 'off',
    'react/prop-types': 'off',
    'comma-dangle': 'off',
    'react/jsx-props-no-spreading': 'off',
  },
};
