#!/usr/bin/env node
// What players of the site and users of the API tell us about matches: kept under the work folder, never committed.
//
//   node tools/feedback.mjs ingest <file.jsonl> [--work <dir>]   add reports (duplicates are skipped)
//   node tools/feedback.mjs totals [--json] [--work <dir>]       per link: upheld and rejected; missed searches
//   node tools/feedback.mjs format                               the line format a site endpoint must write
//
// A report is one JSON line {k, e?, ok, at}: k the keyword as typed (or a keyword ref such as head:explosion),
// e the effect id (or a pair of ids) the match showed, ok true when it was right, false when it was wrong; a
// report without e is a missed search (nothing matched). ingest keeps them in <work>/feedback/reports.jsonl and
// writes <work>/feedback/totals.json: {v, links: [{k, e, upheld, n}], missed: [{k, n}]}. The links feed the
// calibration as the judge "user" (upheld out of n); the missed searches go into the gaps list.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workRoot } from './lib/workroot.mjs';

const ROOT = resolve(import.meta.dirname, '..');

export const FORMAT = [
  'One JSON object per line, UTF-8, no line breaks inside it:',
  '  {"k": "<keyword as typed, at most 200 characters>", "e": "<effect id>" | ["<id>", "<id>"], "ok": true | false, "at": "<ISO 8601 time>"}',
  '"e" is the effect the page or API showed for "k" (a pair when it showed a combination). Leave "e" out when the',
  'search showed nothing; "ok" is then false. "ok" is true when the user kept the match, false when they said it was',
  'wrong. Nothing else goes in a line: no user id, address or other personal data.',
  'Example lines:',
  '  {"k": "coin pickup", "e": "pickup.coin", "ok": true, "at": "2026-12-16T10:00:00Z"}',
  '  {"k": "lava geyser", "ok": false, "at": "2026-12-16T10:01:00Z"}',
].join('\n');

const ID = /^[a-z0-9-]+\.[a-z0-9-]+$/;

/** Check one parsed line; returns a clean report or an error text. */
export function clean(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return 'not a JSON object';
  if (typeof r.k !== 'string' || !r.k.trim() || r.k.length > 200) return '"k" must be a keyword of 1 to 200 characters';
  if (typeof r.ok !== 'boolean') return '"ok" must be true or false';
  if (r.e !== undefined && !(typeof r.e === 'string' && ID.test(r.e)) && !(Array.isArray(r.e) && r.e.length === 2 && r.e.every((x) => typeof x === 'string' && ID.test(x)))) return '"e" must be an effect id or a pair of them';
  if (r.e === undefined && r.ok) return 'a report without "e" is a missed search: "ok" must be false';
  if (typeof r.at !== 'string' || Number.isNaN(Date.parse(r.at))) return '"at" must be a time';
  const extra = Object.keys(r).filter((k) => !['k', 'e', 'ok', 'at'].includes(k));
  if (extra.length) return `unknown field(s): ${extra.join(', ')}`;
  return { k: r.k.trim().toLowerCase().replace(/\s+/g, ' '), ...(r.e !== undefined ? { e: r.e } : {}), ok: r.ok, at: new Date(r.at).toISOString() };
}

const keyOf = (r) => createHash('sha256').update(JSON.stringify([r.k, r.e ?? null, r.ok, r.at])).digest('hex').slice(0, 16);

/** Totals over clean reports. */
export function totals(reports) {
  const links = new Map();
  const missed = new Map();
  for (const r of reports) {
    if (r.e === undefined) { missed.set(r.k, (missed.get(r.k) ?? 0) + 1); continue; }
    const key = JSON.stringify([r.k, r.e]);
    const row = links.get(key) ?? { k: r.k, e: r.e, upheld: 0, n: 0 };
    row.n += 1;
    if (r.ok) row.upheld += 1;
    links.set(key, row);
  }
  return {
    v: 1,
    reports: reports.length,
    links: [...links.values()].sort((a, b) => b.n - a.n || (a.k < b.k ? -1 : 1)),
    missed: [...missed.entries()].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n || (a.k < b.k ? -1 : 1)),
  };
}

export function feedbackDir(work) {
  if (!work) throw new Error('feedback needs a work folder (--work, OPENVFX_WORK or git config openvfx.work)');
  return join(work, 'feedback');
}

const readReports = (dir) => (existsSync(join(dir, 'reports.jsonl')) ? readFileSync(join(dir, 'reports.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

/** Add the lines of a file; returns { added, duplicates, bad: [{ line, why }] }. */
export function ingest(text, dir) {
  mkdirSync(dir, { recursive: true });
  const have = new Set(readReports(dir).map(keyOf));
  const add = [];
  const bad = [];
  let duplicates = 0;
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    let parsed;
    try { parsed = JSON.parse(line); } catch { bad.push({ line: i + 1, why: 'not JSON' }); return; }
    const r = clean(parsed);
    if (typeof r === 'string') { bad.push({ line: i + 1, why: r }); return; }
    const key = keyOf(r);
    if (have.has(key)) { duplicates += 1; return; }
    have.add(key);
    add.push(r);
  });
  if (add.length) appendFileSync(join(dir, 'reports.jsonl'), add.map((r) => `${JSON.stringify(r)}\n`).join(''));
  writeFileSync(join(dir, 'totals.json'), `${JSON.stringify(totals(readReports(dir)), null, 1)}\n`);
  return { added: add.length, duplicates, bad };
}

async function main(argv) {
  const cmd = argv[0];
  const flag = (n) => { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
  if (cmd === 'format') { console.log(FORMAT); return 0; }
  let dir;
  try { dir = feedbackDir(workRoot({ work: flag('--work'), cwd: ROOT }).work); } catch (error) { console.error(error.message); return 1; }
  if (cmd === 'ingest' && argv[1]) {
    const r = ingest(readFileSync(resolve(argv[1]), 'utf8'), dir);
    for (const b of r.bad.slice(0, 20)) console.log(`  line ${b.line}: ${b.why}`);
    console.log(`${r.added} report(s) added, ${r.duplicates} already there, ${r.bad.length} refused`);
    return r.bad.length ? 1 : 0;
  }
  if (cmd === 'totals') {
    const t = totals(readReports(dir));
    if (argv.includes('--json')) console.log(JSON.stringify(t));
    else {
      for (const l of t.links.slice(0, 15)) console.log(`  ${l.upheld}/${l.n}  ${l.k} -> ${[].concat(l.e).join(' + ')}`);
      for (const m of t.missed.slice(0, 15)) console.log(`  missed ${m.n}x  ${m.k}`);
      console.log(`${t.reports} reports: ${t.links.length} links judged by users, ${t.missed.length} missed searches`);
    }
    return 0;
  }
  console.error('usage: node tools/feedback.mjs ingest <file.jsonl> | totals [--json] | format   [--work dir]');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
