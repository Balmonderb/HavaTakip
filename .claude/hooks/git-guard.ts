/**
 * PreToolUse hook (Bash and PowerShell tools): blocks git and EAS commands that the SDLC
 * workflow reserves for humans (docs/sdlc/workflow.md, "Git rules"). Exit code 2 blocks the
 * call and shows the reason to Claude; anything else lets the command run.
 *
 * It parses the command into segments and tokens, so text inside commit messages, quoted
 * strings and here-docs is not mistaken for a command.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROTECTED = new Set(['main', 'master']);

/** Removes here-doc and PowerShell here-string bodies; they are data, never commands. */
function stripBodies(command: string): string {
  return command
    .replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2[ \t]*(?=\n|$)/g, '<<BODY')
    .replace(/@'\r?\n[\s\S]*?\n'@/g, 'BODY')
    .replace(/@"\r?\n[\s\S]*?\n"@/g, 'BODY');
}

/** Splits a shell line into command segments of tokens, honoring quotes. */
export function tokenize(command: string): string[][] {
  const segments: string[][] = [];
  let tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let hasToken = false;
  const endToken = () => {
    if (hasToken) tokens.push(current);
    current = '';
    hasToken = false;
  };
  const endSegment = () => {
    endToken();
    if (tokens.length > 0) segments.push(tokens);
    tokens = [];
  };
  const text = stripBodies(command);
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = null;
      else current += char;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      hasToken = true;
    } else if (char === ';' || char === '\n' || char === '|' || char === '&') {
      endSegment();
    } else if (char === ' ' || char === '\t' || char === '\r' || char === '(' || char === ')') {
      endToken();
    } else {
      current += char;
      hasToken = true;
    }
  }
  endSegment();
  return segments;
}

const isGit = (token: string) => /(^|[\\/])git(\.exe)?$/i.test(token);
const isEas = (token: string) => /(^|[\\/])eas(\.cmd)?$/i.test(token) || /^eas-cli(@\S*)?$/i.test(token);

/** Short-flag cluster such as `-fu` contains the flag letter. */
const hasShort = (args: string[], letter: string) =>
  args.some((arg) => /^-[a-zA-Z]+$/.test(arg) && arg.slice(1).includes(letter));
const hasLong = (args: string[], ...names: string[]) =>
  args.some((arg) => names.some((name) => arg === name || arg.startsWith(`${name}=`)));

/** Global git options whose value is the next token (`--git-dir=x` is one token and needs no skip). */
const VALUE_OPTIONS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env', '--attr-source']);

/** `git [-C dir] [--git-dir d] [-c k=v] <sub> args...` → sub and args. */
function gitCall(tokens: string[]): { sub: string; args: string[] } | null {
  const start = tokens.findIndex(isGit);
  if (start < 0) return null;
  let i = start + 1;
  while (i < tokens.length && tokens[i].startsWith('-')) {
    i += VALUE_OPTIONS.has(tokens[i]) ? 2 : 1;
  }
  if (i >= tokens.length) return null;
  return { sub: tokens[i], args: tokens.slice(i + 1) };
}

const PROTECTED_REF = /^\+?(?:[^:]*:)?(?:refs\/heads\/)?(main|master)$/;

function checkPush(args: string[], branch: string | null): string | null {
  if (hasLong(args, '--force', '--force-with-lease', '--force-if-includes') || hasShort(args, 'f')) {
    return 'force-push rewrites shared history';
  }
  if (hasLong(args, '--delete', '--mirror', '--prune', '--all') || hasShort(args, 'd')) {
    return 'deleting or mirroring remote branches';
  }
  const positional = args.filter((arg) => !arg.startsWith('-'));
  const refspecs = positional.slice(1);
  if (refspecs.some((ref) => ref.startsWith('+'))) return 'force-push rewrites shared history';
  if (refspecs.some((ref) => ref.startsWith(':'))) return 'deleting a remote branch';
  if (refspecs.some((ref) => PROTECTED_REF.test(ref))) return 'pushing to main';
  const pushesCurrent = refspecs.length === 0 || refspecs.some((ref) => /^HEAD(:|$)/.test(ref));
  if (pushesCurrent && branch && PROTECTED.has(branch)) return 'pushing to main';
  return null;
}

function checkGit(sub: string, args: string[], branch: string | null): string | null {
  switch (sub) {
    case 'push':
      return checkPush(args, branch);
    case 'reset':
      return args.includes('--hard') ? '`git reset --hard` discards uncommitted work' : null;
    case 'clean':
      return hasLong(args, '--dry-run') || hasShort(args, 'n') ? null : '`git clean` deletes untracked files';
    case 'checkout':
      if (args.includes('--') || args.includes('.') || hasLong(args, '--force') || hasShort(args, 'f')) {
        return '`git checkout` with paths or --force discards uncommitted work';
      }
      return null;
    case 'restore': {
      const staged = hasLong(args, '--staged') || hasShort(args, 'S');
      const worktree = hasLong(args, '--worktree') || hasShort(args, 'W');
      return staged && !worktree ? null : '`git restore` discards uncommitted work';
    }
    case 'switch':
      return hasLong(args, '--discard-changes', '--force') || hasShort(args, 'f') || hasShort(args, 'C')
        ? '`git switch` with --discard-changes/--force discards work or resets a branch'
        : null;
    case 'stash':
      return args[0] === 'drop' || args[0] === 'clear' ? '`git stash drop/clear` deletes saved work' : null;
    case 'branch':
      return hasShort(args, 'D') || hasShort(args, 'M') || hasShort(args, 'C') || hasShort(args, 'f') ||
        hasLong(args, '--force')
        ? 'force-deleting or overwriting a branch'
        : null;
    case 'filter-branch':
    case 'filter-repo':
      return 'rewriting history';
    case 'reflog':
      return args[0] === 'expire' || args[0] === 'delete' ? 'deleting reflog entries' : null;
    case 'update-ref':
      return hasShort(args, 'd') ? 'deleting a ref' : null;
    case 'commit':
    case 'merge':
    case 'rebase':
    case 'cherry-pick':
    case 'revert':
    case 'am':
      return branch && PROTECTED.has(branch)
        ? `\`git ${sub}\` on ${branch}: work happens on feature branches, humans merge into main`
        : null;
    default:
      return null;
  }
}

/** Branch a `git checkout/switch` segment moves to, or undefined if it does not switch. */
function switchTarget(sub: string, args: string[]): string | undefined {
  if (sub !== 'checkout' && sub !== 'switch') return undefined;
  const create = args.findIndex((arg) => arg === '-b' || arg === '-c' || arg === '-B');
  if (create >= 0) return args[create + 1];
  return args.find((arg) => !arg.startsWith('-'));
}

/**
 * Returns why the command is blocked, or null when it may run.
 * `branch` is the current git branch (null when unknown).
 */
export function checkCommand(command: string, branch: string | null): string | null {
  let context = branch;
  for (const tokens of tokenize(command)) {
    const easAt = tokens.findIndex(isEas);
    if (easAt >= 0) {
      const sub = tokens.slice(easAt + 1).find((token) => !token.startsWith('-'));
      if (sub && ['build', 'submit', 'update', 'deploy'].includes(sub)) {
        return `\`eas ${sub}\` builds or ships the app`;
      }
    }
    const call = gitCall(tokens);
    if (!call) continue;
    const reason = checkGit(call.sub, call.args, context);
    if (reason) return reason;
    const target = switchTarget(call.sub, call.args);
    if (target !== undefined) context = target;
  }
  return null;
}

function currentBranch(cwd: string): string | null {
  const result = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
}

async function main() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  let command = '';
  let cwd = process.cwd();
  try {
    const payload = JSON.parse(input);
    command = String(payload?.tool_input?.command ?? '');
    if (typeof payload?.cwd === 'string') cwd = payload.cwd;
  } catch {
    return; // Unknown input shape: let the normal permission system decide.
  }
  if (!/\b(git|eas)/i.test(command)) return;
  const reason = checkCommand(command, currentBranch(cwd));
  if (reason) {
    process.stderr.write(
      `Blocked by .claude/hooks/git-guard.ts: ${reason}. ` +
        'docs/sdlc/workflow.md ("Git rules") reserves this for humans. Do not retry or work around it; ' +
        'report it to the stakeholder, who can run it in their own terminal if they decide to.\n'
    );
    process.exitCode = 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main();
}
