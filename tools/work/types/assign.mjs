// Give each catalogue family a visual kind: 200 families a job, a cheap model. Output lands in
// catalog/kinds/<domain>.json ({v:1, families: {<family id>: [kind] | [kind, kind2] | ['other']}}), which
// tools/presets.mjs compile reads to shortlist each idea's effects by kind (and to make pairs from two kinds).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadKinds } from '../../lib/links-bridge.mjs';
import { retireOpenJob } from '../../lib/judging.mjs';
import { sha256 } from '../../lib/links.mjs';
import { idsIn } from '../state.mjs';

export const PER = 200;
const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const familiesOf = (d) => (d?.families ?? []).map((f) => ({ ref: `${d.id}/${f.id}`, title: f.title, summary: f.summary ?? '', ideas: (f.ideas ?? []).slice(0, 6).map((i) => i.title) }));

/** The catalogue cut into fixed runs of whole domains of about 200 families: the same cut every time. */
export function chunks(root) {
  const dir = join(root, 'catalog', 'domains');
  const names = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')).sort() : [];
  const out = [];
  let cur = null;
  for (const n of names) {
    const d = readJson(join(dir, n));
    if (!d) continue;
    const fams = familiesOf(d);
    if (!cur || (cur.families.length && cur.families.length + fams.length > PER)) out.push((cur = { first: d.id, domains: [], families: [] }));
    cur.domains.push(d.id);
    cur.families.push(...fams);
  }
  return out;
}

/** "other" is always an answer: true one-offs no kind draws. It is not a kind file. */
export const OTHER = 'other';
const clip = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
/** One line per kind: "id: what it draws". */
export const kindLine = (k) => `${k.id}: ${clip(String(k.about || k.title).replace(/\s+/g, ' '), 150)}`;
/**
 * One line per family: "ref | title | idea; idea; ...". The family's summary is added only when its title is too
 * short to say what it is (one or two words).
 */
export function familyLine(f) {
  const short = f.title.trim().split(/\s+/).length <= 2 && f.summary;
  return `${f.ref} | ${f.title}${short ? ` (${clip(f.summary.replace(/\s+/g, ' '), 90)})` : ''} | ${f.ideas.join('; ')}`;
}
const refOf = (line) => String(line).split(' | ')[0];
const kindOf = (line) => String(line).split(':')[0];

const assignedIn = (root, domain) => readJson(join(root, 'catalog', 'kinds', `${domain}.json`))?.families ?? {};

/** A catalogue insertion can move many chunk boundaries. Reserve families by reference across old
 * batches, giving an active worker precedence over an untouched batch covering the same family. */
function reserveJobs(ctx, needed) {
  const s = ctx.paths;
  if (!s) return;
  const batches = [];
  for (const id of idsIn(s.dir('jobs', 'assign')).sort()) {
    const done = readJson(s.done('assign', id));
    if (done?.collected) continue;
    const held = !!done || [s.claim, s.out, s.failed].some((p) => existsSync(p('assign', id)));
    const job = readJson(s.job('assign', id));
    const lines = job.in.families.map((f) => typeof f === 'string' ? f : familyLine(f));
    batches.push({ id, held, lines });
  }
  for (const { id, held, lines } of batches.sort((a, b) => Number(b.held) - Number(a.held))) {
    if (!held && lines.some((line) => needed.get(refOf(line)) !== line) && retireOpenJob(ctx, 'assign', id)) continue;
    for (const line of lines) needed.delete(refOf(line));
  }
}

export default {
  type: 'assign', tier: 'cheap', slot: false,

  plan(ctx) {
    const all = loadKinds(ctx.root);
    if (!all.length) return [];
    const kinds = [...all.filter((k) => k.id !== OTHER).map(kindLine), `${OTHER}: no kind draws it (a specific machine, creature or one-off action)`];
    const groups = chunks(ctx.root);
    const needed = new Map();
    for (const c of groups) {
      const done = new Map(c.domains.map((d) => [d, assignedIn(ctx.root, d)]));
      for (const f of c.families) {
        const [d, fam] = f.ref.split('/');
        if (!done.get(d)?.[fam]) needed.set(f.ref, familyLine(f));
      }
    }
    reserveJobs(ctx, needed);
    const known = ctx.known?.('assign') ?? new Set();
    const jobs = [];
    for (const c of groups) {
      const families = c.families.map((f) => needed.get(f.ref)).filter(Boolean);
      if (!families.length) continue;
      const base = `assign-${c.first}`;
      const id = known.has(base) ? `${base}-${sha256(families.join('\n')).slice(0, 12)}` : base;
      if (!known.has(id)) jobs.push({ id, in: { kinds, families } });
    }
    return jobs;
  },

  brief: () => [
    'Give each of about 200 catalogue families one visual kind. Reading and judging only: run no code.',
    'The INPUT file (field "in") holds "kinds", one line each ("id: what it draws"), and "families", one line each',
    '("ref | family title | up to 6 idea titles"). Read all the kinds first.',
    '',
    'For each family, pick the kind that draws what most of its ideas show moving on screen: the light, particles,',
    'ribbons, rings, washes, not the props or the place (a game draws those itself).',
    '  - one kind: ["glow"]',
    '  - two kinds only when the ideas clearly need both together (a spray of sparks and a glow pool): ["spray", "glow"]',
    '  - ["other"] when no kind draws it (a specific machine, creature or one-off action).',
    'Use only kind ids from the input.',
    '',
    'Write the output file once, as JSON:',
    '  {"model": "<your model name, lower case>", "families": {"<ref>": ["<kind>"], "<ref>": ["<kind>", "<kind>"]}}',
    'One entry for every family ref in the input. Then run the DONE command; fix what it prints and run it again.',
  ].join('\n'),

  accept(job, out) {
    const errors = [];
    if (!out || typeof out !== 'object') return { ok: false, errors: ['the output must be a JSON object {model, families}'] };
    if (typeof out.model !== 'string' || !/^[a-z0-9][a-z0-9.-]{1,30}$/.test(out.model)) errors.push('"model" must name the model, in lower case');
    const ids = new Set([...job.in.kinds.map((k) => (typeof k === 'string' ? kindOf(k) : k.id)), OTHER]);
    const want = new Set(job.in.families.map((f) => (typeof f === 'string' ? refOf(f) : f.ref)));
    const got = out.families && typeof out.families === 'object' ? out.families : {};
    const use = new Map();
    for (const [ref, ks] of Object.entries(got)) {
      if (!want.has(ref)) { errors.push(`${ref} is not a family in this job`); continue; }
      if (!Array.isArray(ks) || ks.length < 1 || ks.length > 2) { errors.push(`${ref}: give one kind or two, as a list`); continue; }
      if (ks.some((k) => !ids.has(k))) errors.push(`${ref}: ${ks.filter((k) => !ids.has(k)).join(', ')} is not a kind id`);
      if (ks.length === 2 && (ks[0] === ks[1] || ks.includes(OTHER))) errors.push(`${ref}: two different kinds, and "other" only alone`);
      use.set(ks[0], (use.get(ks[0]) ?? 0) + 1);
    }
    const missing = [...want].filter((r) => !(r in got));
    if (missing.length) errors.push(`${missing.length} famil${missing.length === 1 ? 'y has' : 'ies have'} no answer, e.g. ${missing.slice(0, 3).join(', ')}`);
    // One kind for most families means the families were not read one by one.
    const [top, n] = [...use].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
    if (want.size >= 40 && n > 0.5 * want.size) errors.push(`"${top}" is given to ${n} of ${want.size} families: judge each family on its own`);
    const stats = { families: want.size, other: use.get(OTHER) ?? 0, pairs: Object.values(got).filter((k) => Array.isArray(k) && k.length === 2).length };
    return { ok: errors.length === 0, errors: errors.slice(0, 20), stats };
  },

  collect(job, out, ctx) {
    const byDomain = new Map();
    for (const [ref, ks] of Object.entries(out.families)) {
      const [d, fam] = ref.split('/');
      (byDomain.get(d) ?? byDomain.set(d, {}).get(d))[fam] = ks;
    }
    // A family's text or assignment can change while the worker holds the job. Keep current work
    // and let plan give an edited, still-unassigned family a fresh card.
    const shown = new Set(job.in.families.map((f) => typeof f === 'string' ? f : familyLine(f)));
    return [...byDomain].sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([d, fams]) => {
      const merged = assignedIn(ctx.root, d);
      const rows = familiesOf(readJson(join(ctx.root, 'catalog', 'domains', `${d}.json`)));
      let changed = false;
      for (const f of rows) {
        const key = f.ref.split('/')[1];
        if (!fams[key] || merged[key] || !shown.has(familyLine(f))) continue;
        merged[key] = fams[key];
        changed = true;
      }
      if (!changed) return [];
      return [{ path: `catalog/kinds/${d}.json`, json: { v: 1, families: Object.fromEntries(Object.keys(merged).sort().map((k) => [k, merged[k]])) } }];
    });
  },
};
