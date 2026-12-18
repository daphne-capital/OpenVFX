// Checks on the rendered picture, from the numbers tools/stage/stage.ts measures in the browser:
// can it be seen on every background and at thumbnail size, is it blown out, does it flash, is it a copy.
import { FLASH } from '../stage/flash.ts';

/**
 * Limits. `white` is OpenGames' blown-out-pixel limit; `flashes` is WCAG 2.3.1 (three general flashes a second).
 * `quadEdge` is the largest change from the background allowed just inside the border of a shape's own quad, 0 to 1.
 * `recolour` is the share of an effect's drawn light that must change colour on screen between two recolours.
 */
export const LIMITS = { peakCoverage: 0.015, seenShare: 0.3, seenCoverage: 0.003, white: 0.06, flashes: 3, duplicate: 0.985, similar: 0.95, gpuMs: 8, spill: 0.001, quadEdge: 0.1, recolour: 0.5 };

export const LOOK_VARIANTS = [
  { key: 'neon-dark', theme: 'neon', bg: 'dark' },
  { key: 'toon-mid', theme: 'toon', bg: 'mid' },
  { key: 'pixel-dark', theme: 'pixel', bg: 'dark' },
  { key: 'neon-light', theme: 'neon', bg: 'light' },
  { key: 'toon-light', theme: 'toon', bg: 'light' },
];

// Flashes are measured and counted by tools/stage/flash.ts: the same code runs in the browser stage (measure() with
// `screen`) and in Node. Its header lists each rule with the WCAG 2.3.1 text it comes from. Re-exported here so the
// picture checks and their tests take flash code from one place.
export { FLASH, countFlashes, countRedFlashes, flashGrid, flashSeries, measureFlashes, measureFrame } from '../stage/flash.ts';

/** The screen variants flashes are measured on (the `screen*` jobs in tools/check.mjs measureAll), as the checks name them. */
export const FLASH_VARIANTS = [
  { key: 'screen', label: 'neon on dark' },
  { key: 'screen-light', label: 'neon on light' },
  { key: 'screen-toon', label: 'toon on dark' },
  { key: 'screen-pixel', label: 'pixel on dark' },
];

/** One count, in words: the worst second in any one spot. */
function flashWords(c) {
  if (c.transitions === 0) return 'no flash';
  return `${c.transitions} transition(s) = ${c.flashes} flash(es) in one second${c.cell ? ` at cell ${c.cell.join(',')}, from ${c.at} s` : ''}`;
}

/** Cells in a signature: 8 moments of an 8 by 8 grid, once for the picture and once for its motion. */
const CELLS = 512;

/**
 * Pack a measured signature into a short string for the gate record. `shape` is how strongly each cell differs
 * from the background at 8 moments; `motion` is how much each cell changed since the frame before, at the same
 * moments. Stored as one byte a cell with a square-root curve, which keeps faint cells.
 */
export function encodeSignature(shape, motion) {
  if (!shape || shape.length !== CELLS) return '';
  const bytes = new Uint8Array(CELLS * 2);
  const q = (v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v ?? 0))) * 255);
  for (let i = 0; i < CELLS; i += 1) {
    bytes[i] = q(shape[i]);
    bytes[CELLS + i] = q(motion?.[i]);
  }
  return `v2:${Buffer.from(bytes).toString('base64')}`;
}

function decodeSignature(text) {
  if (typeof text !== 'string' || !text.startsWith('v2:')) return null;
  const bytes = Buffer.from(text.slice(3), 'base64');
  if (bytes.length !== CELLS * 2) return null;
  const value = (i) => (bytes[i] / 255) ** 2;
  return { shape: Array.from({ length: CELLS }, (_, i) => value(i)), motion: Array.from({ length: CELLS }, (_, i) => value(CELLS + i)) };
}

/**
 * How alike two effects are, 0 (nothing in common) to 1 (the same pictures over time). Colour is ignored on
 * purpose, so a copy with only its colours changed still scores 1. Two effects with the same outline but
 * different movement (a still bubble and a turning portal) score well under a copy.
 */
export function similarity(a, b) {
  return compareSignatures(prepareSignature(a), prepareSignature(b));
}

/** Decode and normalise once for all-pairs comparisons. Keep the gate's order of operations. */
export function prepareSignature(text) {
  const x = decodeSignature(text);
  if (!x) return null;
  const norm = Math.sqrt(dot(x.shape, x.shape));
  if (norm <= 0) return null;
  const motion = x.motion.map((v) => v / norm);
  return { shape: x.shape, norm, motion, power: dot(motion, motion) };
}

function dot(p, q) {
  let sum = 0;
  for (let i = 0; i < p.length; i++) sum += p[i] * q[i];
  return sum;
}

export function compareSignatures(x, y) {
  if (!x || !y) return 0;
  const shape = dot(x.shape, y.shape) / (x.norm * y.norm);
  // Motion is relative to each picture's strength, compared by size as well as by place.
  const both = x.power + y.power;
  const motion = both > 1e-9 ? (2 * dot(x.motion, y.motion)) / both : 1;
  return shape * (0.5 + 0.5 * motion);
}

const mean = (list) => (list.length > 0 ? list.reduce((a, b) => a + b, 0) / list.length : 0);

/**
 * Why a measured play is not clearly visible, or '' when it is: too little of the picture changed at its peak, or
 * changed in too few of its frames. One rule for visible-everywhere and for the looks and variants of
 * tools/lib/mixes.mjs, so "visible" means the same in each.
 */
export function unseenWhy(r) {
  if (r.peakCoverage < LIMITS.peakCoverage) return `at most ${(r.peakCoverage * 100).toFixed(1)}% of the picture is visibly changed (needs ${LIMITS.peakCoverage * 100}%)`;
  const share = r.coverage.filter((c) => c >= LIMITS.seenCoverage).length / r.coverage.length;
  if (share < LIMITS.seenShare) return `visible in only ${(share * 100).toFixed(0)}% of its frames`;
  return '';
}

/** Turn the measurements of one effect into checks. `m` maps a variant key to its Measured. */
export function lookChecks(def, m, others = {}) {
  const checks = [];
  const add = (id, ok, detail, level = 'fail') => checks.push({ id, ok, level: ok ? 'pass' : level, detail });
  const numbers = {};

  const unseen = [];
  for (const v of LOOK_VARIANTS) {
    const r = m[v.key];
    if (!r) continue;
    numbers[`coverage.${v.key}`] = Number(r.peakCoverage.toFixed(4));
    const why = unseenWhy(r);
    if (why !== '') unseen.push(`${v.theme} on ${v.bg}: ${why}`);
  }
  add('visible-everywhere', unseen.length === 0, unseen.length === 0 ? `seen on dark, mid and light backgrounds: ${LOOK_VARIANTS.map((v) => `${v.key} ${((m[v.key]?.peakCoverage ?? 0) * 100).toFixed(0)}%`).join(', ')}` : unseen.join('; '));

  if (m.thumb) {
    numbers['coverage.thumb'] = Number(m.thumb.peakCoverage.toFixed(4));
    add('reads-small', m.thumb.peakCoverage >= LIMITS.peakCoverage, `at 96 px, ${(m.thumb.peakCoverage * 100).toFixed(1)}% of the picture is visibly changed at its peak (needs ${LIMITS.peakCoverage * 100}%)`);
  }

  const main = m['neon-dark'];
  if (main) {
    const white = mean(main.white);
    numbers.white = Number(white.toFixed(4));
    numbers.whitePeak = Math.max(...main.white);
    add('not-blown-out', white <= LIMITS.white, `${(white * 100).toFixed(1)}% of the picture is pure white on average over its life (limit ${LIMITS.white * 100}%); ${(numbers.whitePeak * 100).toFixed(0)}% at its brightest frame`);
    numbers.signature = encodeSignature(main.signature, main.motion);
  }
  // Flashes, on every screen variant measured: WCAG 2.3.1 ('flash-safe') and this project's stricter rule from
  // docs/AUTHORING.md, "No saturated red full-screen flashes" ('no-red-flash'). The counts come from measure().flash.
  const screens = FLASH_VARIANTS.filter((v) => m[v.key]);
  if (screens.length > 0) {
    const parts = [];
    const reds = [];
    let safe = true;
    let noRed = true;
    let worst = 0;
    let worstTotal = 0;
    for (const v of screens) {
      const f = m[v.key].flash;
      if (!f) {
        safe = false;
        noRed = false;
        parts.push(`${v.label}: not measured for flashes`);
        reds.push(`${v.label}: not measured`);
        continue;
      }
      if (!f.general.pass || !f.red.pass) safe = false;
      if (f.red.onset > FLASH.redScreen) noRed = false;
      worst = Math.max(worst, f.general.transitions, f.red.transitions);
      worstTotal = Math.max(worstTotal, f.general.total, f.red.total);
      parts.push(`${v.label}: ${flashWords(f.general)}, red: ${flashWords(f.red)}`);
      reds.push(`${v.label} ${Math.round(f.red.onset * 100)}%`);
    }
    numbers.flashesPerSecond = worst / 2;
    numbers.flashes = Math.floor(worstTotal / 2);
    add('flash-safe', safe, `on a game screen 24 units wide, ${parts.join('; ')} (WCAG 2.3.1: at most ${FLASH.transitions} transitions, ${LIMITS.flashes} flashes, in any one second in any spot, counting changes over more than a quarter of a 10 degree field)`);
    add('no-red-flash', noRed, `largest share of the screen turning saturated red at once: ${reds.join(', ')} (docs/AUTHORING.md: no saturated red full-screen flash; limit ${FLASH.redScreen * 100}%)`);
  }
  if (m['screen-reduced']) {
    const f = m['screen-reduced'].flash;
    const n = f ? Math.max(f.general.total, f.red.total) : null;
    numbers.reducedFlashes = n === null ? null : Math.floor(n / 2);
    add('reduced-no-flash', n !== null && n < 2, n === null ? 'the reduced-motion version was not measured for flashes'
      : n < 2 ? 'the reduced-motion version never flashes: no spot changes there and back over more than a quarter of a 10 degree field'
        : `the reduced-motion version still flashes: ${n} transitions (${Math.floor(n / 2)} flash(es)) in one spot; neon on dark: ${flashWords(f.general)}, red: ${flashWords(f.red)}`);
  }
  if (m.reduced) add('reduced-visible', m.reduced.peakCoverage >= LIMITS.peakCoverage, `the reduced-motion version changes ${(m.reduced.peakCoverage * 100).toFixed(1)}% of the picture at its peak`);

  if (numbers.signature) {
    let closest = { id: '', value: 0 };
    for (const [id, signature] of Object.entries(others)) {
      if (id === def.id) continue;
      const value = similarity(numbers.signature, signature);
      if (value > closest.value) closest = { id, value };
    }
    numbers.closest = closest.id ? { id: closest.id, similarity: Number(closest.value.toFixed(3)) } : null;
    add('not-a-copy', closest.value < LIMITS.duplicate, closest.id ? `closest existing effect is ${closest.id} at ${(closest.value * 100).toFixed(1)}% alike (a copy is ${LIMITS.duplicate * 100}% or more)` : 'nothing to compare against yet');
    if (closest.value >= LIMITS.similar && closest.value < LIMITS.duplicate) add('distinct', false, `${(closest.value * 100).toFixed(1)}% like ${closest.id}: check it is a different idea, not a variation`, 'warn');
  }
  return { checks, numbers };
}
