import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds one self-contained page at ../orbit-forge/index.html, like every other game on the site.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: {
    outDir: '../orbit-forge',
    emptyOutDir: true,
    target: 'es2020',
  },
});
