// Claude Code PreToolUse hook for the reviewer subagent: lets a Bash command through only if
// it can't change anything. A command may be one program, or several joined by `|`, and each
// must be on the allowlist below. Redirects, `;`, `&`, `&&`, `||`, `$( )`, backticks and new
// lines are refused. Exit code 2 blocks the tool call and sends the message to the agent.
import { readFileSync } from 'node:fs';

const READ_ONLY_PROGRAMS = new Set(['grep', 'rg', 'ls', 'cat', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'tr']);
const READ_ONLY_GIT = new Set([
  'diff',
  'log',
  'show',
  'status',
  'merge-base',
  'rev-parse',
  'ls-files',
  'blame',
  'grep',
  'shortlog',
  'branch',
]);
// git options that write a file or run another program.
const GIT_WRITES = /^--(output|ext-diff|textconv)/;
// `git branch` options that create, rename, copy or delete a branch.
const BRANCH_WRITES = /^-([dDmMcCf]|-delete|-move|-copy|-force|-set-upstream|-unset-upstream|-edit)/;
// find options that delete files or run programs.
const FIND_WRITES = /^-(delete|exec|execdir|ok|okdir|fprint|fprintf|fls)/;
// The only sed form allowed: `sed -n 'START,ENDp' FILE...`.
const SED_PRINT = /^\d+(,\d+)?p$/;

/** Splits a command into pipeline segments of words, honoring quotes. Returns null if unsafe. */
function parse(command) {
  const segments = [[]];
  let word = '';
  let quote = null;
  let inWord = false;
  const endWord = () => {
    if (inWord) segments.at(-1).push(word);
    word = '';
    inWord = false;
  };
  for (const char of command) {
    if (char === '`' || (char === '$' && quote !== "'")) return null;
    if (quote) {
      if (char === quote) quote = null;
      else word += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      inWord = true;
    } else if (char === '|') {
      endWord();
      segments.push([]);
    } else if (/[;&<>\n\r\\]/.test(char)) {
      return null;
    } else if (/\s/.test(char)) {
      endWord();
    } else {
      word += char;
      inWord = true;
    }
  }
  if (quote) return null;
  endWord();
  return segments;
}

function gitIsReadOnly(args) {
  const [sub, ...rest] = args;
  if (!READ_ONLY_GIT.has(sub)) return false;
  if (rest.some((arg) => GIT_WRITES.test(arg))) return false;
  if (sub === 'branch') return rest.every((arg) => arg.startsWith('-') && !BRANCH_WRITES.test(arg));
  return true;
}

function sedIsReadOnly(args) {
  return args[0] === '-n' && SED_PRINT.test(args[1] ?? '') && args.slice(2).every((arg) => !arg.startsWith('-'));
}

function segmentIsReadOnly([program, ...args]) {
  if (program === undefined) return false;
  if (program === 'git') return gitIsReadOnly(args);
  if (program === 'sed') return sedIsReadOnly(args);
  if (program === 'find') return !args.some((arg) => FIND_WRITES.test(arg));
  // `sort -o` writes a file and `rg --pre` runs a program.
  if (program === 'sort') return !args.some((arg) => /^(-\w*o|--output)/.test(arg));
  if (program === 'rg') return !args.some((arg) => arg.startsWith('--pre'));
  return READ_ONLY_PROGRAMS.has(program);
}

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
const command = String(input.tool_input?.command ?? '');
const segments = input.tool_name === 'Bash' ? parse(command) : [];

if (segments === null || !segments.every(segmentIsReadOnly)) {
  console.error(
    'The reviewer may only run read-only commands, one at a time: git diff, log, show, status, ' +
      'merge-base, rev-parse, ls-files, blame, grep, shortlog or branch (listing only), and grep, rg, ' +
      "ls, cat, head, tail, wc, sort, uniq, cut, tr, find, or sed -n 'START,ENDp', optionally joined " +
      'with |. No redirects, ;, &&, $( ) or backticks. Use the Read and Grep tools for anything else.',
  );
  process.exit(2);
}
