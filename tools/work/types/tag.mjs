// Work queue job type `tag`: a cheap model tags 25 effects (kind, objects, bare, category grades) from each effect's
// card and per-part draw evidence. Planned for effects whose tags record is missing, stale (the file changed) or
// flagged by code (at most two passes on one version of the file). Answers are checked by code, including planted
// control effects whose answer a strong judge gave; collect writes registry/tags/<id>.json with the rules applied.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, MATTER_LAYERS, categories, effectFile, effectIds, existingJobs, fileHash, isKind, kindIds, loadDef, makeRecord, partEvidence, readJsonOr,
  recordText, sha256, splitKind, tagsFile,
} from '../../lib/evidence.mjs';

export const SIZE = 25;
const CONTROLS_PER_JOB = 2;

/** Controls: { <id>: { kind, kind2, objects } } from <work>/swarm/controls/tag.json (tools/tags.mjs controls writes it). */
export function controls(work) {
  return work ? readJsonOr(join(work, 'swarm', 'controls', 'tag.json'))?.items ?? {} : {};
}

/** The kinds a job shows: id -> one line, from kinds/<kind>.json when present. */
function kindLines(root) {
  const at = existsSync(join(root, 'kinds')) ? root : ROOT;
  return Object.fromEntries([...kindIds(root)].sort().map((k) => [k, readJsonOr(join(at, 'kinds', `${k}.json`))?.about ?? '']));
}

/** One effect as the tagger sees it: its card and one evidence line per part. */
export async function card(id, root = ROOT) {
  const def = await loadDef(id, root);
  const ev = await partEvidence(id, { root, def });
  return {
    id, title: def.title, timing: def.timing, use: def.use,
    params: Object.keys(def.params ?? {}), variants: Object.keys(def.variants ?? {}), find: [...(def.find?.en ?? [])].slice(0, 8),
    parts: Object.fromEntries(Object.entries(ev.parts).map(([n, p]) => [n, p.line])),
    sameShape: ev.sameShape.filter((g) => !g.by.startsWith('basic#')).map((g) => `${g.by}: ${g.parts.join(', ')}`),
  };
}

const rootOf = (ctx) => ctx?.root ?? ROOT;
const seeded = (id, n) => sha256(`${id}:${n}`);

/** A collected job has spent its turn. A changed file, second pass or new report needs a
 * new job even if the batch has the very same ids. Keep pending and failed jobs reserved. */
function pending(ctx, job) {
  const dir = ctx?.paths?.dir?.('done', 'tag') ?? (ctx?.state && join(ctx.state, 'done', 'tag'));
  return !dir || !readJsonOr(join(dir, `${job.id}.json`))?.collected;
}

function basis(root, id, report) {
  const file = effectFile(id);
  if (!existsSync(join(root, file))) return null;
  const src = fileHash(root, file);
  const prev = readJsonOr(join(root, tagsFile(id)));
  const needed = !prev?.kind || prev.src?.[file] !== src || (prev.flags?.length && (prev.passes ?? 1) < 2) || (prev.at ?? '') < (report?.at ?? '');
  if (!needed) return null;
  // A concurrent picture judgement is independent and must survive a text pass.
  const { themes, themesBy, screen, ...text } = prev?.kind ? prev : {};
  return sha256(JSON.stringify([src, text, report?.at ?? '']));
}

function latestReports(ctx) {
  const reports = ctx?.work ? readJsonOr(join(ctx.work, 'swarm', 'retag.json')) ?? [] : [];
  const latest = new Map();
  for (const r of reports) if (!latest.has(r.e) || (latest.get(r.e).at ?? '') <= (r.at ?? '')) latest.set(r.e, r);
  return latest;
}

export default {
  type: 'tag',
  tier: 'cheap',
  slot: false,

  async plan(ctx) {
    const root = rootOf(ctx);
    const history = existingJobs(ctx, 'tag');
    const busy = new Set(history.filter((j) => pending(ctx, j)).flatMap((j) => j.in?.ids ?? []));
    const previous = new Set(history.map((j) => j.id));
    const need = [];
    const fingerprints = {};
    // Effects a picture judge reported with a wrong object list (<work>/swarm/retag.json), not re-tagged since.
    const reports = latestReports(ctx);
    const sources = new Set(effectIds(root));
    for (const id of sources) {
      if (busy.has(id)) continue;
      const key = basis(root, id, reports.get(id));
      if (key) { need.push(id); fingerprints[id] = key; }
    }
    const ctl = Object.keys(controls(ctx?.work)).filter((id) => sources.has(id) && !fingerprints[id]);
    const jobs = [];
    for (let i = 0; i < need.length; i += SIZE) {
      const ids = need.slice(i, i + SIZE);
      const key = sha256(ids.map((id) => `${id}:${fingerprints[id]}`).join(',')).slice(0, 10);
      const planted = [...ctl].filter((c) => !ids.includes(c)).sort((a, b) => seeded(a, key).localeCompare(seeded(b, key))).slice(0, CONTROLS_PER_JOB);
      const all = [...ids, ...planted].sort((a, b) => seeded(a, key).localeCompare(seeded(b, key)));
      const effects = [];
      // A judge's report on the object list goes on that effect's card, so the tagger reads why it is back.
      for (const id of all) effects.push({ ...(fingerprints[id] && reports.get(id)?.r ? { REPORT: String(reports.get(id).r) } : {}), ...(await card(id, root)) });
      // Opaque fingerprints keep the controls indistinguishable to the tagger. Only a real
      // target on its planned source and metadata can match at collection time.
      const stamp = Object.fromEntries(all.map((id) => [id, fingerprints[id] ?? seeded(id, key)]));
      let id = `tag-${key}`;
      for (let n = 2; previous.has(id); n++) id = `tag-${key}-${n}`;
      jobs.push({ id, stamp, in: { ids: all, kinds: kindLines(root), categories: categories(root), effects } });
    }
    return jobs;
  },

  brief(job) {
    return `# Tag ${job.in.ids.length} game effects: kind, objects, bare, categories

Reading and judging only. Run no code, open no pictures, write one JSON file.

Each effect in the input is drawn from named parts. Many draw the OBJECT the effect happens to (a kettle, a gate,
a rider, a mat) next to the effect's own MATTER (steam, sparks, glow, rings, shards, the moving pieces). The library
plays effects without their objects, so it needs to know which parts are objects.

Input: the file given below. \`kinds\` (id: what it draws), \`categories\`,
and \`effects\`: per effect its card (title, use, timing, params, variants, find) and \`parts\`: one evidence line per
part: layer kind and drawer | motion | roles | selector | "the author's comment". \`sameShape\` lists parts drawn by
one effect-specific shape. \`REPORT\`, when a card has one, is a picture judge's reason why that effect's object
list was wrong: read it, check it against the parts, and decide again.

Per effect decide:
1. kind: what is drawn and how it moves, ignoring the subject; one id from \`kinds\`, or \`other:<2-4 words>\`.
   kind2: a second kind when it is clearly two things at once, else null.
2. objects: part names copied exactly from \`parts\` that draw a prop, figure, vehicle, building or scenery.
   THE RULE: a part is an object only if it is a thing that would still be there without the effect.
   - The kind's own matter is never an object: the shards of debris, the rope of a cord, the wave of water, the
     printed tower of growth, the beam, the shield, a HUD's frame.
   - A part drawn by \`sprites\`, \`sim\` or \`trail\` is matter, never an object.
   - A part that \`moves\` is matter unless it is a figure, a vehicle or a prop (a floating mirror, a cloth, a nib).
   - A \`basic#glow\`, \`basic#disc\` or \`basic#ring\` part is not an object unless its comment names a thing (a lamp).
   - Parts in one \`sameShape\` group are usually tagged together; when you split them, say why in the note
     (the \`p.mode\` value tells them apart).
   - Look for props the name hides: rails, bars, housings, mats, bowls.
   Empty list when there is no object.
3. bare: with the objects off, is what is left still a useful effect of its kind? y, n, or c (cannot tell).
4. cats: \`y\`: the categories the effect fits (best first, 1 to 3); \`c\`: ones it could pass for. Use \`ambient\`
   only for a background atmosphere with no better home. Every name from \`categories\`.
5. note: at most 12 words: what is left with the objects off, or why nothing is.

Worked examples (a strong judge's answers):
- arcane.memory-shard-recall: mirrorCore = shape crackedMirrorPane, moves, "cracked hand-mirror floating";
  shards = sprites shard, moves. objects ["mirrorCore"]: a mirror is a thing even when it floats; the shards are
  sprites, the debris matter. bare y: halo, threads, shards and glints remain.
- water.water-sports: wave, rays, rider are one shape (sameShape water-barrel#barrel, told apart by mode).
  objects ["rider"]: the wave is the water itself, the rider a figure; note "split: rider is the surfer". bare y.
- ui.damage-number-float: ledgerRail, nudgeBar = shapes, "ruled brass ledger rails", "brass click stamp bar";
  figures = text. kind hud. objects ["ledgerRail", "nudgeBar"]: props even in a HUD; the numbers are the effect.

Output: one JSON object, written once:
{"model": "<your model name>", "effects": [
  {"id": "...", "kind": "vapour", "kind2": null, "objects": ["cup"], "bare": "y",
   "cats": {"y": ["smoke"], "c": ["ambient"]}, "note": "steam wisps remain"}, ...]}
One entry for every input effect, in input order; every object name copied from that effect's \`parts\`.
Then run the done command given below.
`;
  },

  async accept(job, out, ctx) {
    const root = rootOf(ctx);
    const errors = [];
    const kinds = kindIds(root);
    const cats = new Set(categories(root));
    const list = Array.isArray(out?.effects) ? out.effects : null;
    if (!list) return { ok: false, errors: ['output needs {"model": ..., "effects": [...]}'] };
    const want = job.in.ids;
    const byId = new Map();
    for (const a of list) {
      if (!a || typeof a.id !== 'string') { errors.push('an entry has no id'); continue; }
      if (!want.includes(a.id)) errors.push(`${a.id} is not in this job`);
      if (byId.has(a.id)) errors.push(`${a.id} given twice`);
      byId.set(a.id, a);
    }
    for (const id of want) if (!byId.has(id)) errors.push(`${id} missing`);
    for (const e of job.in.effects) {
      const a = byId.get(e.id);
      if (!a) continue;
      const { kind } = splitKind(a.kind);
      if (kind !== 'other' && !isKind(kind, kinds)) errors.push(`${e.id}: kind ${a.kind} is not a kind id or other:<words>`);
      if (a.kind2 !== null && a.kind2 !== undefined && !isKind(splitKind(a.kind2).kind, kinds)) errors.push(`${e.id}: kind2 ${a.kind2} is not a kind`);
      if (!Array.isArray(a.objects)) { errors.push(`${e.id}: objects is not a list`); continue; }
      for (const o of a.objects) {
        const line = e.parts[o];
        if (line === undefined) { errors.push(`${e.id}: ${o} is not one of its parts`); continue; }
        const layer = line.split(' ')[0].split('+');
        if (layer.every((k) => MATTER_LAYERS.has(k))) errors.push(`${e.id}: ${o} is drawn by ${layer.join('+')}, effect matter, never an object`);
      }
      if (!['y', 'c', 'n'].includes(a.bare)) errors.push(`${e.id}: bare must be y, c or n`);
      if (!a.cats || !Array.isArray(a.cats.y) || !a.cats.y.length || !Array.isArray(a.cats.c ?? [])) errors.push(`${e.id}: cats needs a y list with at least one category`);
      else for (const c of [...a.cats.y, ...(a.cats.c ?? [])]) if (!cats.has(c)) errors.push(`${e.id}: ${c} is not a category`);
    }
    // Planted controls: a strong judge's answer is known.
    const known = controls(ctx?.work);
    const planted = want.filter((id) => known[id]);
    const missed = [];
    for (const id of planted) {
      const a = byId.get(id);
      const k = known[id];
      const objOk = a && Array.isArray(a.objects) && [...new Set(a.objects)].sort().join(',') === [...k.objects].sort().join(',');
      const given = [splitKind(a?.kind).kind, a?.kind2 ? splitKind(a.kind2).kind : null];
      const kindOk = given.includes(k.kind) || (k.kind2 && given.includes(k.kind2));
      if (!objOk || !kindOk) missed.push(`${id}${objOk ? '' : ' (objects)'}${kindOk ? '' : ' (kind)'}`);
    }
    if (planted.length && missed.length > planted.length / 2) errors.push(`control effects answered wrongly: ${missed.join(', ')}; re-read THE RULE and the evidence lines`);
    return {
      ok: errors.length === 0, errors,
      stats: { effects: list.length, withObjects: list.filter((a) => a?.objects?.length).length, controls: planted.length, controlsMissed: missed.length },
    };
  },

  async collect(job, out, ctx) {
    const root = rootOf(ctx);
    const known = controls(ctx?.work);
    const model = String(out.model ?? 'cheap').toLowerCase().replace(/[^a-z0-9.-]+/g, '-').replace(/^-+|-+$/g, '') || 'cheap';
    const files = [];
    const reports = latestReports(ctx);
    for (const a of out.effects) {
      if (!job.in.ids.includes(a.id)) continue;
      const current = basis(root, a.id, reports.get(a.id));
      if (!current) continue;
      if (job.stamp) {
        if (job.stamp[a.id] !== current) continue;
      } else {
        // Old jobs predate the fingerprints. Never apply a card about an earlier version.
        if (known[a.id]) continue;
        const { REPORT, ...original } = job.in.effects.find((e) => e.id === a.id) ?? {};
        if (JSON.stringify(original) !== JSON.stringify(await card(a.id, root))) continue;
      }
      const prev = readJsonOr(join(root, tagsFile(a.id)));
      const { record } = await makeRecord({ ...a, themes: undefined }, { root, by: `text:${model}`, prev: prev?.kind ? prev : null });
      const file = effectFile(a.id);
      const screened = prev?.screen?.src === record.src[file];
      if (screened) record.screen = prev.screen;
      // Search words and learned queries come from other jobs (words, bench, variant): a tag pass keeps them.
      if (prev?.search) record.search = prev.search;
      if (prev?.learned) record.learned = prev.learned;
      if (prev?.src?.[file] === record.src[file] || screened) {
        if (prev.themes) record.themes = prev.themes;
        if (prev.themesBy) record.themesBy = prev.themesBy;
      }
      files.push({ path: tagsFile(a.id), json: record, text: recordText(record) });
    }
    return files;
  },
};
