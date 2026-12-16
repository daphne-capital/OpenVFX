// The three link-judging job types (judge, look, audit) share everything but their size, their tier and whether the
// judge sees pictures. tools/work/types/{judge,look,audit}.mjs each make one with makeJudgeType.
//
// Input (job.in): { links: [{ i, k, text, e, o, h }], effects: { <id>: card } }
// Output:         { model: "<model name>", links: [{ i, g: "y"|"c"|"n", r?: "<reason>", o?: {...}, a?: "y"|"c"|"n" }] }
//   o  corrected settings (variant, colours, objects on/off, parameters); the link is then graded as corrected
//   a  the grade the link had as given, before the correction (asked of audits, so calibration can use both)
// Planted controls (a keyword with a deliberately mismatched effect, or a link the audit accepted) sit among the
// links; which ones is kept under the work folder (<state>/controls/<type>/<job>.json), never in the job. A job that
// grades a mismatched control "y" is rejected; control results go into the job's stats for calibration.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { GRADES, compiledDir, compiledPathOf, fileOfRef, forgetHashes, isCurrent, judgeKind, linkFileText, linkKey, linkHash, linkProblems, listsOf, mergeLinks, readLinkFile, settingsProblems, sha256 } from './links.mjs';
import { canServe, loadTags, readRegistry, servedIds } from './links-bridge.mjs';
import { jobLock } from '../work/state.mjs';

const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };
const listJson = (dir) => (existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => join(dir, n)) : []);
const nwords = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;
/** New jobs one plan call adds per type, so a plan never floods the queue ahead of calibration. */
export const PLAN_MAX = 200;
const FIXES = new Set(['variant', 'colors', 'objects', 'params']);
/** Stable order from a string: places controls and draws samples, so plans repeat exactly. */
export const hashNum = (s) => parseInt(sha256(s).slice(0, 8), 16);

/** Every current grade. An older effect's settings can be judged again, without carrying its grade forward. */
export function currentJudged(root, retry) {
  forgetHashes();
  const out = [];
  for (const f of [...listJson(join(root, 'catalog', 'presets')), ...listJson(join(root, 'keywords', 'links'))]) {
    for (const l of readLinkFile(f)) {
      let h;
      try { h = linkHash(root, l.e, l.o); } catch { continue; }
      if (h === l.h) out.push(l);
      else retry?.push({ k: l.k, e: l.e, o: l.o, h });
    }
  }
  return out;
}

const controlsPath = (ctx, type, id) => (ctx.state ? join(ctx.state, 'controls', type, `${id}.json`) : null);
export const readControls = (ctx, type, id) => { const p = controlsPath(ctx, type, id); return p ? readJson(p) ?? {} : {}; };

/** A missing answer key must never turn a planted control into a published judgement. */
function checkedControls(ctx, type, job, count) {
  const ctl = readControls(ctx, type, job.id);
  const entries = Object.entries(ctl);
  if (entries.length !== (ctx.state ? count : 0) ||
    entries.some(([i, value]) => !['good', 'mismatch'].includes(value) || !job.in.links.some((l) => String(l.i) === i))) {
    throw new Error(`${type}/${job.id} has missing or invalid controls`);
  }
  return ctl;
}

/** Retire only an untouched batch. Hold the lock used by next/done and keep both originals for recovery. */
export function retireOpenJob(ctx, type, id) {
  const s = ctx.paths;
  const release = jobLock(s, type, id);
  if (!release) return false;
  try {
    if ([s.claim, s.done, s.failed, s.out].some((path) => existsSync(path(type, id)))) return false;
    const dir = join(ctx.state, 'superseded', type);
    mkdirSync(dir, { recursive: true });
    const archive = mkdtempSync(join(dir, `${id}-`));
    renameSync(s.job(type, id), join(archive, 'job.json'));
    const ctl = controlsPath(ctx, type, id);
    if (existsSync(ctl)) renameSync(ctl, join(archive, 'controls.json'));
    s.event({ ev: 'supersede', type, id });
    return true;
  } finally { release(); }
}

/** A real assignment reserves that exact keyword, effect and source/settings hash. Controls reserve nothing. */
function inFlight(ctx, type, controls, eligible, needs, byKey) {
  const keys = new Set();
  const dir = ctx.paths?.dir('jobs', type);
  for (const f of dir ? listJson(dir) : []) {
    const job = readJson(f);
    if (!job?.in?.links) throw new Error(`Invalid ${type} job at ${f}`);
    const closed = existsSync(ctx.paths.done(type, job.id)) || existsSync(ctx.paths.failed(type, job.id));
    let ctl;
    try { ctl = checkedControls(ctx, type, job, controls); } catch { ctl = null; }
    const links = job.in.links.filter((l) => !ctl?.[l.i]);
    if (!closed && (!ctl ||
      job.in.links.some((l) => !canServe(eligible, l.e) || !isCurrent(ctx.root, l)) ||
      links.some((l) => !needs(l, byKey.get(linkKey(l)) ?? [])))) {
      if (retireOpenJob(ctx, type, job.id)) continue;
      console.warn(`${type}/${job.id}: inputs changed, keeping existing work for the coordinator`);
    }
    for (const l of links) keys.add(linkKey(l));
  }
  return keys;
}

/**
 * Links that may need this judge, best first, each with the judged links that share its k, e and h.
 * 'compiled': compiled candidates of the gaps (registry/compiled/gaps.json), closed sets first, then catalogue ideas
 * of the kinds that unlock most. 'judged': every judged link, required-set keywords first.
 */
function pool(root, source, reg) {
  const gaps = readJson(join(compiledDir(root), 'gaps.json'));
  const retry = [];
  const judged = currentJudged(root, source === 'compiled' ? retry : undefined);
  const byKey = new Map();
  for (const l of judged) (byKey.get(linkKey(l)) ?? byKey.set(linkKey(l), []).get(linkKey(l))).push(l);
  const out = [];
  if (source === 'compiled') {
    // Read each domain once. Keep only the sampled keys from it, never all compiled catalogue rows.
    const sets = (gaps?.gaps ?? []).map((g) => g.k);
    const ideas = (gaps?.kinds ?? []).flatMap((x) => x.sample);
    const wanted = new Set([...sets, ...ideas]);
    const cache = new Map();
    const compiledFor = (k) => {
      const f = compiledPathOf(root, k);
      if (!cache.has(f)) {
        const m = new Map();
        for (const c of readLinkFile(f)) if (wanted.has(c.k)) (m.get(c.k) ?? m.set(c.k, []).get(c.k)).push(c);
        cache.set(f, m);
      }
      return cache.get(f).get(k) ?? [];
    };
    const add = (c) => out.push({ link: { k: c.k, e: c.e, o: c.o, h: c.h }, judged: byKey.get(linkKey(c)) ?? [] });
    for (const k of sets) for (const c of compiledFor(k)) add(c);
    // A stale judgement can concern a long-tail keyword outside this round's sample. Only re-offer
    // settings that are still valid for the current effect, and only after the closed sets.
    const lists = listsOf(reg, root);
    for (const c of retry) if (!linkProblems(c, reg.byId, lists, { judged: false }).length) add(c);
    for (const k of ideas) for (const c of compiledFor(k)) add(c);
  } else {
    const required = new Set((gaps?.gaps ?? []).filter((g) => g.required).map((g) => g.k));
    const groups = [...byKey.values()].map((list) => ({ link: { k: list[0].k, e: list[0].e, o: list[0].o, h: list[0].h }, judged: list }));
    groups.sort((a, b) => (required.has(b.link.k) - required.has(a.link.k)) || hashNum(linkKey(a.link)) - hashNum(linkKey(b.link)));
    out.push(...groups);
  }
  return { out, judged, byKey };
}

/** A deliberately mismatched effect for a keyword: from another category than the link's own effect. */
export function mismatchFor(link, effects, salt) {
  const cats = new Set([link.e].flat().map((id) => id.split('.')[0]));
  const start = hashNum(`${link.k}|${salt}`) % effects.length;
  for (let n = 0; n < effects.length; n += 1) {
    const e = effects[(start + n * 7919) % effects.length];
    if (!cats.has(e.split('.')[0])) return e;
  }
  return effects[start];
}

/**
 * A job type that grades links: { type, tier, per, controls, judge: 'text'|'look'|'audit', source, needs, briefText }.
 *   per       links per job, controls included
 *   controls  planted controls per job (only when a work folder holds the answers)
 *   source    'compiled' (grade compiled candidates) or 'judged' (grade links another judge graded)
 *   needs(link, judgedList) -> whether this link still needs this judge
 */
export function makeJudgeType({ type, tier, per, controls = 0, judge, source, needs, briefText }) {
  return {
    type, tier, slot: false,

    async plan(ctx) {
      const root = ctx.root;
      const reg = readRegistry(root);
      reg.byId = new Map(reg.effects.map((e) => [e.id, e]));
      const tagOf = loadTags(root, reg);
      const { cardsOf } = await import('../links.mjs');
      const eligible = servedIds(reg);
      const { out, judged, byKey } = pool(root, source, reg);
      const busy = inFlight(ctx, type, controls, eligible, needs, byKey);
      const known = ctx.known?.(type) ?? new Set();
      const todo = [];
      const seen = new Set();
      for (const x of out) {
        const key = linkKey(x.link);
        if (!canServe(eligible, x.link.e) || seen.has(key) || busy.has(key) || !needs(x.link, x.judged) || !isCurrent(root, x.link)) continue;
        seen.add(key);
        todo.push(x.link);
      }
      const served = reg.effects.filter((e) => eligible.has(e.id)).map((e) => e.id).sort();
      const knownGood = judged.filter((l) => canServe(eligible, l.e) && judgeKind(l.j) === 'audit' && l.g === 'y').sort((a, b) => hashNum(linkKey(a)) - hashNum(linkKey(b)));
      const real = per - (ctx.state ? controls : 0);
      const jobs = [];
      const cache = new Map();
      for (let at = 0; at < todo.length && jobs.length < PLAN_MAX; at += real) {
        const chunk = todo.slice(at, at + real);
        const id = `${type}-${sha256(chunk.map(linkKey).join('\n')).slice(0, 12)}`;
        if (known.has(id)) continue;
        // Controls: one link the audit accepted when there is one, the rest mismatched effects for this job's keywords.
        const planted = [];
        for (let c = 0; c < controls && ctx.state; c += 1) {
          const good = c === 0 && knownGood.length ? knownGood[hashNum(id) % knownGood.length] : null;
          if (good) planted.push({ link: { k: good.k, e: good.e, o: good.o, h: good.h }, expect: 'good' });
          else {
            const base = chunk[hashNum(`${id}|${c}`) % chunk.length];
            const e = mismatchFor(base, served, `${id}|${c}`);
            planted.push({ link: { k: base.k, e, o: {}, h: linkHash(root, e, {}) }, expect: 'mismatch' });
          }
        }
        const all = [...chunk.map((l) => ({ link: l })), ...planted];
        const order = (x) => hashNum(`${id}|${linkKey(x.link)}|${x.expect ?? ''}`);
        all.sort((a, b) => order(a) - order(b));
        const links = all.map((x, n) => ({ ...x.link, i: n + 1 }));
        const cards = await cardsOf(links, { root, reg, tagOf, cache });
        const input = { links: cards.links.map((c, n) => ({ i: c.i, k: c.k, text: c.text, e: c.e, o: c.o, h: links[n].h, ...(judge === 'text' ? {} : { shown: c.shown }) })), effects: cards.effects };
        const ctl = Object.fromEntries(all.map((x, n) => [n + 1, x.expect]).filter(([, v]) => v));
        const p = controlsPath(ctx, type, id);
        if (p && Object.keys(ctl).length) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, `${JSON.stringify(ctl)}\n`); }
        // Preserve gap order within each tier. Otherwise next breaks the first twenty ties by job hash.
        jobs.push({ id, in: input, priority: Math.max(0, 9 - at / real / 20) });
      }
      return jobs;
    },

    brief: (job) => briefText(job),

    ready(job, ctx) {
      try { checkedControls(ctx, type, job, controls); } catch { return false; }
      forgetHashes();
      const eligible = servedIds(ctx.registry?.() ?? readRegistry(ctx.root));
      return job.in.links.every((l) => canServe(eligible, l.e) && isCurrent(ctx.root, l));
    },

    accept(job, out, ctx) {
      const errors = [];
      const reg = readRegistry(ctx.root);
      const byId = new Map(reg.effects.map((e) => [e.id, e]));
      const lists = listsOf(reg, ctx.root);
      if (!out || typeof out !== 'object') return { ok: false, errors: ['the output must be a JSON object {model, links}'] };
      if (typeof out.model !== 'string' || !/^[a-z0-9][a-z0-9.-]{1,30}$/.test(out.model)) errors.push('"model" must name the model that judged, in lower case (for example "haiku")');
      const want = new Map((job.in?.links ?? []).map((l) => [l.i, l]));
      const got = new Map();
      for (const a of Array.isArray(out.links) ? out.links : []) {
        const l = want.get(a?.i);
        if (!l) { errors.push(`link i=${a?.i} is not in the job`); continue; }
        if (got.has(a.i)) { errors.push(`link i=${a.i} is answered twice`); continue; }
        got.set(a.i, a);
        if (!GRADES.includes(a.g)) errors.push(`link ${a.i}: g must be "y", "c" or "n"`);
        if (a.g === 'c' && (!a.r || nwords(a.r) > 12)) errors.push(`link ${a.i}: a "c" needs r, what is wrong, in at most 12 words`);
        if (a.r !== undefined && (typeof a.r !== 'string' || nwords(a.r) > 16)) errors.push(`link ${a.i}: r is a string of at most 16 words`);
        if (a.t !== undefined && (judge === 'text' || a.t !== 'objects')) errors.push(`link ${a.i}: "t" can only be "objects", from a judge who saw the picture`);
        if (a.t === 'objects' && !a.r) errors.push(`link ${a.i}: "t": "objects" needs r, what the object list gets wrong`);
        if (a.a !== undefined && (!GRADES.includes(a.a) || a.o === undefined)) errors.push(`link ${a.i}: "a" is "y", "c" or "n", and only goes with a corrected "o"`);
        if (a.o !== undefined) {
          const ids = [l.e].flat();
          const os = Array.isArray(l.e) ? a.o : [a.o];
          const orig = Array.isArray(l.e) ? l.o : [l.o];
          if (!Array.isArray(os) || os.length !== ids.length) { errors.push(`link ${a.i}: o for a pair is [o1, o2]`); continue; }
          ids.forEach((id, n) => {
            for (const p of settingsProblems(byId.get(id), os[n], lists)) errors.push(`link ${a.i}: ${p}`);
            for (const key of Object.keys(os[n] ?? {})) if (!FIXES.has(key) && JSON.stringify(os[n][key]) !== JSON.stringify(orig[n]?.[key])) errors.push(`link ${a.i}: only variant, colors, objects and params may be corrected, not ${key}`);
            for (const key of ['theme', 'element']) if (orig[n]?.[key] !== undefined && os[n]?.[key] !== orig[n][key]) errors.push(`link ${a.i}: keep the ${key} the settings name`);
          });
        }
      }
      for (const i of want.keys()) if (!got.has(i)) errors.push(`link ${i} has no answer`);
      let ctl;
      try { ctl = checkedControls(ctx, type, job, controls); }
      catch (err) { return { ok: false, errors: [err.message] }; }
      const stats = { links: want.size, y: 0, c: 0, n: 0, controls: { mismatch: 0, mismatchY: 0, known: 0, knownAgree: 0 } };
      for (const [i, a] of got) {
        if (GRADES.includes(a.g)) stats[a.g] += 1;
        if (ctl[i] === 'mismatch') { stats.controls.mismatch += 1; if (a.g === 'y') stats.controls.mismatchY += 1; }
        if (ctl[i] === 'good') { stats.controls.known += 1; if (a.g !== 'n') stats.controls.knownAgree += 1; }
      }
      if (stats.controls.mismatchY) errors.push(`${stats.controls.mismatchY} link(s) graded "y" show an effect that does not fit its keyword at all: judge each link on its own ${judge === 'text' ? 'card' : 'card and picture'}`);
      return { ok: errors.length === 0, errors: errors.slice(0, 20), stats };
    },

    collect(job, out, ctx) {
      const root = ctx.root;
      const ctl = checkedControls(ctx, type, job, controls);
      const j = `${judge}:${out.model}`;
      const links = [];
      // A worker can be holding an old card while a migration lands. Keep the other answers, but
      // never re-hash a correction or report an object list against a version the judge never saw.
      forgetHashes();
      const eligible = servedIds(ctx.registry?.() ?? readRegistry(root));
      const reports = [];
      let stale = 0;
      for (const a of out.links) {
        if (ctl[a.i]) continue;
        const l = job.in.links.find((x) => x.i === a.i);
        if (!l) continue;
        if (!canServe(eligible, l.e) || !isCurrent(root, l)) { stale++; continue; }
        if (a.t === 'objects') reports.push(a);
        const base = { k: l.k, e: l.e };
        if (a.o !== undefined) {
          const h = linkHash(root, l.e, a.o);
          links.push({ ...base, o: a.o, g: a.g, j, h, ...(a.r ? { r: a.r } : {}) });
          if (a.a && h !== l.h) links.push({ ...base, o: l.o, g: a.a, j, h: l.h });
        } else links.push({ ...base, o: l.o, g: a.g, j, h: l.h, ...(a.r ? { r: a.r } : {}) });
      }
      // Effects whose object list a judge saw to be wrong go to the tag job again (<work>/swarm/retag.json).
      if (stale) console.warn(`${type}/${job.id}: left out ${stale} answer(s) for changed or unavailable effects`);
      if (reports.length && ctx.work) {
        const file = join(ctx.work, 'swarm', 'retag.json');
        const list = readJson(file) ?? [];
        const seen = new Set(list.filter((x) => x.job === job.id).map((x) => x.e));
        const at = new Date().toISOString();
        for (const a of reports) {
          for (const e of [job.in.links.find((x) => x.i === a.i)?.e].flat().filter(Boolean)) {
            if (seen.has(e)) continue;
            seen.add(e);
            list.push({ e, r: a.r, job: job.id, at });
          }
        }
        mkdirSync(dirname(file), { recursive: true });
        const tmp = `${file}.${process.pid}.tmp`;
        writeFileSync(tmp, `${JSON.stringify(list, null, 1)}\n`);
        renameSync(tmp, file);
      }
      const byFile = new Map();
      for (const l of links) (byFile.get(fileOfRef(l.k)) ?? byFile.set(fileOfRef(l.k), []).get(fileOfRef(l.k))).push(l);
      return [...byFile].sort(([a], [b]) => (a < b ? -1 : 1)).map(([path, list]) => ({ path, text: linkFileText(mergeLinks(readLinkFile(join(root, path)), list)) }));
    },
  };
}

/** The grading rules every judging brief shares. */
export const RULES_TEXT = [
  'For each link: a keyword (a game effect someone asked for) and an effect played with settings. Grade it:',
  '  "y"  a strict art director would accept this effect, as played with these settings, for this keyword.',
  '  "c"  the same kind of thing, but something specific is wrong: say what in "r", at most 12 words.',
  '  "n"  not this kind of thing.',
  'Judge the visual effect, not the props: the game draws its own objects and scenery. A shared word is not a',
  'match. If you would have to say "sort of", it is "c" or "n".',
  'Before grading you may correct the settings (o): another variant, other colours ("colors": 1 to 3 hex), the',
  'effect\'s object parts off or on ("objects": false/true), parameter values inside their ranges. Then grade the',
  'link as corrected and give the corrected o in full. Keep any theme or element the settings name.',
];
/** For judges who see pictures: reporting an effect whose object parts are listed wrongly. */
export const OBJECTS_TEXT = [
  'If turning object parts off ("objects": false) removed part of the effect itself, or left a prop drawn, the',
  'effect\'s object list is wrong: add "t": "objects" and say what in r (it is sent back to be re-tagged).',
  'Each strip says its theme and backdrop ("shown"): judge colours as they read there.',
];
export const OUTPUT_TEXT = [
  'Write the output file once, as JSON:',
  '  {"model": "<your model name, lower case>", "links": [',
  '    {"i": 1, "g": "y"},',
  '    {"i": 2, "g": "c", "r": "bursts once where the keyword drifts"},',
  '    {"i": 3, "g": "y", "o": {"variant": "soft", "colors": ["#f2c230"], "objects": false}, "a": "c"}',
  '  ]}',
  'One entry per link i in the input, no more. "a" is the grade before your correction (only with "o").',
];
