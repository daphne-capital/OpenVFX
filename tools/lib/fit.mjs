// Fit records are optional source data, not gate records. Measurement, the picture judge and verification share this codec.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PART_ROLES } from '../../core/context.ts';
import { ROOT, effectFile, fileHash, isEffectId, sha256 } from './evidence.mjs';
import { LIMITS } from './look.mjs';

const axes = { backdrop: ['dark', 'light'], view: ['side', 'top'], size: ['tiny', 'huge'], speed: ['slow', 'fast'], look: ['game', 'real'] };
const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const exact = (x, keys) => object(x) && Object.keys(x).length === keys.length && keys.every((k) => Object.hasOwn(x, k));
export const fitFile = (id) => `registry/fit/${id}.json`;
const rolesFile = (id) => `registry/roles/${id}.json`;
export const critic = (by) => typeof by === 'string' && /^critic:[\w.-]{1,64}$/.test(by);
export const fingerprint = (r) => sha256(JSON.stringify([r.src, r.metrics, r.fit])).slice(0, 20);
export const sheetOf = (root, r) => join(root, '.work', 'context-fit', `${r.id}.${fingerprint(r)}.look.jpg`);

// Round-robin by category, starting near the middle of each sorted list. The first 40 and first 100 are nested samples.
export function spread(ids) {
  const groups = Object.values(Object.groupBy(ids.toSorted(), (id) => id.split('.')[0]));
  const result = [];
  for (let i = 0; result.length < ids.length; i++) {
    for (const group of groups) {
      if (i >= group.length) continue;
      result.push(group[(Math.floor(group.length / 2) + i) % group.length]);
    }
  }
  return result;
}

export function inputs(root, id) {
  if (!isEffectId(id)) throw new Error('invalid effect id');
  const file = effectFile(id);
  const src = { [file]: fileHash(root, file) };
  const path = rolesFile(id);
  if (!existsSync(join(root, path))) return { src };
  const text = readFileSync(join(root, path), 'utf8');
  const r = JSON.parse(text);
  if (r?.v !== 1 || r.id !== id || !object(r.roles) || !Object.values(r.roles).every((role) => PART_ROLES.includes(role))) throw new Error(`invalid ${path}`);
  if (r.src?.[file] !== src[file]) throw new Error(`stale ${path}`);
  const off = Object.keys(r.roles).filter((k) => ['cue', 'ornament'].includes(r.roles[k]));
  return { src: { ...src, [path]: sha256(text) }, off };
}

// A marginal score is a suggestion to try options, not proof that some particular option fixes it.
const atLeast = (x, good, marginal) => x >= good ? 'y' : x >= marginal ? 'c' : 'n';
const atMost = (x, good, marginal) => x <= good ? 'y' : x <= marginal ? 'c' : 'n';
const worst = (...grades) => grades.includes('n') ? 'n' : grades.includes('c') ? 'c' : 'y';
function visible(m) {
  return worst(atLeast(m.peak, LIMITS.peakCoverage, 0.003), atLeast(m.active, LIMITS.seenShare, 0.08), atLeast(m.contrast, 52, 30));
}

export function grades(m) {
  const ratio = (x, key) => x[key] / Math.max(0.00001, m.dark[key]);
  const fit = { backdrop: { dark: visible(m.dark), light: visible(m.light) } };
  if (m.side) {
    // Compare like with like: a dim play that holds up is not a failure of the camera, scale or clock.
    const holds = (x) => worst(atLeast(ratio(x, 'peak'), 0.4, 0.1), atLeast(ratio(x, 'active'), 0.4, 0.1),
      atLeast(ratio(x, 'coverage'), 0.4, 0.1), atLeast(ratio(x, 'contrast'), 0.75, 0.5));
    const view = (x) => worst(holds(x), atMost(x.spill, 0.025, 0.18), atLeast(ratio(x, 'short'), 0.4, 0.12));
    const speed = (x) => worst(holds(x), atLeast(x.visibleFrames, 6, 3), atMost(x.change, 0.65, 0.9));
    fit.view = { side: view(m.side), top: view(m.top) };
    fit.size = {
      tiny: worst(holds(m.tiny), atLeast(Math.round(m.tiny.peak * 26 ** 2), 18, 4), atLeast(m.tiny.coverage * 26 ** 2, 16, 2)),
      huge: worst(holds(m.huge), atLeast(ratio(m.huge, 'coverage'), 0.65, 0.25), atMost(m.huge.spill, 0.01, 0.1), atMost(m.huge.steps, 0.25, 0.65)),
    };
    fit.speed = { slow: speed(m.slow), fast: speed(m.fast) };
  }
  if (m.real) fit.look = { game: visible(m.dark), real: worst(visible(m.real), atLeast(ratio(m.real, 'coverage'), 0.55, 0.15)) };
  return fit;
}

export function validFit(fit, look, screenOnly = false) {
  const keys = ['backdrop', ...(screenOnly ? [] : ['view', 'size', 'speed']), ...(look ? ['look'] : [])];
  return exact(fit, keys) && keys.every((k) => exact(fit[k], axes[k]) && axes[k].every((name) => ['y', 'c', 'n'].includes(fit[k][name])));
}

function validMetrics(metrics, look) {
  const spatial = metrics?.side ? ['side', 'top', 'tiny', 'huge', 'slow', 'fast'] : [];
  const keys = ['dark', 'light', ...spatial, ...(look ? ['real'] : [])];
  if (!exact(metrics, keys)) return false;
  return keys.every((key) => {
    const row = metrics[key];
    const bounds = { peak: 1, active: 1, coverage: 1, contrast: 255 };
    if (['dark', 'side', 'top'].includes(key)) bounds.short = 144;
    if (['side', 'top', 'huge'].includes(key)) bounds.spill = 1;
    if (key === 'huge') bounds.steps = 1;
    if (['slow', 'fast'].includes(key)) Object.assign(bounds, { visibleFrames: Number.MAX_SAFE_INTEGER, change: 1 });
    return exact(row, Object.keys(bounds)) && Object.entries(row).every(([k, x]) => Number.isFinite(x) && x >= 0 && x <= bounds[k]
      && (!['visibleFrames', 'short'].includes(k) || Number.isInteger(x))) && row.coverage <= row.peak;
  });
}

export function problem(r, id, root = ROOT) {
  if (!isEffectId(id) || !exact(r, ['v', 'id', 'src', 'fit', 'by', 'metrics']) || r.v !== 1 || r.id !== id) return 'bad version, fields or id';
  if (r.by !== 'measure' && !critic(r.by)) return 'invalid by';
  if (!object(r.src) || !Object.hasOwn(r.src, effectFile(id))) return 'missing effect source';
  const look = Object.hasOwn(r.src, rolesFile(id));
  if (!exact(r.src, [effectFile(id), ...(look ? [rolesFile(id)] : [])])) return 'unexpected source';
  for (const [path, hash] of Object.entries(r.src)) {
    if (!existsSync(join(root, path)) || hash !== fileHash(root, path)) return `stale: ${path}`;
  }
  if (!validFit(r.fit, look, !r.metrics?.side)) return 'invalid context grades';
  if (!validMetrics(r.metrics, look)) return 'invalid metrics';
  if (r.by === 'measure') {
    const expected = grades(r.metrics);
    for (const axis of Object.keys(expected)) for (const name of axes[axis]) {
      if (r.fit[axis][name] !== expected[axis][name]) return `grade disagrees with metrics: ${axis}.${name}`;
    }
  }
  return '';
}

export function checkFit(root = ROOT, ids = []) {
  const dir = join(root, 'registry', 'fit');
  const bad = [];
  let count = 0;
  if (existsSync(dir)) for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith('.json')) continue;
    const id = file.slice(0, -5);
    if (ids.length && !ids.includes(id)) continue;
    count++;
    try {
      const why = problem(JSON.parse(readFileSync(join(dir, file), 'utf8')), id, root);
      if (why) bad.push(`${file}: ${why}`);
    } catch (error) { bad.push(`${file}: ${error.message}`); }
  }
  return { count, bad };
}

// Never trust a submitted source, path or metric. A new measurement or a previous critic wins a race with collection.
export function adjudicate(current, key, answer, root) {
  if (!current || current.by !== 'measure' || problem(current, current.id, root) || key !== fingerprint(current)) return null;
  if (!exact(answer, ['by', 'fit']) || !critic(answer.by) || !validFit(answer.fit, !!current.fit.look, !current.fit.view)) throw new Error('invalid critic answer');
  return { ...current, by: answer.by, fit: answer.fit };
}
