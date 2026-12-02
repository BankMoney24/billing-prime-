import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` → normal static build for Vercel / Netlify / Cloudflare Pages.
// `npm run build:single` → one self-contained index.html (fonts and logo inlined).
const single = process.env.SINGLE === '1';

export default defineConfig({
  plugins: single ? [react(), viteSingleFile()] : [react()],
  build: single ? { assetsInlineLimit: 100_000_000, cssCodeSplit: false } : {},
});
