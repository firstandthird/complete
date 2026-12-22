import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const { dependencies } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));

export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  return {
    publicDir: 'test/fixtures',
    build: {
      copyPublicDir: false,
      emptyOutDir: !standalone,
      lib: {
        entry: 'index.js',
        name: 'Complete',
        formats: standalone ? ['iife'] : ['es', 'cjs'],
        fileName: format => ({ es: 'complete.js', cjs: 'complete.cjs', iife: 'complete.bundle.js' })[format]
      },
      rolldownOptions: {
        external: standalone ? [] : Object.keys(dependencies)
      }
    }
  };
});
