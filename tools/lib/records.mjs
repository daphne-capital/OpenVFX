// The per-effect records kept in git, one small file each so authors on different branches never collide:
//   registry/gate/<id>.json     written by tools/check.mjs when an effect passes the full gate
//   registry/review/<id>.json   written by tools/review.mjs: who made it, who judged it, and the verdict
//   registry/tags/<id>.json     its kind, object parts and grades, written by the tagging jobs (read here, never written)
// Each holds the sha256 of the effect's source files, so a record stops counting the moment the source changes.
// Also here: quality(), the chance a strict review approves an effect, from these records.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, fileOfEffect } from './effects.mjs';
import { scanEffect } from './scan.mjs';

/** Raise when a rule of the gate changes in a way that old passes no longer prove: every record then goes stale. */
export const GATE_VERSION = 6;
export const GATE_DIR = join(ROOT, 'registry', 'gate');
export const REVIEW_DIR = join(ROOT, 'registry', 'review');
export const TAGS_DIR = join(ROOT, 'registry', 'tags');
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

/**
 * The tags record of an effect (registry/tags/<id>.json under `root`), or null when it has none or it is not a
 * record: { v: 1, id, src: { file: sha256 }, kind, kind2, objects: [], bare: 'y' | 'c' | 'n', cats, themes, by, at }.
 */
export function readTags(id, root = ROOT) {
  const t = readJson(join(root, 'registry', 'tags', `${id}.json`));
  return t && typeof t === 'object' && !Array.isArray(t) && t.v === 1 && t.id === id ? t : null;
}

// ---------------------------------------------------------------- quality

/**
 * Gate warnings that say nothing about how an effect looks, so they do not lower its quality: `no-kind` only says
 * the keyword fields are missing.
 */
export const NEUTRAL_WARNINGS = new Set(['no-kind']);
/** Gate warnings that name a known defect a strict reviewer rejects (research of 16 Dec 2026, quality defects table). */
export const DEFECT_WARNINGS = new Set(['disc-hole-zero']);

/**
 * The numbers quality() uses. Each says where it comes from; the ones marked "not measured" are first guesses that
 * calibration replaces once enough reviews of that kind of effect exist.
 */
export const QUALITY = {
  // An approval on the current gate, unchanged since: the reference judge has said yes.
  approved: 1,
  // Approved, but its gate record is from an older gate version: the newer checks have not been run on it.
  // Not measured (no approved effect had an old gate record on 16 Dec 2026): a first guess.
  approvedOldGate: 0.8,
  // Rejected: the reference judge has said no.
  rejected: 0,
  // The share of first verdicts that were approvals: 83 of 142 reviewed effects (59 rejected first, 42%), counted
  // from the review records' histories on 16 Dec 2026.
  firstPass: 0.58,
  // Factor for a gate record from an older gate version. Not measured: none of the 180 effects on gate versions 2
  // to 5 has a verdict (review refuses them until they pass the current gate), so this is a first guess.
  oldGate: 0.7,
  // Factor for each other gate warning, at most `warnedFloor` in all. Measured 16 Dec 2026: first verdicts on
  // effects with a warning approved 20 of 34, without one 63 of 108, no clear difference at that size; kept small.
  warned: 0.95,
  warnedFloor: 0.85,
  // Factor for each known defect (a defect warning, or one named by the caller). Not measured well: 11 of 15
  // reviewed disc-hole effects were approved first, but those reviews predate the defect being named.
  defect: 0.8,
  // Factor for a quick picture screen grade (tags record `screen: { g }`), used only while there is no verdict.
  // Not measured yet: a first guess until screen grades are compared with critic verdicts.
  screen: { y: 1.25, c: 1, n: 0.5 },
};

/**
 * The chance that a strict review approves an effect, from its records. Pure: the caller says whether the sources
 * changed since each record.
 *   gate           its gate record, or null
 *   review         its review record, or null
 *   gateChanged    its sources differ from those the gate record names
 *   reviewChanged  its sources differ from those the approval was given on
 *   defects        known defects found some other way (names), besides its defect warnings
 *   screen         a quick picture screen grade, 'y' | 'c' | 'n' (tags record `screen.g`), or null; used only
 *                  when there is no review verdict
 *   version        the current gate version (GATE_VERSION)
 * Returns { q, served, why }: `served` is false when the effect does not pass the gate as it stands (it is never
 * offered, and q is 0); `why` lists what set the number.
 */
export function quality({ gate = null, review = null, gateChanged = false, reviewChanged = false, defects = [], screen = null, version = GATE_VERSION } = {}) {
  const passes = gate !== null && gate.pass === true && gate.looked === true && !gateChanged;
  if (!passes) return { q: 0, served: false, why: [gate === null ? 'no gate record' : gateChanged ? 'changed since its gate record' : 'gate record is not a full pass'] };
  const current = gate.gate === version;
  const verdict = review?.verdict;
  const fresh = !reviewChanged && review?.reviewer && String(review.reviewer).trim().toLowerCase() !== String(review.author ?? '').trim().toLowerCase();
  if (verdict === 'reject') return { q: QUALITY.rejected, served: true, why: ['rejected'] };
  if (verdict === 'approve' && fresh) {
    return current ? { q: QUALITY.approved, served: true, why: ['approved on the current gate'] }
      : { q: QUALITY.approvedOldGate, served: true, why: [`approved, gate version ${gate.gate}`] };
  }
  const why = [`first-pass rate ${QUALITY.firstPass}`];
  let q = QUALITY.firstPass;
  if (!current) {
    q *= QUALITY.oldGate;
    why.push(`gate version ${gate.gate}`);
  }
  const warned = Array.isArray(gate.warned) ? gate.warned.filter((w) => typeof w === 'string') : [];
  const found = [...new Set([...warned.filter((w) => DEFECT_WARNINGS.has(w)), ...defects])];
  const plain = warned.filter((w) => !NEUTRAL_WARNINGS.has(w) && !DEFECT_WARNINGS.has(w));
  if (plain.length > 0) {
    q *= Math.max(QUALITY.warnedFloor, QUALITY.warned ** plain.length);
    why.push(`warned: ${plain.join(', ')}`);
  }
  if (found.length > 0) {
    q *= QUALITY.defect ** found.length;
    why.push(`defects: ${found.join(', ')}`);
  }
  const verdictGiven = verdict === 'approve' || verdict === 'reject';
  if (!verdictGiven && Object.hasOwn(QUALITY.screen, screen ?? '') && QUALITY.screen[screen] !== 1) {
    q = Math.min(0.95, q * QUALITY.screen[screen]);
    why.push(`screen ${screen}`);
  }
  return { q: Number(q.toFixed(4)), served: true, why };
}

/** quality() of an effect as it stands under ROOT, reading its records and hashing its sources. */
export function qualityOf(id, { defects = [], files = effectSources(id) } = {}) {
  const gate = readRecord(id);
  const review = readReview(id);
  const g = readTags(id)?.screen?.g;
  return quality({
    gate, review, defects, screen: g === 'y' || g === 'c' || g === 'n' ? g : null,
    gateChanged: gate ? changedSince(gate.source, files).length > 0 : false,
    reviewChanged: review ? changedSince(review.source, files).length > 0 : false,
  });
}

/** The effect's own file and every shape and block it imports: what a pass or a review was made on. */
export function effectSources(id) {
  const file = fileOfEffect(id);
  if (!existsSync(join(ROOT, file))) return [];
  const scan = scanEffect(file);
  return [file, ...scan.shapes, ...scan.blocks];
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
