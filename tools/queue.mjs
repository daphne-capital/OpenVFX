#!/usr/bin/env node
// The work queue: effects waiting to be made. One JSON file per item, queue/<category>/<name>.json.
//   node tools/queue.mjs list [--category impact] [--wave 1] [--open]   what is waiting, claimed and done
//   node tools/queue.mjs next [--category impact] [--count 5]          the first open items, in queue order
//   node tools/queue.mjs show <id>                                     the full brief of one item
//   node tools/queue.mjs claim <id>                                    take it: creates the branch effect/<id>
//   node tools/queue.mjs verify                                        every item is well formed (CI)
// An item is CLAIMED when a branch named effect/<id> exists, here or on origin: creating a branch is atomic, so
// two agents cannot both take one item. It is DONE when effects/<category>/<name>.ts exists; the same change
// deletes the queue file.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CATEGORIES } from '../core/define.ts';
import { EVENT_NAMES } from '../events/vocabulary.ts';
import { ROOT, fileOfEffect } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const QUEUE = join(ROOT, 'queue');
const TIMINGS = ['once', 'loop', 'sustained', 'reactive', 'transition'];
const ID = /^[a-z]+\.[a-z0-9]+(-[a-z0-9]+)*$/;

/** Every queue item, sorted by wave, then category, then name. An unreadable file becomes an item with `error`. */
export function readQueue() {
  const items = [];
  let categories = [];
  try {
    categories = readdirSync(QUEUE, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    categories = [];
  }
  for (const category of categories) {
    for (const name of readdirSync(join(QUEUE, category)).filter((n) => n.endsWith('.json'))) {
      const file = `queue/${category}/${name}`;
      try {
        items.push({ ...JSON.parse(readFileSync(join(ROOT, file), 'utf8')), file });
      } catch (error) {
        items.push({ id: `${category}.${name.slice(0, -5)}`, file, error: error instanceof Error ? error.message : String(error) });
      }
    }
  }
  return items.sort((a, b) => (a.wave ?? 9) - (b.wave ?? 9) || a.id.localeCompare(b.id));
}

/** Problems with one item, as sentences. Empty when it is well formed. */
export function itemProblems(item, all = []) {
  const p = [];
  if (item.error) return [`not valid JSON: ${item.error}`];
  if (typeof item.id !== 'string' || !ID.test(item.id)) return ['id must look like "category.kebab-name"'];
  const [category, name] = item.id.split('.');
  if (item.file !== `queue/${category}/${name}.json`) p.push(`must be the file queue/${category}/${name}.json`);
  if (!CATEGORIES.includes(category)) p.push(`category "${category}" is not in CATEGORIES (core/define.ts)`);
  if (typeof item.title !== 'string' || item.title.length < 3 || item.title.length > 40) p.push('title must be 3 to 40 characters: the plain name a player would use');
  if (!TIMINGS.includes(item.timing)) p.push(`timing must be one of ${TIMINGS.join(', ')}`);
  if (!Number.isInteger(item.wave) || item.wave < 1 || item.wave > 6) p.push('wave must be 1 to 6');
  if (!Array.isArray(item.events) || item.events.some((e) => !EVENT_NAMES.includes(e))) p.push(`events must come from events/vocabulary.ts: ${(item.events ?? []).filter((e) => !EVENT_NAMES.includes(e)).join(', ') || 'missing'}`);
  if (typeof item.brief !== 'string' || item.brief.length < 120) p.push('brief must describe the effect in at least 120 characters: what is seen, in what order, and how it ends');
  if (!Array.isArray(item.differsFrom)) p.push('differsFrom must list the ids of the closest effects (existing or queued), or be empty');
  if (item.source !== undefined && typeof item.source !== 'string') p.push('source must be "<catalogue domain>/<idea id>" when given');
  if (all.filter((o) => o.id === item.id).length > 1) p.push('appears more than once in the queue');
  return p;
}

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 });
  } catch {
    return '';
  }
}

/** Ids that some branch has claimed, here or on origin (when origin can be reached). */
export function claimed({ remote = true } = {}) {
  const ids = new Set();
  for (const line of git(['for-each-ref', '--format=%(refname:short)', 'refs/heads/effect', 'refs/remotes/origin/effect']).split('\n')) {
    const m = /(?:^|\/)effect\/(.+)$/.exec(line.trim());
    if (m) ids.add(m[1]);
  }
  if (remote) {
    for (const line of git(['ls-remote', '--heads', 'origin', 'effect/*']).split('\n')) {
      const m = /refs\/heads\/effect\/(.+)$/.exec(line.trim());
      if (m) ids.add(m[1]);
    }
  }
  return ids;
}

export function stateOf(item, taken) {
  if (existsSync(join(ROOT, fileOfEffect(item.id)))) return 'done';
  return taken.has(item.id) ? 'claimed' : 'open';
}

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

if (import.meta.filename === process.argv[1]) {
  const [command, ...rest] = process.argv.slice(2);
  const args = parseArgs(rest);
  const items = readQueue();
  const pick = (list) => list.filter((i) => (!args.category || i.id.startsWith(`${args.category}.`)) && (!args.wave || i.wave === Number(args.wave)));
  if (command === 'list' || command === 'next') {
    const taken = claimed({ remote: args.offline !== true });
    let rows = pick(items).map((i) => ({ id: i.id, title: i.title, wave: i.wave, timing: i.timing, state: stateOf(i, taken) }));
    if (command === 'next' || args.open) rows = rows.filter((r) => r.state === 'open');
    if (command === 'next') rows = rows.slice(0, Number(args.count ?? 5));
    if (args.json) console.log(JSON.stringify(rows, null, 2));
    else {
      console.table(rows);
      const count = (s) => pick(items).filter((i) => stateOf(i, taken) === s).length;
      console.log(`${count('open')} open, ${count('claimed')} claimed, ${count('done')} done.`);
    }
  } else if (command === 'show' && args._.length === 1) {
    const item = items.find((i) => i.id === args._[0]);
    if (!item) fail(`No queue item "${args._[0]}". Try: node tools/queue.mjs list`, 2);
    console.log(JSON.stringify(item, null, 2));
    console.log(`\nRun node tools/queue.mjs claim ${item.id}, then node tools/slot.mjs open <slot> ${item.id}. In that slot, run node tools/new.mjs ${item.id} and follow docs/AUTHORING.md.`);
  } else if (command === 'claim' && args._.length === 1) {
    const id = args._[0];
    const item = items.find((i) => i.id === id);
    if (!item) fail(`No queue item "${id}".`, 2);
    const state = stateOf(item, claimed());
    if (state !== 'open') fail(`${id} is already ${state}. Pick another: node tools/queue.mjs next`);
    try {
      execFileSync('git', ['branch', `effect/${id}`, typeof args.base === 'string' ? args.base : 'HEAD'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] });
    } catch (error) {
      fail(`Could not create the branch effect/${id}: someone took it first, or this is not a git checkout.\n${error instanceof Error ? error.message : String(error)}`);
    }
    console.log(`Claimed ${id}: the branch effect/${id} now exists.`);
    console.log(`Work on it in your slot's worktree, one reused worktree per agent, so other agents' files are never in your way:\n  node tools/slot.mjs open <slot> ${id}`);
    console.log('The claim is local to this repository. Coordinate with other machines before starting work.');
  } else if (command === 'verify') {
    const bad = items.map((i) => ({ id: i.id, problems: itemProblems(i, items) })).filter((r) => r.problems.length > 0);
    for (const r of bad) console.log(`${r.id}: ${r.problems.join('; ')}`);
    console.log(bad.length === 0 ? `${items.length} queue item(s), all well formed.` : `\n${bad.length} of ${items.length} queue item(s) have problems.`);
    process.exit(bad.length === 0 ? 0 : 1);
  } else fail('Usage: node tools/queue.mjs list|next [--category c] [--wave n] [--open] [--count n] [--offline] [--json] | show <id> | claim <id> [--base ref] | verify', 2);
}
