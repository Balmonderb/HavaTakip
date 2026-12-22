/**
 * PreToolUse hook for Write/Edit, set in an agent's frontmatter: the agent may only write
 * inside the paths given as arguments (relative to the repo root; a trailing "/" means a
 * folder). Example: `node --no-warnings .claude/hooks/path-guard.ts tests/ docs/sdlc/tasks/`.
 * Files outside the repo are allowed only in the OS temp folder. Exit code 2 blocks the write.
 */
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const normalize = (value: string) => value.replace(/\\/g, '/').replace(/\/+$/, '');

/**
 * True when `target` is `base` or inside it. On Windows `relative` returns an absolute path for
 * another drive (`D:\x` from `C:\`), which does not start with `..` but is still outside.
 */
function isInside(base: string, target: string, p: typeof path): boolean {
  const relative = p.relative(base, target);
  return !p.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${p.sep}`);
}

/**
 * Returns why writing `file` is blocked, or null when it is allowed. `p` is the path flavor
 * (`path.win32` / `path.posix`); tests pass it so Windows rules run on every OS.
 */
export function checkWrite(
  file: string,
  root: string,
  allowed: string[],
  tempDir = os.tmpdir(),
  p: typeof path = path
): string | null {
  const absolute = p.resolve(root, file);
  if (!isInside(root, absolute, p)) {
    return isInside(tempDir, absolute, p) ? null : `${normalize(absolute)} is outside the repository`;
  }
  const relative = normalize(p.relative(root, absolute));
  const ok = allowed.some((entry) => {
    const prefix = normalize(entry);
    return entry.endsWith('/') ? relative === prefix || relative.startsWith(`${prefix}/`) : relative === prefix;
  });
  return ok ? null : `${relative} is outside this agent's write area (${allowed.join(', ')})`;
}

async function main() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  let file = '';
  let cwd = process.cwd();
  try {
    const payload = JSON.parse(input);
    file = String(payload?.tool_input?.file_path ?? '');
    if (typeof payload?.cwd === 'string') cwd = payload.cwd;
  } catch {
    return;
  }
  if (!file) return;
  const root = process.env.CLAUDE_PROJECT_DIR || cwd;
  const reason = checkWrite(file, root, process.argv.slice(2));
  if (reason) {
    process.stderr.write(
      `Blocked by .claude/hooks/path-guard.ts: ${reason}. Stay in your role's files; ` +
        'describe the needed change under "Handoff notes" for the manager instead.\n'
    );
    process.exitCode = 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main();
}
