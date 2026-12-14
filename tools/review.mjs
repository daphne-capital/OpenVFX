#!/usr/bin/env node
// The review record: an effect is finished only when someone other than its author has looked at it and approved.
//   node tools/review.mjs request <id> --author <name>     the author, after the gate passes: renders the sheet
//   node tools/review.mjs verdict <id> --by <name> --approve|--reject --scores reads=4,timing=4,style=4,distinct=4,complete=4,customisable=4 --notes "..."
//   node tools/review.mjs status [<id>...]                  gate and review state of every effect
//   node tools/review.mjs log <id>                          every verdict the effect has had, oldest first
//   node tools/review.mjs verify                            exit 1 unless every effect is approved as it stands (CI)
// The record is registry/review/<id>.json. It holds the sha256 of the source that was judged, so editing the
// effect afterwards voids the approval. The tool refuses an approval by the author, an approval with any score
// under 3, and a verdict on source that changed since the request.
// The top level of the record is the latest request or verdict: all that status and verify read (through
// reviewProblem in tools/lib/records.mjs). No verdict is lost: when a new verdict or a new request replaces a verdict, the old one moves to the end
// of the record's `history` array, so history is oldest first.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, effectFiles, fileOfEffect } from './lib/effects.mjs';
import { REVIEW_DIR, changedSince, effectSources, readReview, recordProblem, reviewPath, reviewProblem, sourceHashes } from './lib/records.mjs';
import { parseArgs } from './render.mjs';

/** What a reviewer scores, 1 (unusable) to 5 (as good as the best in the library). The critic skill explains each. */
export const CRITERIA = ['reads', 'timing', 'style', 'distinct', 'complete', 'customisable'];
const PASS_SCORE = 3;
const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
const allIds = () => effectFiles().map((f) => f.replace(/^effects\//, '').replace(/\.ts$/, '').replace('/', '.'));

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

function write(id, record) {
  mkdirSync(REVIEW_DIR, { recursive: true });
  writeFileSync(reviewPath(id), `${JSON.stringify(record, null, 2)}\n`);
}

/** A record without its history: how one request or verdict is kept. */
const entryOf = ({ history: _history, ...rest }) => rest;
const isVerdict = (record) => record?.verdict === 'approve' || record?.verdict === 'reject';
/** The history a record replacing `old` carries: old's history, then old itself when it was a verdict. */
const historyAfter = (old) => [...(Array.isArray(old?.history) ? old.history : []), ...(isVerdict(old) ? [entryOf(old)] : [])];

/** Render the sheet a reviewer judges. Returns its path and sha256, so the record says what was looked at. */
function renderSheet(id) {
  const out = join(ROOT, '.preview', 'review', `${id}.png`);
  mkdirSync(join(ROOT, '.preview', 'review'), { recursive: true });
  execFileSync(process.execPath, [join(ROOT, 'tools', 'render.mjs'), id, '--matrix', '--out', out], { stdio: ['ignore', 'ignore', 'inherit'] });
  return { path: out, sha256: createHash('sha256').update(readFileSync(out)).digest('hex') };
}

function request(id, args) {
  const author = typeof args.author === 'string' ? args.author.trim() : '';
  if (!author) fail('Say who made it: --author <your agent or person name>', 2);
  const gate = recordProblem(id);
  if (gate) fail(`${id} ${gate}. An effect is sent for review only after it passes the gate.`);
  const sheet = renderSheet(id);
  const at = new Date().toISOString();
  write(id, { id, author, verdict: 'requested', reviewer: null, scores: null, notes: '', source: sourceHashes(effectSources(id)), sheet: sheet.sha256, at, history: historyAfter(readReview(id)) });
  console.log(`Review requested for ${id} by ${author}.`);
  console.log(`Sheet: ${sheet.path}`);
  console.log('Now hand it to a FRESH agent or person who did not write it, with the openvfx-critic skill. You may not judge it yourself.');
}

function verdict(id, args) {
  const reviewer = typeof args.by === 'string' ? args.by.trim() : '';
  if (!reviewer) fail('Say who is judging: --by <your agent or person name>', 2);
  if (args.approve === args.reject) fail('Give exactly one of --approve or --reject.', 2);
  const review = readReview(id);
  if (!review) fail(`${id} has not been sent for review: its author runs "node tools/review.mjs request ${id} --author <name>" first.`);
  if (same(reviewer, review.author)) fail(`${reviewer} wrote ${id} and cannot judge it. A different agent or person must.`);
  const changed = changedSince(review.source, effectSources(id));
  if (changed.length > 0) fail(`${id} changed since the review was requested (${changed.join(', ')}). Its author must pass the gate and request review again.`);
  const gate = recordProblem(id);
  if (gate) fail(`${id} ${gate}.`);
  const scores = {};
  for (const part of String(args.scores ?? '').split(',').filter(Boolean)) {
    const [key, value] = part.split('=');
    scores[key.trim()] = Number(value);
  }
  const missing = CRITERIA.filter((c) => !Number.isInteger(scores[c]) || scores[c] < 1 || scores[c] > 5);
  if (missing.length > 0 || Object.keys(scores).length !== CRITERIA.length) fail(`Score every criterion 1 to 5: --scores ${CRITERIA.map((c) => `${c}=N`).join(',')}`, 2);
  const notes = typeof args.notes === 'string' ? args.notes.trim() : '';
  if (notes.length < 40) fail('Say what you saw in --notes "...": at least a sentence on what works and what does not.', 2);
  const low = CRITERIA.filter((c) => scores[c] < PASS_SCORE);
  if (args.approve && low.length > 0) fail(`Cannot approve with a score under ${PASS_SCORE} (${low.join(', ')}). Reject it with the fix you want.`);
  const history = historyAfter(review);
  write(id, { ...entryOf(review), verdict: args.approve ? 'approve' : 'reject', reviewer, scores, notes, at: new Date().toISOString(), history });
  console.log(`${id}: ${args.approve ? 'APPROVED' : 'REJECTED'} by ${reviewer}.${history.length > 0 ? ` ${history.length} earlier verdict(s) kept: node tools/review.mjs log ${id}` : ''}`);
}

/** Print every verdict an effect has had, oldest first, then the current state. */
function log(id) {
  const review = readReview(id);
  if (!review) fail(`${id} has no review record: its author runs "node tools/review.mjs request ${id} --author <name>" first.`);
  const files = effectSources(id);
  const entries = [...(Array.isArray(review.history) ? review.history : []), entryOf(review)];
  console.log(`${id}: ${entries.filter(isVerdict).length} verdict(s), oldest first`);
  entries.forEach((e, i) => {
    const when = e.at ? e.at.replace('T', ' ').replace(/\.\d+Z$/, 'Z') : 'no date';
    const judged = changedSince(e.source, files).length === 0 ? 'the source as it is now' : 'an earlier version of the source';
    if (!isVerdict(e)) {
      console.log(`${i + 1}. requested by ${e.author} (${when}), on ${judged}: waiting for a reviewer`);
      return;
    }
    console.log(`${i + 1}. ${e.verdict} by ${e.reviewer} (${when}), author ${e.author}, on ${judged}`);
    console.log(`   scores: ${CRITERIA.map((c) => `${c}=${e.scores?.[c] ?? '?'}`).join(' ')}`);
    console.log(`   notes: ${e.notes}`);
  });
  const problem = reviewProblem(id);
  console.log(`Now: ${problem ? `${id} ${problem}` : `approved by ${review.reviewer}`}.`);
}

function status(ids) {
  const rows = (ids.length > 0 ? ids : allIds()).map((id) => {
    const review = readReview(id);
    const gate = recordProblem(id);
    const problem = reviewProblem(id);
    return { effect: id, gate: gate ? `no: ${gate}` : 'passed', review: problem ? problem : `approved by ${review.reviewer}`, author: review?.author ?? '' };
  });
  console.table(rows);
  return rows;
}

if (import.meta.filename === process.argv[1]) {
  const [command, ...rest] = process.argv.slice(2);
  const args = parseArgs(rest);
  const ids = args._;
  for (const id of ids) if (!existsSync(join(ROOT, fileOfEffect(id)))) fail(`No file ${fileOfEffect(id)} for effect "${id}".`, 2);
  if (command === 'request' && ids.length === 1) request(ids[0], args);
  else if (command === 'verdict' && ids.length === 1) verdict(ids[0], args);
  else if (command === 'status') status(ids);
  else if (command === 'log' && ids.length === 1) log(ids[0]);
  else if (command === 'verify') {
    const open = allIds().map((id) => ({ id, problem: recordProblem(id) || reviewProblem(id) })).filter((r) => r.problem);
    for (const r of open) console.log(`${r.id} ${r.problem}`);
    console.log(open.length === 0 ? 'Every effect has passed the gate and been approved by someone other than its author.' : `\n${open.length} effect(s) are not finished.`);
    process.exit(open.length === 0 ? 0 : 1);
  } else fail('Usage: node tools/review.mjs request <id> --author <name> | verdict <id> --by <name> --approve|--reject --scores ... --notes "..." | status [<id>...] | log <id> | verify', 2);
}
