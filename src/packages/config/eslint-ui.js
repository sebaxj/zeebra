/**
 * ESLINT configuration for Frontend applications
 */
module.exports = {
    extends: ['eslint:recommended', 'prettier'],
    settings: {
        // settings for Next.js applications
        next: {
            rootDir: ['apps/*/', 'packages/*/'],
        },
    },
    rules: {
        // TODO: add more rules?
        // 0 = 'off', 1 = 'warn', 2 = 'error'
        '@next/next/no-html-link-for-pages': 'off',
        'react/react-in-jsx-scope': 'off',
        'no-console': 1,
        'no-unreachable': 2,
        'no-unreachable-loop': 2,
        'react/no-multi-comp': [2, { ignoreStateless: false }],
    },
    env: {
        browser: true,
        es2021: true,
        jest: true,
        node: true,
    },
};
