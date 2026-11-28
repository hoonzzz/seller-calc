import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

/**
 * Cloudflare Pages(정적 export + functions/)와 일반 Next.js 서버 빌드를 모두 지원하는 스마트 빌드 스크립트
 * - Cloudflare Pages 빌드 환경(CF_PAGES=1 또는 --cf 인자)에서는 Next.js 정적 HTML/사이트맵을 out/ 폴더에 생성합니다.
 * - API 라우트는 루트의 functions/api/* 가 Cloudflare 엣지 함수로 자동 배포되므로 정적 빌드 중 충돌하지 않도록 임시 분리 후 안전하게 복원합니다.
 */
const isCfExport =
  process.env.CF_PAGES === '1' ||
  process.env.STATIC_EXPORT === '1' ||
  process.argv.includes('--cf');

const rootDir = process.cwd();
const apiDir = path.join(rootDir, 'src', 'app', 'api');
const tempApiDir = path.join(rootDir, 'src', '_api_backup_during_export');

// 이전 비정상 종료 시 백업 폴더가 남아 있다면 먼저 복원
if (!fs.existsSync(apiDir) && fs.existsSync(tempApiDir)) {
  fs.renameSync(tempApiDir, apiDir);
}

let movedApi = false;
let exitCode = 0;

try {
  if (isCfExport && fs.existsSync(apiDir)) {
    console.log('📦 [Cloudflare Pages 정적 빌드 모드] 정적 HTML 추출을 위해 src/app/api를 임시 분리합니다...');
    if (fs.existsSync(tempApiDir)) {
      fs.rmSync(tempApiDir, { recursive: true, force: true });
    }
    fs.renameSync(apiDir, tempApiDir);
    movedApi = true;
  }

  const nextBin = path.join(
    rootDir,
    'node_modules',
    'next',
    'dist',
    'bin',
    'next'
  );

  const result = spawnSync(process.execPath, [nextBin, 'build'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      ...(isCfExport ? { STATIC_EXPORT: '1' } : {}),
    },
  });

  exitCode = result.status ?? 1;
} finally {
  if (movedApi && fs.existsSync(tempApiDir)) {
    fs.renameSync(tempApiDir, apiDir);
    console.log('✅ src/app/api 디렉터리 복원 완료.');
  }
}

process.exit(exitCode);
