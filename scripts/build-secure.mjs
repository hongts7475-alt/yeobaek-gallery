// Windows 사용자 경로에 '#' 문자가 포함된 경우(C:\Users\#\...) Vite가 realpathSync 이후
// '#'을 URL 프래그먼트로 오인해 EISDIR 오류를 냅니다.
// 이를 우회하기 위해 '#'이 없는 C:\Temp 스테이징 디렉터리에서 안전하게 빌드한 뒤 dist/를 회수합니다.
// Linux/GitHub Actions 등 '#'이 없는 환경에서는 현재 폴더에서 직접 실행합니다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const needsCleanStage = process.platform === 'win32' && ROOT.includes('#');

if (!needsCleanStage) {
  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  execFileSync(process.execPath, [viteBin, 'build'], { cwd: ROOT, stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'obfuscate-dist.mjs')], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  process.exit(0);
}

const baseTemp = fs.existsSync('C:\\Temp') ? 'C:\\Temp' : 'C:\\';
const stageDir = path.join(baseTemp, `yeobaek-stage-${process.pid}`);
const nmLink = path.join(stageDir, 'node_modules');

try {
  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  for (const item of ['index.html', 'manifest.json', '.nojekyll', 'sw.js', 'vite.config.js', 'package.json', 'src', 'public', 'scripts']) {
    const srcPath = path.join(ROOT, item);
    if (fs.existsSync(srcPath)) {
      fs.cpSync(srcPath, path.join(stageDir, item), { recursive: true });
    }
  }
  fs.symlinkSync(path.join(ROOT, 'node_modules'), nmLink, 'junction');
  console.log(`[build-secure] Windows '#' 경로 호환 스테이징 빌드 시작: ${stageDir}`);

  const viteBin = path.join(stageDir, 'node_modules', 'vite', 'bin', 'vite.js');
  execFileSync(process.execPath, [viteBin, 'build'], { cwd: stageDir, stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(stageDir, 'scripts', 'obfuscate-dist.mjs')], {
    cwd: stageDir,
    stdio: 'inherit',
  });

  const outDist = path.join(ROOT, 'dist');
  fs.rmSync(outDist, { recursive: true, force: true });
  fs.cpSync(path.join(stageDir, 'dist'), outDist, { recursive: true });
  console.log(`[build-secure] dist/ 회수 완료: ${outDist}`);
} finally {
  if (fs.existsSync(nmLink)) {
    try {
      fs.unlinkSync(nmLink);
    } catch {
      // ignore
    }
  }
  try {
    fs.rmSync(stageDir, { recursive: true, force: true });
  } catch {
    // ignore
  }
}
