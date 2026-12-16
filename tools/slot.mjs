#!/usr/bin/env node
// One worktree per agent slot, reused for job after job.
//
// A worktree per job leaves thousands of finished folders behind. A slot is one worktree that an agent keeps: when
// its work is committed, the same folder switches to the next branch. Work is safe on its branch once committed, so
// a slot never holds anything that is not also in git, apart from work in progress.
//
//   node tools/slot.mjs open <slot> <id> [--domain d]...                 put slot <slot> on the claimed branch effect/<id>
//   node tools/slot.mjs open <slot> --branch <name> [--effect <id>] [--base <ref>] [--domain d]... [--no-registry]
//                                                                        put slot <slot> on any branch (made from
//                                                                        --base when it does not exist yet)
//   node tools/slot.mjs status                                           every slot: branch, uncommitted files, commits
//   node tools/slot.mjs close <slot>                                     remove a clean slot (its branch stays)
//   options: --home <dir> (default: OPENVFX_SLOTS, else <work>/slots when a work folder is configured, else
//            <checkout>-slots beside the main checkout), --work <dir>
//
// A slot checks out everything except the 10,000-file catalogue, keeping only the effect's own domain file
// (catalog/domains/<domain>.json, from the id's part after the dot or --domain), and links node_modules to the
// main checkout's with a junction. `open` refuses a slot with uncommitted work, so nothing is ever lost by
// switching. `close` unlinks the junction before git removes the folder, so the shared node_modules is never
// followed and deleted.
import { existsSync, lstatSync, mkdirSync, rmdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { workRoot } from './lib/workroot.mjs';

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

const run = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const tryRun = (cwd, ...args) => { try { return run(cwd, ...args); } catch { return null; } };

function parse(argv) {
  const out = { _: [], domain: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    if (a === '--no-registry') { out.noRegistry = true; continue; }
    const key = a.slice(2), value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) fail(`--${key} needs a value`, 2);
    if (key === 'domain') out.domain.push(value); else out[key] = value;
    i++;
  }
  return out;
}

// The main checkout, found from anywhere inside it or inside any of its worktrees.
const here = process.cwd();
const common = tryRun(here, 'rev-parse', '--path-format=absolute', '--git-common-dir');
if (!common) fail('Run this inside the OpenVFX checkout or one of its worktrees.', 2);
const MAIN = dirname(common);

// A git refusal (a branch already open in another slot, say) is reported in git's own words, without a stack trace.
process.on('uncaughtException', (error) => fail(String(error?.stderr || error?.message || error).trim()));

const [command, ...rest] = process.argv.slice(2);
const args = parse(rest);
const ROOTS = workRoot({ work: args.work, cwd: here });
const HOME = resolve(args.home || process.env.OPENVFX_SLOTS || (ROOTS.work ? join(ROOTS.work, 'slots') : join(dirname(MAIN), `${basename(MAIN)}-slots`)));
const BASE = args.base ?? (tryRun(MAIN, 'rev-parse', '--verify', '--quiet', `refs/heads/${ROOTS.target}`) ? ROOTS.target : 'HEAD');
const slotDir = (name) => {
  if (!/^[a-z0-9][a-z0-9-]{0,40}$/i.test(name ?? '')) fail(`A slot name is letters, digits and hyphens, such as 7 or a-12; got "${name}".`, 2);
  return join(HOME, `slot-${name}`);
};

// Uncommitted work in a worktree: tracked changes and untracked files git does not ignore.
const dirty = (dir) => run(dir, 'status', '--porcelain', '--untracked-files=all').split(/\r?\n/).filter(Boolean);

function isJunction(path) {
  try { return lstatSync(path).isSymbolicLink(); } catch { return false; }
}

function unlinkJunction(path) {
  // Removes the link only. A non-recursive rmdir cannot delete the contents of what the link points to.
  try { rmdirSync(path); } catch { unlinkSync(path); }
}

function slots() {
  const list = [];
  let cur = null;
  for (const line of run(MAIN, 'worktree', 'list', '--porcelain').split(/\r?\n/)) {
    if (line.startsWith('worktree ')) list.push(cur = { dir: resolve(line.slice(9)), branch: '' });
    else if (line.startsWith('branch ') && cur) cur.branch = line.slice(7).replace('refs/heads/', '');
  }
  return list.filter((w) => dirname(w.dir).toLowerCase() === HOME.toLowerCase() && basename(w.dir).startsWith('slot-'));
}

if (command === 'open' && (args._.length === 2 && !args.branch || args._.length === 1 && args.branch)) {
  const name = args._[0];
  const id = args.branch ? args.effect : args._[1];
  const dir = slotDir(name);
  const branch = args.branch ?? `effect/${id}`;
  if (tryRun(MAIN, 'check-ref-format', '--branch', branch) === null) fail(`"${branch}" is not a valid branch name.`, 2);
  if (!tryRun(MAIN, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`)) {
    if (args.branch && args.base) {
      run(MAIN, 'branch', branch, args.base);
      console.log(`Made the branch ${branch} from ${args.base}.`);
    } else if (args.branch) {
      fail(`There is no branch ${branch}. Pass --base <ref> to make it, or claim the job first (node tools/work.mjs next).`);
    } else {
      fail(`There is no branch ${branch}. Claim the effect first (node tools/queue.mjs claim ${id}, or node tools/work.mjs next); the claim is what keeps two agents off one effect.`);
    }
  }
  const domains = [...args.domain];
  const own = id ? id.slice(id.indexOf('.') + 1) : '';
  if (id && id.includes('.') && tryRun(MAIN, 'cat-file', '-e', `${branch}:catalog/domains/${own}.json`) !== null && !domains.includes(own)) domains.push(own);
  const sparse = ['/*', '!/catalog/domains/*', ...domains.map((d) => `/catalog/domains/${d}.json`)];

  if (!existsSync(dir)) {
    mkdirSync(HOME, { recursive: true });
    run(MAIN, 'worktree', 'add', '--quiet', '--no-checkout', dir, branch);
    run(dir, 'sparse-checkout', 'set', '--no-cone', ...sparse);
    run(dir, 'checkout', '--quiet', branch);
    console.log(`Made slot ${name} at ${dir}.`);
  } else {
    if (tryRun(dir, 'rev-parse', '--path-format=absolute', '--git-common-dir')?.toLowerCase() !== common.toLowerCase()) {
      fail(`${dir} exists but is not a worktree of ${MAIN}. Choose another slot name; nothing was changed.`);
    }
    const left = dirty(dir);
    if (left.length > 0) {
      const was = tryRun(dir, 'branch', '--show-current') || 'a detached HEAD';
      fail(`Slot ${name} still has uncommitted work on ${was}; commit it (or hand it back) before the slot takes another effect. Nothing was changed.\n${left.slice(0, 12).join('\n')}${left.length > 12 ? `\n... and ${left.length - 12} more` : ''}`);
    }
    const was = tryRun(dir, 'branch', '--show-current');
    run(dir, 'switch', '--quiet', branch);
    run(dir, 'sparse-checkout', 'set', '--no-cone', ...sparse);
    console.log(`Slot ${name} moved from ${was || 'a detached HEAD'} to ${branch}.`);
  }

  const modules = join(dir, 'node_modules');
  if (!existsSync(modules) && !isJunction(modules) && existsSync(join(MAIN, 'node_modules'))) symlinkSync(join(MAIN, 'node_modules'), modules, 'junction');
  try {
    // --no-registry: a slot that already has a generated registry keeps it (a runner reusing one slot for effects
    // whose ids do not change saves the 45 s rebuild); a slot without one still gets it.
    const skip = args.noRegistry && existsSync(join(dir, 'effects', 'index.ts'));
    if (!skip && existsSync(join(dir, 'tools', 'registry.mjs'))) execFileSync(process.execPath, ['tools/registry.mjs'], { cwd: dir, stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (error) {
    fail(`The slot is on ${branch}, but generating the registry there failed:\n${String(error.stderr ?? error.message).slice(0, 2000)}`);
  }
  console.log(`Work in ${dir}`);
  console.log(`Catalogue kept: ${domains.length > 0 ? domains.map((d) => `catalog/domains/${d}.json`).join(', ') : 'none (add --domain <d> if the effect names a source)'}`);
} else if (command === 'status' && args._.length === 0) {
  const rows = slots().map((w) => {
    const files = existsSync(w.dir) ? dirty(w.dir).length : NaN;
    const ahead = w.branch ? Number(tryRun(MAIN, 'rev-list', '--count', `${BASE}..${w.branch}`) ?? NaN) : NaN;
    return { slot: basename(w.dir).slice(5), branch: w.branch || '(detached)', uncommitted: files, commits: ahead };
  });
  if (rows.length === 0) console.log(`No slots under ${HOME}.`);
  else console.table(rows);
} else if (command === 'close' && args._.length === 1) {
  const name = args._[0];
  const dir = slotDir(name);
  if (!slots().some((w) => w.dir.toLowerCase() === dir.toLowerCase())) fail(`${dir} is not a slot worktree of ${MAIN}. Nothing was changed.`);
  const left = dirty(dir);
  if (left.length > 0) fail(`Slot ${name} has uncommitted work; it stays. Nothing was changed.\n${left.slice(0, 12).join('\n')}`);
  const modules = join(dir, 'node_modules');
  if (isJunction(modules)) unlinkJunction(modules);
  if (existsSync(modules)) fail(`${modules} is a real folder, not a link; remove it by hand after checking. The slot stays.`);
  run(MAIN, 'worktree', 'remove', dir);
  console.log(`Closed slot ${name}. Its branch stays; nothing committed was lost.`);
} else {
  fail('Usage: node tools/slot.mjs open <slot> <id> [--domain d]... | open <slot> --branch <name> [--effect <id>] [--base <ref>] | status | close <slot>   [--home dir] [--work dir]', 2);
}
