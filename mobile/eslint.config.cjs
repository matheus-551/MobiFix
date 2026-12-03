const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
    expoConfig,
    {
        files: ['src/**/*.{ts,tsx}', 'tests/**/*.{cjs,ts,tsx}'],
        rules: {
            'one-var': ['error', 'never'],
            'padding-line-between-statements': [
                'error',
                { blankLine: 'always', prev: '*', next: ['const', 'let', 'var', 'function', 'class'] },
                { blankLine: 'always', prev: ['const', 'let', 'var', 'function', 'class'], next: '*' },
                { blankLine: 'always', prev: '*', next: ['return', 'if', 'for', 'while', 'try', 'switch'] },
                { blankLine: 'always', prev: 'block-like', next: '*' },
            ],
            'import/order': [
                'error',
                {
                    groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
                    'newlines-between': 'always',
                },
            ],
        },
    },
    {
        files: ['tests/**/*.cjs'],
        rules: { 'import/order': 'off' },
        languageOptions: { globals: { __dirname: 'readonly' } },
    },
]);
