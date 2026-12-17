import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsconfig usa jsx: preserve (lo exige Next); Vitest transforma JSX por su cuenta.
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    globals: true,
    environment: 'node',
    env: { TZ: 'UTC' },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      include: ['src/**/*.ts', 'src/**/*.tsx'],
      exclude: [
        'src/**/__tests__/**',
        'src/**/*.test.ts',
        'src/app/layout.tsx',
        'src/app/page.tsx',
        // Presentación pura de la pantalla de ingreso (la lógica está probada en lib/auth y api/auth).
        'src/app/auth/login/page.tsx',
        'src/app/auth/login/formulario-login.tsx',
        // Presentación pura del chat del asistente (la lógica está probada en lib/asistente).
        'src/app/red/herramientas/asistente/chat-asistente.tsx',
      ],
      // Mínimo exigido por CLAUDE.md (mandato 3).
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 80,
      },
    },
  },
});
