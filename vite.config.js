import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `vite build` → dist/ for GitHub Pages (relative paths, works under /<repo>/).
// `vite build --mode single` → dist-single/index.html, one self-contained file.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 800,
  },
  test: { environment: 'node' },
}));
