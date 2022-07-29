/**
 * ESLINT configuration for the API application (Typscript)
 */
module.exports = {
    extends: [
        'eslint:recommended',
        'plugin:@typescript-eslint/eslint-recommended',
        'plugin:@typescript-eslint/recommended',
        'prettier',
    ],
    root: true,
    parser: '@typescript-eslint/parser',
    parserOptions: {
        tsconfigRootDir: __dirname,
        project: './tsconfig.json',
    },
    plugins: ['@typescript-eslint'],
    rules: {
        // TODO: add more rules?
        // 0 = 'off', 1 = 'warn', 2 = 'error'
        '@typescript-eslint/no-var-requires': 0,
        '@typescript-eslint/no-unused-vars': 1,
        '@typescript-eslint/strict-boolean-expressions': [
            2,
            {
                allowString: false,
                allowNumber: false,
            },
        ],
        'no-console': 1,
        'no-unreachable': 2,
        'no-unreachable-loop': 2,
    },
    settings: {},
    env: {
        browser: true,
        node: true,
        es2021: true,
        jest: true,
    },
};
