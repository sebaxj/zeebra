/**
 * Local tsconfig file for the API application
 */
module.exports = {
    ...require('config/eslint-api.js'),

    // parser options for typescript
    parserOptions: {
        tsconfigRootDir: __dirname,
        project: './tsconfig.json',
    },
};
