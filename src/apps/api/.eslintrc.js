/**
 * Local tsconfig file for the API application
 */
module.exports = {
  ...require('config/eslint-base.js'),
  root: true,

  // parser options for typescript
  parserOptions: {
    tsconfigRootDir: __dirname,
    project: './tsconfig.json',
  },
};
