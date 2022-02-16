module.exports = {
    extends: [
        'eslint:recommended',
        'plugin:@typescript-eslint/eslint-recommended',
        'plugin:@typescript-eslint/recommended',
        'prettier',
    ],
    root: true,
    parser: '@typescript-eslint/parser',
    plugins: ['@typescript-eslint'],
    rules: {
        // 0 = off, 1 = warning, 2 = warning
        '@typescript-eslint/no-var-requires': 0,
        '@typescript-eslint/no-unused-vars': 1,
    },
    settings: {},
    env: {
        browser: true,
        node: true,
        es2021: true,
        jest: true,
    },
};
