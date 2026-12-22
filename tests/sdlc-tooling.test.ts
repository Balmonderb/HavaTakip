import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { checkCommand } from '../.claude/hooks/git-guard.ts';
import { checkWrite } from '../.claude/hooks/path-guard.ts';
import { documentText, docxText } from '../.claude/skills/sdlc-handoff/scripts/docx-text.ts';
import {
  parseLintSummary,
  parseTestSummary,
  renderReport,
  untestedFiles,
  type CheckResult,
} from '../.claude/skills/quality-gates/scripts/run-gates.ts';

// SDLC araclari (.claude/): git korumasi, yazma alani korumasi, kontrol raporu, docx okuyucu.

test('git-guard: zorla push, main e push, is kaybettiren komutlar ve yayin engellenir', () => {
  const blocked = [
    'git push --force origin feature/x',
    'git push -f',
    'git push origin +feature/x',
    'git push --force-with-lease',
    'git push origin main',
    'git push origin HEAD:main',
    'git push origin :feature/x',
    'git push --delete origin feature/x',
    'git -C . reset --hard HEAD~1',
    'git clean -fd',
    'git checkout -- src/app/index.tsx',
    'git checkout .',
    'git restore src/lib/trip.ts',
    'git switch --discard-changes main',
    'git stash drop',
    'git branch -D feature/x',
    'git status; git reset --hard',
    'npx eas-cli@latest update --branch production',
    'eas build --profile production',
    '& "C:\\Program Files\\Git\\cmd\\git.exe" push -f origin feature/x',
    'git push origin main 2>&1',
    'git --git-dir .git push --force',
    'git --attr-source HEAD push --force',
    'git --git-dir=.git push --force',
    'git --work-tree . reset --hard',
    'git --git-dir .git --work-tree . clean -fd',
  ];
  for (const command of blocked) {
    assert.ok(checkCommand(command, 'feature/x'), `engellenmeli: ${command}`);
  }
});

test('git-guard: main uzerinde commit, birlestirme ve dogrudan push engellenir', () => {
  assert.ok(checkCommand('git commit -m "x"', 'main'));
  assert.ok(checkCommand('git merge feature/x', 'master'));
  assert.ok(checkCommand('git push', 'main'));
  assert.ok(checkCommand('git checkout main && git merge feature/x', 'feature/x'));
  assert.equal(checkCommand('git pull --ff-only', 'main'), null);
  assert.equal(checkCommand('git checkout -b feature/y main', 'main'), null);
  assert.equal(checkCommand('git checkout -b feature/y main && git commit -m "x"', 'main'), null);
});

test('git-guard: olagan komutlara ve mesaj icindeki metne izin verilir', () => {
  const allowed = [
    'git --git-dir .git status',
    'git --git-dir=.git log --oneline',
    'git -c core.pager=cat log',
    'git status',
    'git diff --stat main...HEAD',
    'git log --oneline -5',
    'git add src/lib/trip.ts tests/lib.test.ts',
    'git commit -m "Block git reset --hard and git push --force in the hook"',
    "git commit -F - <<'EOF'\nExplain why git push --force origin main is blocked\nEOF",
    "git commit -m @'\ngit reset --hard is blocked\n'@",
    'git push -u origin feature/x',
    'git fetch origin',
    'git merge main',
    'git clean -n',
    'git restore --staged src/lib/trip.ts',
    'git branch -d feature/old',
    'git stash list',
    'grep -rn "git push --force" docs',
    'npx eas-cli@latest whoami',
    'npm test',
  ];
  for (const command of allowed) {
    assert.equal(checkCommand(command, 'feature/x'), null, `izin verilmeli: ${command}`);
  }
});

test('path-guard: ajan yalnizca kendi alanina ve gecici klasore yazabilir', () => {
  const root = path.resolve('repo-root');
  const allowed = ['tests/', 'docs/sdlc/tasks/', 'README.md'];
  assert.equal(checkWrite(path.join(root, 'tests', 'lib.test.ts'), root, allowed), null);
  assert.equal(checkWrite('docs/sdlc/tasks/2026-12-21-x/review.md', root, allowed), null);
  assert.equal(checkWrite(path.join(root, 'README.md'), root, allowed), null);
  assert.ok(checkWrite(path.join(root, 'src', 'lib', 'trip.ts'), root, allowed));
  assert.ok(checkWrite(path.join(root, 'docs', 'sdlc', 'tasks-other', 'x.md'), root, allowed));
  assert.ok(checkWrite(path.join(root, 'README.md.bak'), root, allowed));
  assert.ok(checkWrite(path.join(root, '..', 'elsewhere.txt'), root, allowed));
  const temp = path.join(os.tmpdir(), 'probe.txt');
  assert.equal(checkWrite(temp, root, allowed, os.tmpdir()), null);
});

test('path-guard: Windows ta baska surucuye yazmak engellenir (path.win32, her isletim sisteminde)', () => {
  const win = path.win32;
  const root = 'C:\\Users\\x\\HavaTakip';
  const temp = 'C:\\Users\\x\\AppData\\Local\\Temp';
  const allowed = ['tests/', 'docs/sdlc/tasks/'];
  const check = (file: string) => checkWrite(file, root, allowed, temp, win);
  assert.ok(check('D:\\Other\\notes.txt'), 'baska surucu');
  assert.ok(check('D:\\Users\\x\\AppData\\Local\\Temp\\probe.txt'), 'baska surucude ayni yol');
  assert.ok(check('C:\\Users\\x\\AppData\\Local\\Tempx\\probe.txt'), 'gecici klasor adiyla baslayan baska klasor');
  assert.ok(check('C:\\Users\\x\\HavaTakip\\src\\lib\\trip.ts'));
  assert.equal(check('C:\\Users\\x\\AppData\\Local\\Temp\\claude\\probe.txt'), null);
  assert.equal(check('c:\\users\\x\\havatakip\\tests\\lib.test.ts'), null, 'surucu ve klasor harfleri buyuk-kucuk farkli');
  assert.equal(check('docs\\sdlc\\tasks\\2026-12-22-x\\review.md'), null);
});

test('run-gates: node:test ve ESLint ozetlerini okur', () => {
  const output = 'ok\nℹ tests 51\nℹ suites 0\nℹ pass 50\nℹ fail 1\nℹ cancelled 0\nℹ skipped 2\nℹ todo 0\n';
  assert.equal(parseTestSummary(output), '51 tests: 50 pass, 1 fail, 2 skipped');
  assert.equal(parseTestSummary('no summary here'), null);
  assert.equal(parseLintSummary('✖ 3 problems (1 error, 2 warnings)', 1), '3 problems (1 error, 2 warnings)');
  assert.equal(parseLintSummary('', 0), 'no problems');
});

test('run-gates: degisen dosyalari bastaki bosluk dahil dogru okur, gorev kayitlarini saymaz', () => {
  const porcelain = ' M .claude/agents/code-reviewer.md\nM  src/lib/trip.ts\n?? docs/sdlc/tasks/x/task.md\nR  old.ts -> src/lib/new.ts';
  assert.deepEqual(untestedFiles(porcelain), ['.claude/agents/code-reviewer.md', 'src/lib/trip.ts', 'src/lib/new.ts']);
});

test('run-gates: rapor gercek cikis kodunu ve genel sonucu yazar', () => {
  const result = (name: string, exitCode: number): CheckResult => ({
    name,
    command: `npm run ${name}`,
    exitCode,
    seconds: 1.25,
    summary: exitCode === 0 ? 'no errors' : '2 type errors',
    tail: 'error TS2322',
  });
  const state = { commit: 'abc1234', branch: 'feature/x', untested: ['src/lib/trip.ts'] };
  const date = new Date('2026-12-21T10:00:00Z');
  const pass = renderReport([result('lint', 0)], state, date, 'node test');
  assert.match(pass, /\| lint \| `npm run lint` \| PASS \| 0 \| 1\.3s \| no errors \|/);
  assert.match(pass, /\*\*Overall: PASS\*\*/);
  assert.match(pass, /1 uncommitted file\(s\) included: src\/lib\/trip\.ts/);
  const fail = renderReport([result('lint', 0), result('typecheck', 2)], { ...state, untested: [] }, date, 'node test');
  assert.match(fail, /\*\*Overall: FAIL\*\*/);
  assert.match(fail, /typecheck output \(last 40 lines\)/);
  assert.match(fail, /none \(the checks ran on the committed code\)/);
});

/** YAML on bilgisinin ilk seviye alanlari ve liste ogeleri (bu dosyalar icin yeterli, tam YAML degil). */
function frontmatter(file: string): { fields: Record<string, string>; lists: Record<string, string[]>; raw: string } {
  const text = readFileSync(file, 'utf8');
  const raw = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  assert.ok(raw, `${file}: on bilgi yok`);
  const fields: Record<string, string> = {};
  const lists: Record<string, string[]> = {};
  let key = '';
  for (const line of raw.split(/\r?\n/)) {
    const top = line.match(/^([\w-]+):\s*(.*)$/);
    if (top) {
      key = top[1];
      fields[key] = top[2];
      continue;
    }
    const item = line.match(/^ {2}- (\S+)$/);
    if (item && key) (lists[key] ??= []).push(item[1]);
  }
  return { fields, lists, raw };
}

test('sdlc yapilandirmasi: ajanlar, beceriler, kancalar ve belgeler tutarli', () => {
  const agents = readdirSync('.claude/agents').filter((file) => file.endsWith('.md'));
  const workflow = readFileSync('docs/sdlc/workflow.md', 'utf8');
  assert.equal(agents.length, 6);
  for (const file of agents) {
    const { fields, lists, raw } = frontmatter(path.join('.claude/agents', file));
    const name = file.replace(/\.md$/, '');
    assert.equal(fields.name, name, `${file}: name dosya adiyla ayni olmali`);
    assert.ok(fields.description.length > 40, `${file}: aciklama eksik`);
    assert.ok(fields.tools, `${file}: tools acikca yazilmali`);
    assert.ok(!/\bAgent\b/.test(fields.tools), `${file}: ajanlar baska ajan baslatmaz`);
    assert.ok(lists.skills?.includes('sdlc-handoff'), `${file}: sdlc-handoff yuklenmeli`);
    for (const skill of lists.skills ?? []) {
      assert.ok(existsSync(`.claude/skills/${skill}/SKILL.md`), `${file}: ${skill} becerisi yok`);
    }
    if (/\b(Write|Edit)\b/.test(fields.tools)) {
      assert.match(raw, /path-guard\.ts" \S/, `${file}: yazabilen ajanin yazma alani olmali`);
    }
    assert.ok(workflow.includes(`\`${name}\``), `${file}: workflow.md rolu anmiyor`);
  }
  for (const skill of readdirSync('.claude/skills')) {
    const { fields } = frontmatter(`.claude/skills/${skill}/SKILL.md`);
    assert.equal(fields.name, skill);
    assert.ok(fields.description.length > 40, `${skill}: aciklama eksik`);
  }
  const settings = JSON.parse(readFileSync('.claude/settings.json', 'utf8'));
  const commands = JSON.stringify(settings.hooks.PreToolUse);
  assert.match(commands, /git-guard\.ts/);
  assert.ok(existsSync('.claude/hooks/git-guard.ts') && existsSync('.claude/hooks/path-guard.ts'));
  assert.ok(!existsSync('CLAUDE.md'), 'CLAUDE.md olursa Claude Code AGENTS.md dosyasini okumaz (D-010)');
  assert.match(readFileSync('AGENTS.md', 'utf8'), /docs\/sdlc\/workflow\.md/);
});

test('docx-text: PRD metnini ve tablo satirlarini okur', () => {
  const xml =
    '<w:body><w:p><w:r><w:t>Ba&amp;slik</w:t></w:r></w:p><w:tbl><w:tr>' +
    '<w:tc><w:p><w:t>Alan</w:t></w:p></w:tc><w:tc><w:p><w:t>Gereksinim &#x2192; 1</w:t></w:p></w:tc>' +
    '</w:tr></w:tbl></w:body>';
  assert.equal(documentText(xml), 'Ba&slik\nAlan | Gereksinim → 1');
  const prd = docxText('docs/HavaTakip-PRD.docx');
  assert.match(prd, /^HavaTakip: Product Requirements Document/);
  assert.match(prd, /Maps import \| Accept shared links/);
});
