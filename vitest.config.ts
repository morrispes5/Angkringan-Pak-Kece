import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: { name: 'unit', include: ['tests/unit/**/*.test.{ts,tsx}'], environment: 'node' },
        },
        {
          extends: true,
          test: {
            name: 'integrasi',
            include: ['tests/integrasi/**/*.test.ts'],
            environment: 'node',
            globalSetup: 'tests/integrasi/siapkan.ts',
            // Semua berkas memakai database yang sama.
            fileParallelism: false,
          },
        },
      ],
    },
  }),
);
