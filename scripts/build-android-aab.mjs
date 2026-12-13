#!/usr/bin/env node
/**
 * Android AAB 빌드 + 자동 저장
 *
 *   npm run build:aab
 *
 * 1. android/app/build.gradle 의 versionCode / versionName 을 읽어 파일명을 결정한다.
 *    (android/ 는 git 에 추적되는 네이티브(bare) 프로젝트라 Android 버전의 기준은 app.json 이 아니라 build.gradle 이다.)
 * 2. 커밋된 HEAD 를 깨끗한 임시 worktree 로 꺼내 EAS 클라우드(production 프로필)에서 AAB 를 빌드한다.
 *    - 로컬의 미추적 빌드 산출물(android/build 등)이 섞이지 않도록 하기 위함이며, 빌드 대상은 "커밋된 상태"다.
 *    - 아카이브에 android/ 가 포함되도록 .easignore 가 .gitignore 의 `android/` 규칙을 제외한다. (없으면 FIX_GRADLEW 에서 ENOENT)
 * 3. 완료되면 AAB 를 builds/android/weganda-<versionName>-<versionCode>.aab 로 다운로드해 저장한다.
 *
 * 사전 조건: `npx eas-cli whoami` 로그인, EAS 에 Android 서명키 등록(최초 1회 `eas credentials`).
 */
import { spawnSync } from 'node:child_process';
import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'builds', 'android');

class BuildError extends Error {}
const fail = (msg) => {
  throw new BuildError(msg);
};
const run = (cmd, args, opts = {}) =>
  spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 256 * 1024 * 1024, ...opts });

/** node_modules 링크만 제거한다. 링크 대상(원본 node_modules)은 절대 건드리지 않는다. 성공 시 true. */
const removeLinkOnly = (link) => {
  if (!existsSync(link)) return true;
  try {
    if (!lstatSync(link).isSymbolicLink()) return false; // 링크가 아니면(=실제 폴더) 지우지 않는다
    try {
      unlinkSync(link);
    } catch {
      rmdirSync(link); // Windows junction: 비재귀 rmdir 은 링크만 제거한다
    }
  } catch {
    return false;
  }
  return !existsSync(link);
};

const readAppConfig = () => JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;

const readAndroidVersion = () => {
  const gradle = readFileSync(join(root, 'android', 'app', 'build.gradle'), 'utf8');
  const code = gradle.match(/^\s*versionCode\s+(\d+)/m);
  const name = gradle.match(/^\s*versionName\s+["']([^"']+)["']/m);
  if (!code || !name) fail('android/app/build.gradle 에서 versionCode / versionName 을 읽지 못했습니다.');
  return { versionCode: Number(code[1]), versionName: name[1] };
};

const main = async () => {
  const { versionCode, versionName } = readAndroidVersion();
  const expo = readAppConfig();
  const outFile = join(outDir, `weganda-${versionName}-${versionCode}.aab`);
  if (existsSync(outFile)) {
    fail(`이미 존재합니다: ${outFile}\n(같은 versionCode 는 Play 에 다시 올릴 수 없으니 android/app/build.gradle 의 versionCode 를 올린 뒤 커밋하세요.)`);
  }

  const dirty = run('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: root }).stdout.trim();
  if (dirty) console.warn('⚠️  커밋되지 않은 변경이 있습니다. 빌드는 커밋된 HEAD 기준이며 아래 변경은 포함되지 않습니다:\n' + dirty + '\n');

  const tmp = mkdtempSync(join(tmpdir(), 'weganda-aab-'));
  const wt = join(tmp, 'src');
  const link = join(wt, 'node_modules');
  let added = false;
  try {
    const add = run('git', ['worktree', 'add', '--detach', wt, 'HEAD'], { cwd: root });
    if (add.status !== 0) fail(`git worktree 생성 실패:\n${add.stderr}`);
    added = true;
    symlinkSync(join(root, 'node_modules'), link, 'junction');

    console.log(`🚀 EAS 빌드 시작: weganda ${versionName} (versionCode ${versionCode}) — 완료까지 수~수십 분 걸릴 수 있습니다.`);
    const build = run(
      'npx',
      ['--yes', 'eas-cli@latest', 'build', '--platform', 'android', '--profile', 'production', '--non-interactive', '--wait', '--json'],
      { cwd: wt, stdio: ['inherit', 'pipe', 'inherit'] },
    );
    if (build.status !== 0) fail(`EAS 빌드 실패 (exit ${build.status}). 위 로그의 "See logs" 링크를 확인하세요.`);

    let builds;
    try {
      builds = JSON.parse(build.stdout.slice(build.stdout.indexOf('[')));
    } catch {
      fail(`EAS 결과(JSON)를 해석하지 못했습니다:\n${build.stdout.slice(-1500)}`);
    }
    const b = builds?.[0];
    if (!b || b.status !== 'FINISHED') fail(`빌드가 정상 종료되지 않았습니다 (status: ${b?.status}). ${b?.buildDetailsPageUrl ?? ''}`);
    const detailsUrl = b.buildDetailsPageUrl ?? `https://expo.dev/accounts/${expo.owner}/projects/${expo.slug}/builds/${b.id}`;
    const url = b.artifacts?.buildUrl;
    if (!url) fail(`AAB 다운로드 URL 이 없습니다. ${b.buildDetailsPageUrl ?? ''}`);

    console.log('⬇️  AAB 다운로드 중...');
    const res = await fetch(url);
    if (!res.ok) fail(`다운로드 실패: HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.subarray(0, 2).toString() !== 'PK') fail('받은 파일이 AAB(zip)가 아닙니다.');
    mkdirSync(outDir, { recursive: true });
    writeFileSync(outFile, buf);
    writeFileSync(
      outFile.replace(/\.aab$/, '.json'),
      JSON.stringify({ versionName, versionCode, buildId: b.id, buildDetailsPageUrl: detailsUrl, createdAt: b.createdAt, gitCommit: b.gitCommitHash }, null, 2),
    );
    console.log(`\n✅ 저장 완료: ${outFile}  (${(buf.length / 1024 / 1024).toFixed(1)} MB)\n   빌드 상세: ${detailsUrl}`);
  } finally {
    if (added) {
      // 반드시 링크를 먼저 끊는다. 링크가 남은 채 worktree 를 지우면 원본 node_modules 가 삭제될 수 있다.
      if (removeLinkOnly(link)) run('git', ['worktree', 'remove', '--force', wt], { cwd: root });
      else console.warn(`⚠️  node_modules 링크를 안전하게 제거하지 못해 임시 폴더를 남겨 둡니다. 수동으로 링크만 제거한 뒤 삭제하세요: ${wt}`);
    }
  }
};

main().catch((e) => {
  console.error(`\n❌ ${e instanceof BuildError ? e.message : e}`);
  process.exitCode = 1;
});
