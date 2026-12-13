#!/usr/bin/env node
/**
 * Android AAB 빌드 + 자동 저장
 *
 *   npm run build:aab
 *
 * 1. app.json 의 version / android.versionCode 를 읽어 파일명을 결정한다.
 * 2. 커밋된 HEAD 를 깨끗한 임시 worktree 로 꺼내 EAS 클라우드(production 프로필)에서 AAB 를 빌드한다.
 *    - 로컬 android/ (gitignore, 오래된 prebuild 산출물)가 있으면 EAS 가 bare 프로젝트로 오인하므로 worktree 를 쓴다.
 *    - 따라서 빌드 대상은 "커밋된 상태"다. 버전을 올렸다면 먼저 커밋할 것.
 * 3. 완료되면 AAB 를 builds/android/weganda-<version>-<versionCode>.aab 로 다운로드해 저장한다.
 *
 * 사전 조건: `npx eas-cli whoami` 로그인, EAS 에 Android 서명키(업로드 키) 등록(최초 1회 `eas credentials`).
 * 버전 기준: eas.json 의 appVersionSource 가 local 이므로 app.json 이 단일 기준이다.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'builds', 'android');

const fail = (msg) => {
  console.error(`\n❌ ${msg}`);
  process.exit(1);
};
const run = (cmd, args, opts = {}) =>
  spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 256 * 1024 * 1024, ...opts });

// 1) 버전 정보
const expo = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;
const versionName = expo.version;
const versionCode = expo.android?.versionCode;
if (!versionName || !Number.isInteger(versionCode)) fail('app.json 에서 version / android.versionCode 를 읽지 못했습니다.');
const outFile = join(outDir, `weganda-${versionName}-${versionCode}.aab`);
if (existsSync(outFile)) fail(`이미 존재합니다: ${outFile}\n(같은 versionCode 는 Play 에 다시 올릴 수 없으니 app.json 의 versionCode 를 올린 뒤 커밋하세요.)`);

// 미커밋 변경 경고 (빌드는 HEAD 기준)
const dirty = run('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: root }).stdout.trim();
if (dirty) console.warn('⚠️  커밋되지 않은 변경이 있습니다. 빌드는 커밋된 HEAD 기준이며 아래 변경은 포함되지 않습니다:\n' + dirty + '\n');

// 2) 깨끗한 임시 worktree
const tmp = mkdtempSync(join(tmpdir(), 'weganda-aab-'));
const wt = join(tmp, 'src');
let added = false;
try {
  const add = run('git', ['worktree', 'add', '--detach', wt, 'HEAD'], { cwd: root });
  if (add.status !== 0) fail(`git worktree 생성 실패:\n${add.stderr}`);
  added = true;
  symlinkSync(join(root, 'node_modules'), join(wt, 'node_modules'), 'junction');

  console.log(`🚀 EAS 빌드 시작: weganda ${versionName} (versionCode ${versionCode}) — 완료까지 수~수십 분 걸릴 수 있습니다.`);
  const build = run(
    'npx',
    ['--yes', 'eas-cli@latest', 'build', '--platform', 'android', '--profile', 'production', '--non-interactive', '--wait', '--json'],
    { cwd: wt, stdio: ['inherit', 'pipe', 'inherit'] },
  );
  if (build.status !== 0) fail(`EAS 빌드 실패 (exit ${build.status}). 위 로그를 확인하세요.`);

  // --json 출력(마지막 JSON 배열)을 파싱
  const jsonStart = build.stdout.indexOf('[');
  let builds;
  try {
    builds = JSON.parse(build.stdout.slice(jsonStart));
  } catch {
    fail(`EAS 결과(JSON)를 해석하지 못했습니다:\n${build.stdout.slice(-1500)}`);
  }
  const b = builds?.[0];
  if (!b || b.status !== 'FINISHED') fail(`빌드가 정상 종료되지 않았습니다 (status: ${b?.status}). ${b?.buildDetailsPageUrl ?? ''}`);
  const url = b.artifacts?.buildUrl;
  if (!url) fail(`AAB 다운로드 URL 이 없습니다. ${b.buildDetailsPageUrl ?? ''}`);

  // 3) 다운로드 + 자동 저장
  console.log('⬇️  AAB 다운로드 중...');
  const res = await fetch(url);
  if (!res.ok) fail(`다운로드 실패: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.subarray(0, 2).toString() !== 'PK') fail('받은 파일이 AAB(zip)가 아닙니다.');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outFile, buf);
  writeFileSync(
    outFile.replace(/\.aab$/, '.json'),
    JSON.stringify({ versionName, versionCode, buildId: b.id, buildDetailsPageUrl: b.buildDetailsPageUrl, createdAt: b.createdAt, gitCommit: b.gitCommitHash }, null, 2),
  );
  console.log(`\n✅ 저장 완료: ${outFile}  (${(buf.length / 1024 / 1024).toFixed(1)} MB)\n   빌드 상세: ${b.buildDetailsPageUrl}`);
} finally {
  if (added) run('git', ['worktree', 'remove', '--force', wt], { cwd: root });
}
