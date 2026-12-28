import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'referensi', 'playwright-report', 'test-results', 'tmp', '.vercel'] },
  js.configs.recommended,
  tseslint.configs.strict,
  { languageOptions: { globals: globals.node } },
  {
    files: ['src/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat.recommended,
    languageOptions: { globals: globals.browser },
  },
  {
    // Kode server dan rumus tidak boleh bergantung pada kode browser, dan alias path tidak dikenal di Vercel.
    files: ['api/**/*.ts', 'server/**/*.ts', 'shared/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['@/*', '**/src/**'] }],
    },
  },
);
