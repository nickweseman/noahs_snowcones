import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

function getBuildSha(): string {
  const cfSha = process.env.CF_PAGES_COMMIT_SHA?.trim();
  if (cfSha) return cfSha.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return 'local';
  }
}

const buildSha = getBuildSha();

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD_SHA__: JSON.stringify(buildSha),
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
