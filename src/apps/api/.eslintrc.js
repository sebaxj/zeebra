/**
 * Local tsconfig file for the API application
 */
module.exports = {
  root: true,
  extends: ['../../node_modules/config/index.js'],

  // parser options for typescript
  parserOptions: {
    tsconfigRootDir: __dirname,
    project: './tsconfig.json',
  },
};
