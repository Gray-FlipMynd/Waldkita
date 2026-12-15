import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

function swPrecachePlugin() {
  return {
    name: 'waldkita-sw-precache',
    closeBundle() {
      const distDir = path.resolve(__dirname, '../dist-waldkita');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(swPath) || !fs.existsSync(assetsDir)) return;
      const files = fs.readdirSync(assetsDir).filter(f => f.endsWith('.js') || f.endsWith('.css')).sort();
      const lines = files.map(f => `  './assets/${f}',`).join('\n');
      const sw = fs.readFileSync(swPath, 'utf8').replace('/*__VITE_PRECACHE__*/', lines);
      fs.writeFileSync(swPath, sw, 'utf8');
    }
  };
}

export default defineConfig({
  root: __dirname,
  base: './',
  publicDir: 'public',
  build: {
    outDir: '../dist-waldkita',
    emptyOutDir: true
  },
  plugins: [swPrecachePlugin()]
});
