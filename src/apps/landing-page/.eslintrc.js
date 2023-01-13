/**
 * Local tsconfig file for the landing page application
 */
module.exports = {
  ...require('config/eslint-base.js'),
  extends: ['next/core-web-vitals'],
  root: true,
  settings: {
    // settings for Next.js applications
    next: {
      rootDir: ['apps/*/', 'packages/*/', '*/**'],
    },
  },
  rules: {
    // 0 = 'off', 1 = 'warn', 2 = 'error'
    '@next/next/no-html-link-for-pages': 'off',
    'react/react-in-jsx-scope': 'off',
  },
};
