import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // relative assets: the build works on any GitHub Pages path
  base: './',
  plugins: [react()],
  // the version shown in the footer comes from package.json, the single source
  define: { __APP_VERSION__: JSON.stringify((JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
});
