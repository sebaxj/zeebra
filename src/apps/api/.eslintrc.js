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
  rules: {
    '@typescript-eslint/no-this-alias': 'off',
    'max-classes-per-file': 'off',
    'consistent-return': 'off',
    'max-len': 'off',
    'import/prefer-default-export': 'off',
    '@typescript-eslint/lines-between-class-members': 'off',
    'import/order': 'off',
    'class-methods-use-this': 'off',
  },
};
