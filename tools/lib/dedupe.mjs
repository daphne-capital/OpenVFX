// Offline evidence only. A high score nominates a pair for inspection; it never authorises removal.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeEffect } from '../../core/describe.ts';
import { neon } from '../../themes/index.ts';
import { effectFiles, ROOT } from './effects.mjs';
import { readKinds } from './kinds.mjs';
import { words } from './links.mjs';
import { prepareSignature, compareSignatures } from './look.mjs';
import { qualityOf, readSignatures, readTags } from './records.mjs';
import { keywordFields } from './registry.mjs';
import { searchOf } from './searchwords.mjs';
import { proposal } from './dedupe-plan.mjs';

export const weights = { look: 0.48, kind: 0.12, words: 0.14, title: 0.08, params: 0.10, layers: 0.08 };
export const recommended = 0.60;
const round = (n) => Math.round(n * 1e6) / 1e6;
const tokens = (list) => new Set(list.flatMap((p) => words(p)));

export function* linkFiles(root) {
  for (const folder of ['catalog/presets', 'keywords/links']) {
    if (!existsSync(join(root, folder))) continue;
    for (const file of readdirSync(join(root, folder)).filter((f) => f.endsWith('.json')).sort()) {
      const path = join(root, folder, file);
      const text = readFileSync(path, 'utf8');
      const data = JSON.parse(text);
      const links = Array.isArray(data) ? data : data.links;
      if (!Array.isArray(links)) throw new Error(`Not a link file: ${path}`);
      yield { path, text, data, links };
    }
  }
}

// Assign each occurrence a distinct key: set overlap then measures a multiset of layer types and shapes.
function layersOf(summary) {
  const counts = new Map();
  return new Set(summary.layers.map(({ kind, shape }) => {
    const k = `${kind}:${shape ?? ''}`;
    counts.set(k, (counts.get(k) ?? 0) + 1);
    return `${k}:${counts.get(k)}`;
  }));
}

export function evidence(def, tags, kinds, signature) {
  const summary = describeEffect(def, neon);
  const { kind, objects } = keywordFields(def, summary.parts, tags, kinds);
  return { id: def.id, def, kind, objects, parts: summary.parts, signature: prepareSignature(signature),
    title: tokens([def.title]), words: tokens([...def.find.en, ...(searchOf(tags) ?? []).map((p) => p.text)]),
    params: new Set(Object.keys(def.params)), layers: layersOf(summary) };
}

function dice(a, b) {
  if (a.size > b.size) return dice(b, a);
  if (!a.size) return 0;
  let n = 0;
  for (const v of a) if (b.has(v)) n++;
  return 2 * n / (a.size + b.size);
}

export function scorePair(a, b) {
  const look = Math.min(1, compareSignatures(a.signature, b.signature));
  const kind = Number(!!a.kind && a.kind === b.kind);
  const title = dice(a.title, b.title), params = dice(a.params, b.params), layers = dice(a.layers, b.layers);
  const overlap = dice(a.words, b.words);
  return { look, kind, title, params, layers, words: overlap,
    score: round(look * weights.look + kind * weights.kind + title * weights.title + params * weights.params
      + layers * weights.layers + overlap * weights.words) };
}

export const keeperOrder = (a, b) => b.q - a.q || Number(b.approved) - Number(a.approved) || b.links - a.links
  || a.created - b.created || a.id.localeCompare(b.id);

function ages() {
  const added = new Map();
  const log = execFileSync('git', ['log', '--format=@%ct', '--diff-filter=A', '--name-only', '--no-renames', '--', 'effects'],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  let time;
  for (const line of log.split(/\r?\n/)) {
    if (line.startsWith('@')) time = Number(line.slice(1));
    else if (line) added.set(line, time);
  }
  return added;
}

// Greedy complete-link: even the two least alike members clear the threshold. No transitive chains.
export function groups(rows, score, min) {
  const remaining = new Set(rows);
  const result = [];
  for (const keeper of remaining) {
    remaining.delete(keeper);
    const near = [...remaining].filter((b) => score(keeper, b) >= min).sort((a, b) => score(keeper, b) - score(keeper, a));
    const cluster = [keeper];
    let confidence = 1;
    for (const member of near) {
      if (!cluster.every((r) => score(r, member) >= min)) continue;
      for (const r of cluster) confidence = Math.min(confidence, score(r, member));
      remaining.delete(member);
      cluster.push(member);
    }
    if (cluster.length > 1) result.push({ cluster, confidence });
  }
  return result.sort((a, b) => b.confidence - a.confidence);
}

export async function report(kind, min = recommended) {
  const kinds = new Set(readKinds().keys());
  if (kind && !kinds.has(kind)) throw new Error(`Unknown kind ${kind}`);
  const added = ages(), counts = new Map(), signatures = readSignatures();
  for (const { links } of linkFiles(ROOT)) for (const l of links) for (const id of [l.e].flat()) counts.set(id, (counts.get(id) ?? 0) + 1);
  const rows = [];
  for (const file of effectFiles()) {
    const { default: def } = await import(pathToFileURL(join(ROOT, file)).href);
    const id = def.id, tags = readTags(id);
    if (kind && (def.kind ?? tags?.kind) !== kind) continue;
    const { q, why } = qualityOf(id);
    rows.push({ ...evidence(def, tags, kinds, signatures[id]), file, q, approved: why[0]?.startsWith('approved') ?? false,
      links: counts.get(id) ?? 0, created: added.get(file) ?? statSync(join(ROOT, file)).birthtimeMs / 1000 });
  }
  rows.sort(keeperOrder);
  const scores = rows.map((r, i) => { r.i = i; return new Uint32Array(i); });
  const bins = Array(20).fill(0);
  for (const a of rows) for (let i = 0; i < a.i; i++) {
    const { score } = scorePair(a, rows[i]);
    scores[a.i][i] = Math.round(score * 1e6);
    bins[Math.min(19, Math.floor(score * 20))]++;
  }
  const score = (a, b) => scores[Math.max(a.i, b.i)][Math.min(a.i, b.i)] / 1e6;
  const rank = ({ id, q, approved, links, created, kind }) => ({ id, q, approved, links, created, kind });
  const totals = [];
  let clusters;
  const plans = new Map();
  for (const threshold of [Math.max(0, min - 0.04), min, Math.min(1, min + 0.04)].map(round)) {
    let members = 0, expressible = 0;
    const list = groups(rows, score, threshold).map(({ cluster: [keeper, ...others], confidence }) => ({
      id: keeper.id, confidence, keeper: rank(keeper), members: others.map((member) => {
        const key = `${keeper.id}:${member.id}`;
        if (!plans.has(key)) plans.set(key, proposal(keeper, member, ROOT));
        const plan = plans.get(key);
        members++;
        if (plan.expressible) expressible++;
        return { ...rank(member), evidence: scorePair(keeper, member), ...plan };
      }),
    }));
    totals.push({ threshold, clusters: list.length, effects: list.length + members, members, expressible });
    if (threshold === round(min)) clusters = list;
  }
  return { kind: kind ?? null, min, effects: rows.length, signatures: rows.filter((r) => r.signature).length, weights,
    distribution: bins.map((pairs, i) => ({ from: i / 20, to: (i + 1) / 20, pairs })), totals, clusters };
}
