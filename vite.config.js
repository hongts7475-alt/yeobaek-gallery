import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages 하위 경로(/yeobaek-gallery/) 및 오프라인 PWA 상대 경로 호환
  base: './',
  // index.html / manifest.json / db.js가 './public/...' 경로를 사용하므로
  // Vite 기본 복사 대신 scripts/obfuscate-dist.mjs가 dist/public/ 구조를 그대로 보존 복사합니다.
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false, // 프로덕션 소스맵 생성 금지 (원본 코드 노출 차단)
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        passes: 2,
      },
      mangle: {
        toplevel: true,
      },
      format: {
        comments: false,
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('patentEngine')) return 'patent-core';
          if (id.includes('billing') || id.includes('polarConfig')) return 'billing-core';
          return undefined;
        },
      },
    },
  },
});
