/**
 * Generic ESLINT configuration
 */
module.exports = {
    extends: ['eslint:recommended', 'prettier'],
    settings: {},
    rules: {
        // TODO: add more rules?
        // 0 = 'off', 1 = 'warn', 2 = 'error'
        'no-console': 1,
        'no-unreachable': 2,
        'no-unreachable-loop': 2,
    },
    env: {
        browser: true,
        es2021: true,
        jest: true,
        node: true,
    },
};
