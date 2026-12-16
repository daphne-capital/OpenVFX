#!/usr/bin/env node
// The work queue: many agents, of any model, take jobs from one list without ever sharing one.
//
//   node tools/work.mjs plan [--types a,b] [--limit n]        derive the jobs still needed from the repository
//   node tools/work.mjs next --agent <name> [--slot <n>] [--tier cheap|standard|strong] [--types a,b]
//   node tools/work.mjs done <job> --agent <name>             check the output by code; accept, or print what is wrong
//   node tools/work.mjs fail <job> --agent <name> --why "…"   give it back with a note for the next taker
//   node tools/work.mjs beat <job>                            keep a long job's claim alive
//   node tools/work.mjs status [--json] [--minutes 90]        counts by type and state, stale claims, reject rates
//   node tools/work.mjs reap [--minutes 90]                   free stale claims of jobs that hold no slot
//   node tools/work.mjs collect [--types a,b]                 write accepted outputs into the target branch
//   node tools/work.mjs land [--limit n]                      bring accepted slot branches into the target branch
//   node tools/work.mjs round                                 collect, land, registry, coverage, plan, status
//   node tools/work.mjs browser -- <command…>                 run a command holding one of the machine's browsers
//   every command: --work <dir> (else OPENVFX_WORK, else git config openvfx.work)
//
// Exit codes: 0 done; 1 refused or rejected (the reason is printed); 2 usage; 3 NO WORK (next only).
// State lives in <work>/swarm/work/ (see tools/work/state.mjs); job types are tools/work/types/<type>.mjs.
// How to run many agents with it: docs/PIPELINE.md.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { makeContext } from './work/context.mjs';
import { UsageError, beat, collect, done, fail, land, next, plan, reap, round, status } from './work/commands.mjs';

const USAGE = 'Usage: node tools/work.mjs plan|next|done|fail|beat|status|reap|collect|land|round|browser   (see the top of tools/work.mjs)';
const FLAGS = new Set(['json']);

function parse(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { out.rest = argv.slice(i + 1); break; }
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const key = a.slice(2);
    if (FLAGS.has(key)) { out[key] = true; continue; }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) throw new UsageError(`--${key} needs a value.`);
    out[key] = value;
    i++;
  }
  return out;
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const args = parse(rest);
  const ctx = makeContext({ work: args.work });
  switch (command) {
    case 'plan': return plan(ctx, args);
    case 'next': return next(ctx, args);
    case 'done': return done(ctx, args._[0], args);
    case 'fail': return fail(ctx, args._[0], args);
    case 'beat': return beat(ctx, args._[0]);
    case 'status': return status(ctx, args);
    case 'reap': return reap(ctx, args);
    case 'collect': return collect(ctx, args);
    case 'land': return land(ctx, args);
    case 'round': return round(ctx);
    case 'browser': {
      if (!args.rest?.length) throw new UsageError('Usage: node tools/work.mjs browser -- <command…>');
      if (!ctx.state) throw new UsageError('No work folder: pass --work <dir>, set OPENVFX_WORK, or run git config openvfx.work <dir>.');
      const max = Math.max(1, Number.parseInt(process.env.OPENVFX_BROWSERS ?? '6', 10) || 6);
      const { acquireBrowserSlot } = await import('./lib/browser.mjs');
      const release = await acquireBrowserSlot({ dir: join(ctx.state, 'locks', 'browser'), max });
      const child = spawn(args.rest[0], args.rest.slice(1), { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, OPENVFX_BROWSER_HELD: '1' } });
      return new Promise((resolve) => {
        child.on('exit', (code) => { release(); resolve(code ?? 1); });
        child.on('error', (error) => { release(); console.error(error.message); resolve(1); });
      });
    }
    default: throw new UsageError(USAGE);
  }
}

try {
  process.exitCode = await main();
} catch (error) {
  if (error instanceof UsageError) {
    console.error(error.message);
    process.exitCode = 2;
  } else {
    console.error(String(error?.stderr || error?.stack || error).trim().split('\n').slice(0, 8).join('\n'));
    process.exitCode = 1;
  }
}
