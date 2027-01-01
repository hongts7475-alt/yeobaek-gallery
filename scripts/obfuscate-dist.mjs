// Vite 빌드 직후 특허 엔진(patent-core)과 결제 검증(billing-core) 청크만 정밀 난독화하고,
// dist/public/, manifest.json, .nojekyll 및 해시 에셋이 주입된 dist/sw.js를 완성합니다.
import fs from 'node:fs';
import path from 'node:path';
import JavaScriptObfuscator from 'javascript-obfuscator';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(DIST, 'assets');

if (!fs.existsSync(ASSETS)) {
  console.error('[obfuscate-dist] dist/assets 폴더가 없습니다. 먼저 vite build를 실행하세요.');
  process.exit(1);
}

const TARGET_PREFIXES = ['patent-core-', 'billing-core-'];
const assetFiles = fs.readdirSync(ASSETS);
let obfuscatedCount = 0;

for (const file of assetFiles) {
  if (!file.endsWith('.js')) continue;
  if (!TARGET_PREFIXES.some((prefix) => file.startsWith(prefix))) continue;

  const fullPath = path.join(ASSETS, file);
  const src = fs.readFileSync(fullPath, 'utf8');

  // iOS Safari / Web Crypto / Canvas Uint8Array 호환성을 유지하는 안전 난독화 프로파일
  const result = JavaScriptObfuscator.obfuscate(src, {
    compact: true,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 0.4,
    deadCodeInjection: false,
    debugProtection: false,
    disableConsoleOutput: false, // Terser drop_console이 이미 빌드 시 console을 제거함 (런타임 전역 console 훼손 방지)
    identifierNamesGenerator: 'hexadecimal',
    renameGlobals: false, // ES Module export 심볼 보존
    rotateStringArray: true,
    selfDefending: false, // Safari/PWA 환경 깨짐 방지
    shuffleStringArray: true,
    splitStrings: true,
    splitStringsChunkLength: 10,
    stringArray: true,
    stringArrayEncoding: ['base64'],
    stringArrayThreshold: 0.85,
    target: 'browser',
    reservedStrings: ['yBKc', 'YBANALOG', 'YBPNG', 'YBLAYOUT', 'YBVAULT', 'YEOBAEK'],
  });

  fs.writeFileSync(fullPath, result.getObfuscatedCode(), 'utf8');
  obfuscatedCount += 1;
  console.log(`[obfuscate-dist] 난독화 완료: assets/${file}`);
}

// public/ 폴더 전체를 dist/public/로 보존 복사 (./public/icons, ./public/samples 경로 100% 유지)
const publicSrc = path.join(ROOT, 'public');
const publicDest = path.join(DIST, 'public');
if (fs.existsSync(publicSrc)) {
  fs.cpSync(publicSrc, publicDest, { recursive: true });
  console.log('[obfuscate-dist] dist/public/ 정적 에셋 복사 완료');
}

// manifest.json 및 .nojekyll 복사
for (const metaFile of ['manifest.json', '.nojekyll']) {
  const srcFile = path.join(ROOT, metaFile);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, path.join(DIST, metaFile));
  }
}

// sw.js 복사 및 해시된 빌드 에셋 자동 주입
const swSrc = path.join(ROOT, 'sw.js');
if (fs.existsSync(swSrc)) {
  const builtAssetUrls = assetFiles
    .filter((f) => /\.(js|css|woff2?|png|svg|webp|jpg)$/i.test(f))
    .map((f) => `  './assets/${f}',`)
    .join('\n');

  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 12);
  let swText = fs.readFileSync(swSrc, 'utf8');
  swText = swText.replace(/const CACHE_NAME = ['"][^'"]+['"];/, `const CACHE_NAME = 'yeobaek-pwa-v8-${stamp}';`);
  swText = swText.replace('/*__VITE_ASSETS__*/', builtAssetUrls);
  fs.writeFileSync(path.join(DIST, 'sw.js'), swText, 'utf8');
  console.log(`[obfuscate-dist] dist/sw.js 캐시 목록 갱신 완료 (${assetFiles.length}개 에셋)`);
}

console.log(`[obfuscate-dist] 전체 완료 (난독화 청크 ${obfuscatedCount}개)`);
