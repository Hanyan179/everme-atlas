import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const rootDir = dirname(fileURLToPath(import.meta.url));
const parentModules = resolve(rootDir, '../../node_modules');
const fsAllow = existsSync(parentModules) ? [rootDir, parentModules] : [rootDir];

export default defineConfig({
  root: rootDir,
  publicDir: resolve(rootDir, 'public'),
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 14100,
    strictPort: true,
    fs: {
      allow: fsAllow,
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 14100,
    strictPort: true,
  },
  build: {
    outDir: resolve(rootDir, 'dist'),
    emptyOutDir: true,
  },
});
