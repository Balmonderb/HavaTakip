/**
 * Runs the automated quality checks and prints a Markdown evidence report.
 *
 *   node --no-warnings .claude/skills/quality-gates/scripts/run-gates.ts [--out <file>] [--only lint,test] [--doctor]
 *
 * Exit code 0 only when every check that ran passed. The report records the commit, the
 * uncommitted files it covered and each command's real exit code, so a task record can cite
 * it instead of an agent's word.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type Check = { name: string; command: string };
export type CheckResult = Check & { exitCode: number; seconds: number; summary: string; tail: string };

export const CHECKS: Check[] = [
  { name: 'lint', command: 'npm run lint' },
  { name: 'typecheck', command: 'npm run typecheck' },
  { name: 'test', command: 'npm test' },
];
export const DOCTOR: Check = { name: 'expo-doctor', command: 'npx expo-doctor' };

/** Task records do not change what the code checks test, so they do not count as untested. */
const RECORD_PREFIX = 'docs/sdlc/tasks/';

/** `ℹ tests 51 … ℹ fail 0` lines of node:test → "51 tests: 51 pass, 0 fail". */
export function parseTestSummary(output: string): string | null {
  const read = (key: string) => output.match(new RegExp(`^\\S*\\s*${key} (\\d+)\\s*$`, 'm'))?.[1];
  const [tests, pass, fail] = [read('tests'), read('pass'), read('fail')];
  if (tests === undefined || pass === undefined || fail === undefined) return null;
  const extra = ['cancelled', 'skipped', 'todo']
    .map((key) => [key, read(key)] as const)
    .filter(([, value]) => value !== undefined && value !== '0')
    .map(([key, value]) => `, ${value} ${key}`)
    .join('');
  return `${tests} tests: ${pass} pass, ${fail} fail${extra}`;
}

/** ESLint's "✖ 3 problems (1 error, 2 warnings)" line, or "no problems". */
export function parseLintSummary(output: string, exitCode: number): string {
  const line = output.match(/(\d+ problems? \(\d+ errors?, \d+ warnings?\))/)?.[1];
  return line ?? (exitCode === 0 ? 'no problems' : 'failed (see output)');
}

export function summarize(check: Check, output: string, exitCode: number): string {
  if (check.name === 'test') return parseTestSummary(output) ?? (exitCode === 0 ? 'passed' : 'failed (see output)');
  if (check.name === 'lint') return parseLintSummary(output, exitCode);
  if (check.name === 'typecheck') {
    const errors = output.match(/error TS\d+/g)?.length ?? 0;
    return exitCode === 0 ? 'no errors' : `${errors} type errors`;
  }
  return exitCode === 0 ? 'passed' : 'failed (see output)';
}

const lastLines = (text: string, count: number) => text.trimEnd().split(/\r?\n/).slice(-count).join('\n');

function run(check: Check, cwd: string): CheckResult {
  const started = Date.now();
  const result = spawnSync(check.command, { cwd, shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  const exitCode = result.status ?? 1;
  return {
    ...check,
    exitCode,
    seconds: (Date.now() - started) / 1000,
    summary: summarize(check, output, exitCode),
    tail: lastLines(output, 40),
  };
}

/** Only trailing whitespace is removed: porcelain lines start with a meaningful space (" M file"). */
function git(args: string[], cwd: string): string {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trimEnd() : '';
}

/** `git status --porcelain` → changed paths (new path for renames), task records left out. */
export function untestedFiles(porcelain: string): string[] {
  return porcelain
    .split(/\r?\n/)
    .filter((line) => line.length > 3)
    .map((line) => line.slice(3).replace(/^.* -> /, '').replace(/^"|"$/g, ''))
    .filter((file) => !file.startsWith(RECORD_PREFIX));
}

export type GitState = { commit: string; branch: string; untested: string[] };

export function renderReport(results: CheckResult[], state: GitState, date: Date, runtime: string): string {
  const passed = results.every((result) => result.exitCode === 0);
  const rows = results.map(
    (result) =>
      `| ${result.name} | \`${result.command}\` | ${result.exitCode === 0 ? 'PASS' : '**FAIL**'} | ` +
      `${result.exitCode} | ${result.seconds.toFixed(1)}s | ${result.summary} |`
  );
  const untested =
    state.untested.length === 0
      ? 'none (the checks ran on the committed code)'
      : `${state.untested.length} uncommitted file(s) included: ${state.untested.slice(0, 15).join(', ')}` +
        (state.untested.length > 15 ? ', …' : '');
  const failures = results
    .filter((result) => result.exitCode !== 0)
    .map((result) => `<details><summary>${result.name} output (last 40 lines)</summary>\n\n\`\`\`\n${result.tail}\n\`\`\`\n</details>`);
  return [
    '## Automated checks',
    '',
    `- Commit: \`${state.commit || 'unknown'}\` on \`${state.branch || 'unknown'}\``,
    `- Uncommitted changes: ${untested}`,
    `- Run at: ${date.toISOString()} · ${runtime}`,
    '- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)',
    '',
    '| Check | Command | Result | Exit | Time | Summary |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
    `**Overall: ${passed ? 'PASS' : 'FAIL'}**`,
    ...(failures.length > 0 ? ['', ...failures] : []),
    '',
  ].join('\n');
}

function main() {
  const args = process.argv.slice(2);
  const value = (flag: string) => {
    const at = args.indexOf(flag);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const cwd = git(['rev-parse', '--show-toplevel'], process.cwd()) || process.cwd();
  const only = value('--only')?.split(',');
  const checks = [...CHECKS, ...(args.includes('--doctor') ? [DOCTOR] : [])].filter(
    (check) => !only || only.includes(check.name)
  );
  const results = checks.map((check) => {
    process.stderr.write(`running ${check.name}…\n`);
    return run(check, cwd);
  });
  const state: GitState = {
    commit: git(['rev-parse', '--short', 'HEAD'], cwd),
    branch: git(['rev-parse', '--abbrev-ref', 'HEAD'], cwd),
    untested: untestedFiles(git(['status', '--porcelain', '--untracked-files=all'], cwd)),
  };
  const report = renderReport(results, state, new Date(), `node ${process.version} on ${process.platform}`);
  const out = value('--out');
  if (out) {
    mkdirSync(path.dirname(path.resolve(cwd, out)), { recursive: true });
    writeFileSync(path.resolve(cwd, out), report);
  }
  process.stdout.write(report);
  process.exitCode = results.every((result) => result.exitCode === 0) ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
