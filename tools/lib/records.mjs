// The two per-effect records kept in git, one small file each so authors on different branches never collide:
//   registry/gate/<id>.json     written by tools/check.mjs when an effect passes the full gate
//   registry/review/<id>.json   written by tools/review.mjs: who made it, who judged it, and the verdict
// Both hold the sha256 of the effect's source files, so a record stops counting the moment the source changes.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, fileOfEffect } from './effects.mjs';
import { scanEffect } from './scan.mjs';

/** Raise when a rule of the gate changes in a way that old passes no longer prove: every record then goes stale. */
export const GATE_VERSION = 6;
export const GATE_DIR = join(ROOT, 'registry', 'gate');
export const REVIEW_DIR = join(ROOT, 'registry', 'review');
export const gatePath = (id) => join(GATE_DIR, `${id}.json`);
export const reviewPath = (id) => join(REVIEW_DIR, `${id}.json`);

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

/** The gate record of an effect, or null when it has none. */
export const readRecord = (id) => readJson(gatePath(id));
/** The review record of an effect, or null when it has none. */
export const readReview = (id) => readJson(reviewPath(id));

/** The effect's own file and each shape file it imports: what a pass or a review was made on. */
export function effectSources(id) {
  const file = fileOfEffect(id);
  if (!existsSync(join(ROOT, file))) return [];
  return [file, ...scanEffect(file).shapes];
}

/** sha256 of each file, keyed by repository path, in a stable order. */
export function sourceHashes(files) {
  const out = {};
  for (const file of [...files].sort()) out[file] = createHash('sha256').update(readFileSync(join(ROOT, file))).digest('hex');
  return out;
}

/** Files whose content differs between a stored hash list and the tree as it is now. */
export function changedSince(stored, files) {
  const now = sourceHashes(files);
  return [...new Set([...Object.keys(now), ...Object.keys(stored ?? {})])].filter((f) => now[f] !== stored?.[f]).sort();
}

/** Why an effect's gate record does not prove it passed as it stands now, or '' when it does. */
export function recordProblem(id, files = effectSources(id)) {
  const record = readRecord(id);
  if (!record) return 'has no gate record: run node tools/check.mjs on it';
  if (record.gate !== GATE_VERSION) return `its gate record is from gate version ${record.gate}, the gate is now version ${GATE_VERSION}`;
  if (record.pass !== true || record.looked !== true) return 'its gate record is not a full pass';
  const changed = changedSince(record.source, files);
  return changed.length > 0 ? `changed since it passed the gate: ${changed.join(', ')}` : '';
}

/** Why an effect does not count as reviewed as it stands now, or '' when it does. */
export function reviewProblem(id, files = effectSources(id)) {
  const review = readReview(id);
  if (!review) return 'has not been sent for review';
  if (review.verdict !== 'approve') return review.verdict === 'reject' ? `was rejected by ${review.reviewer}` : 'is waiting for a reviewer';
  if (!review.reviewer || review.reviewer.trim().toLowerCase() === String(review.author ?? '').trim().toLowerCase()) return 'was approved by its own author';
  const changed = changedSince(review.source, files);
  return changed.length > 0 ? `changed since it was approved: ${changed.join(', ')}` : '';
}

/** Signatures of every effect that has passed, for the look-alike comparison. */
export function readSignatures() {
  const out = {};
  let names = [];
  try {
    names = readdirSync(GATE_DIR).filter((n) => n.endsWith('.json'));
  } catch {
    names = [];
  }
  for (const name of names) {
    const record = readRecord(name.slice(0, -5));
    if (record?.pass && typeof record.signature === 'string') out[record.id] = record.signature;
  }
  return out;
}
