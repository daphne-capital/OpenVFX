#!/usr/bin/env node
// Coverage: how many keywords have a match a strict judge would accept, and what is missing.
//   node tools/coverage.mjs calibrate        registry/calibration.json from links graded by two judges (appends history)
//   node tools/coverage.mjs numbers [--json] the round's numbers, at most 25 lines (--json: everything)
//   node tools/coverage.mjs check            exit 1 when a required set is not fully tagged or covered; lists the gaps
//   node tools/coverage.mjs gaps [--check]   write ranked gaps and optionally report what still blocks release
// Reads judged links (catalog/presets, keywords/links), compiled candidates (registry/compiled, when compiled) and
// keywords/required.json. Option: --work <dir> (the work folder, see tools/lib/workroot.mjs).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { calibrate, bestJudged, pOfLink, pOfRule } from './lib/calibrate.mjs';
import { compiledDir, forgetHashes, isCurrent, linkKey, parseRef, readLinkFile, SETS, writeIfChanged } from './lib/links.mjs';
import { canServe, loadKinds, loadTags, readRegistry, servedIds } from './lib/links-bridge.mjs';

const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };
const listJson = (dir) => (existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => join(dir, n)) : []);

export const requiredOf = (root) => readJson(join(root, 'keywords', 'required.json')) ?? { threshold: 0.5, sets: {} };

/** Every judged link with `stale` set when its hash no longer matches the effect files. */
export function judgedLinks(root) {
  const out = [];
  for (const f of [...listJson(join(root, 'catalog', 'presets')), ...listJson(join(root, 'keywords', 'links'))]) {
    for (const l of readLinkFile(f)) out.push({ ...l, stale: !isCurrent(root, l) });
  }
  return out;
}

/** Compiled candidates, one file at a time: calls fn(links, file). Returns the number of files. */
export function eachCompiled(root, fn) {
  const files = [...listJson(compiledDir(root)).filter((f) => f !== join(compiledDir(root), 'gaps.json')), ...listJson(join(compiledDir(root), 'sets'))];
  for (const f of files) fn(readLinkFile(f), f);
  return files.length;
}

/**
 * Best p per keyword ref. A current judged link replaces the compiled candidate with the same k, e and h; a stale
 * judged link counts for nothing (its keyword falls back to the compiled prior). Returns Map k -> { p, e, by }.
 */
export function bestByKeyword(root, table, { judged = judgedLinks(root), compiled = true, served = servedIds(readRegistry(root)) } = {}) {
  const best = new Map();
  const offer = (k, p, e, by) => { const b = best.get(k); if (!b || p > b.p) best.set(k, { p, e, by }); };
  const groups = new Map();
  for (const l of judged) if (!l.stale) (groups.get(linkKey(l)) ?? groups.set(linkKey(l), []).get(linkKey(l))).push(l);
  const counted = new Map();
  for (const [key, list] of groups) {
    const b = bestJudged(list);
    if (b.g !== 'n' && canServe(served, b.e)) offer(b.k, pOfLink(b, table), b.e, b.j);
    counted.set(key, true);
  }
  // Every keyword of a judged link is a keyword, even when its links are all stale.
  for (const l of judged) if (!best.has(l.k)) best.set(l.k, { p: 0, e: null, by: 'stale' });
  let files = 0;
  if (compiled) files = eachCompiled(root, (links) => { for (const c of links) if (canServe(served, c.e) && !counted.has(linkKey(c))) offer(c.k, pOfRule(c.rule, table), c.e, c.rule); });
  return { best, compiledFiles: files };
}

/** Members of each closed set, the same lists the compiler uses. */
export async function setMembers(root, reg) {
  const { closedSets } = await import('./presets.mjs');
  const sets = await closedSets(root, reg, loadKinds(root).filter((k) => k.id !== 'other'));
  return Object.fromEntries(Object.entries(sets).map(([s, list]) => [s, list.map((x) => x.member)]));
}

/** Number of catalogue ideas, and their refs when asked. */
function catalogue(root, { refs = false } = {}) {
  let n = 0;
  const list = [];
  for (const f of listJson(join(root, 'catalog', 'domains'))) {
    const d = readJson(f);
    for (const fam of d?.families ?? []) for (const idea of fam.ideas ?? []) { n += 1; if (refs) list.push(`idea:${d.id}/${idea.id}`); }
  }
  return { n, list };
}

/** Everything numbers, check and gaps need. */
export async function measure(root = ROOT, { ideas = true } = {}) {
  forgetHashes();
  const reg = readRegistry(root);
  const served = servedIds(reg);
  const req = requiredOf(root);
  const threshold = req.threshold ?? 0.5;
  const table = readJson(join(root, 'registry', 'calibration.json')) ?? {};
  const judged = judgedLinks(root);
  const { best, compiledFiles } = bestByKeyword(root, table, { judged, served });
  const members = await setMembers(root, reg);
  const tagOf = loadTags(root, reg);

  // Links at or above the threshold per closed-set member (each distinct effect+settings counts once).
  const strong = new Map();
  const note = (k, key) => { (strong.get(k) ?? strong.set(k, new Set()).get(k)).add(key); };
  const groups = new Map();
  for (const l of judged) if (!l.stale) (groups.get(linkKey(l)) ?? groups.set(linkKey(l), []).get(linkKey(l))).push(l);
  const judgedKeys = new Set(groups.keys());
  for (const [key, list] of groups) {
    const b = bestJudged(list);
    if (b.g !== 'n' && canServe(served, b.e) && pOfLink(b, table) >= threshold) note(b.k, key);
  }
  // Candidates no judge has graded yet, per closed-set keyword: a gap with any left goes to judging, not to building.
  const unjudged = new Map();
  eachCompiled(root, (links) => {
    for (const c of links) {
      if (parseRef(c.k)?.domain || !canServe(served, c.e) || judgedKeys.has(linkKey(c))) continue;
      unjudged.set(c.k, (unjudged.get(c.k) ?? 0) + 1);
      if (pOfRule(c.rule, table) >= threshold) note(c.k, linkKey(c));
    }
  });

  const tagged = {};
  const sets = {};
  for (const set of SETS) {
    const conf = req.sets?.[set] ?? { required: false, min: 1 };
    const list = members[set] ?? [];
    const gaps = list.filter((m) => (strong.get(`${set}:${m}`)?.size ?? 0) < (conf.min ?? 1)).map((m) => ({ k: `${set}:${m}`, have: strong.get(`${set}:${m}`)?.size ?? 0, need: conf.min ?? 1, best: best.get(`${set}:${m}`)?.p ?? 0, unjudged: unjudged.get(`${set}:${m}`) ?? 0 }));
    sets[set] = { required: !!conf.required, min: conf.min ?? 1, members: list.length, covered: list.length - gaps.length, gaps };
  }
  // Tagged: every effect has grades against every category (tags cats) and every theme (tags themes).
  const untagged = { cat: [], theme: [] };
  for (const e of reg.effects) {
    const t = tagOf(e.id);
    if (!t?.cats || !Array.isArray(t.cats.y)) untagged.cat.push(e.id);
    if (!t?.themes || !reg.themes.every((th) => ['y', 'c', 'n'].includes(t.themes[th]))) untagged.theme.push(e.id);
  }
  for (const s of ['cat', 'theme']) tagged[s] = { effects: reg.effects.length, tagged: reg.effects.length - untagged[s].length, missing: untagged[s] };

  let idea = null;
  if (ideas) {
    const cat = catalogue(root);
    let above = 0;
    let sum = 0;
    let withCandidates = 0;
    for (const [k, b] of best) if (k.startsWith('idea:') && b.e) { withCandidates++; sum += b.p; if (b.p >= threshold) above += 1; }
    idea = { keywords: cat.n, above, share: cat.n ? above / cat.n : 0, expected: cat.n ? sum / cat.n : 0, withCandidates };
  }
  const compiledAt = (() => { try { return statSync(compiledDir(root)).mtime.toISOString(); } catch { return null; } })();
  return { threshold, idea, sets, tagged, judged: { links: judged.length, stale: judged.filter((l) => l.stale).length }, compiled: { files: compiledFiles, at: compiledAt }, calibration: { at: table.at ?? null, judges: table.judges ?? {}, compiled: table.compiled ?? {} }, best, tagOf, reg };
}

const pc = (x) => `${(100 * x).toFixed(1)}%`;
const days = (at) => (at ? ((Date.now() - Date.parse(at)) / 864e5).toFixed(1) : '?');

export function numbersText(m) {
  const lines = [];
  if (m.idea) lines.push(`Catalogue keywords: ${m.idea.keywords}; best p >= ${m.threshold}: ${m.idea.above} (${pc(m.idea.share)}); expected coverage (mean best p): ${m.idea.expected.toFixed(4)}; with any candidate: ${m.idea.withCandidates}`);
  lines.push(`Judged links: ${m.judged.links} (${m.judged.stale} stale); compiled files: ${m.compiled.files}${m.compiled.at ? ` (made ${days(m.compiled.at)} days ago)` : ' (run presets.mjs compile)'}`);
  lines.push('set      required  members  tagged   covered');
  for (const [s, v] of Object.entries(m.sets)) {
    const t = m.tagged[s] ? pc(m.tagged[s].tagged / Math.max(1, m.tagged[s].effects)) : '-';
    lines.push(`${s.padEnd(9)}${(v.required ? 'yes' : 'no').padEnd(10)}${String(v.members).padEnd(9)}${t.padEnd(9)}${v.members ? pc(v.covered / v.members) : '-'} (min ${v.min})`);
  }
  const j = Object.entries(m.calibration.judges).filter(([, g]) => g.y?.n).map(([name, g]) => `${name} y ${g.y.p} (${g.y.upheld}/${g.y.n}) c ${g.c?.p ?? '-'} (${g.c?.upheld ?? 0}/${g.c?.n ?? 0})`);
  lines.push(`Calibration: ${m.calibration.at ? `made ${m.calibration.at.slice(0, 10)}, ${days(m.calibration.at)} days old` : 'none (run coverage.mjs calibrate)'}; ${j.join('; ') || 'no judge measured'}`);
  const rules = Object.entries(m.calibration.compiled).map(([r, v]) => `${r} ${v.p} (n ${v.n})`);
  if (rules.length) lines.push(`Compiled rules: ${rules.join(', ')}`);
  return lines.slice(0, 25).join('\n');
}

/** What check prints: one line per required set that is not fully tagged or covered. Empty when all is well. */
export function checkLines(m) {
  const lines = [];
  for (const [s, t] of Object.entries(m.tagged)) if (m.sets[s]?.required && t.missing.length) lines.push(`untagged ${s}: ${t.missing.length} effect(s) without grades, e.g. ${t.missing.slice(0, 3).join(', ')}`);
  for (const [s, v] of Object.entries(m.sets)) if (v.required && v.gaps.length) lines.push(`uncovered ${s}: ${v.gaps.length} of ${v.members} below ${v.min} link(s) at p >= ${m.threshold}, e.g. ${v.gaps.slice(0, 4).map((g) => g.k).join(', ')}`);
  return lines;
}

/** The ranked gaps: required sets first, then head terms, then kinds by catalogue ideas they would unlock. */
export function gapsOf(m) {
  const out = [];
  const order = ['cat', 'theme', 'cell', 'kind', 'head', 'element', 'event', 'genre'];
  const req = order.filter((s) => m.sets[s]?.required && s !== 'head');
  for (const s of [...req, 'head', ...order.filter((x) => x !== 'head' && !m.sets[x]?.required)]) for (const g of m.sets[s]?.gaps ?? []) out.push({ ...g, set: s, required: m.sets[s].required });
  // Ideas below the threshold, by the kind of their best candidate's effect.
  const kinds = new Map();
  for (const [k, b] of m.best) {
    if (!k.startsWith('idea:') || b.p >= m.threshold || !b.e) continue;
    const kind = m.tagOf([b.e].flat()[0])?.kind ?? 'unknown';
    const row = kinds.get(kind) ?? kinds.set(kind, { kind, ideas: 0, sample: [] }).get(kind);
    row.ideas += 1;
    if (row.sample.length < 400) row.sample.push(k);
  }
  const byKind = [...kinds.values()].sort((a, b) => b.ideas - a.ideas || (a.kind < b.kind ? -1 : 1));
  return { v: 1, threshold: m.threshold, gaps: out, kinds: byKind };
}

/**
 * The gaps only a new effect can close, for the build job type (<work>/swarm/gaps.json): members of a required set
 * below their minimum whose compiled candidates have all been judged. Gaps that still have unjudged candidates are
 * left to judging first.
 */
export function buildGapsOf(g) {
  const order = ['cat', 'theme', 'cell', 'kind', 'head'];
  return { v: 1, gaps: g.gaps.filter((x) => x.required && x.unjudged === 0).map((x) => ({
    k: x.k, set: x.set, why: `${x.have} of ${x.need} links at p >= ${g.threshold}; best p ${x.best.toFixed(2)}; every candidate judged`,
    priority: Math.max(1, 9 - Math.max(0, order.indexOf(x.set))),
  })) };
}

if (import.meta.filename === process.argv[1]) {
  const argv = process.argv.slice(2);
  const flag = (n) => { const i = argv.indexOf(`--${n}`); return i === -1 ? undefined : argv[i + 1]; };
  const cmd = argv[0];
  const root = ROOT;
  if (cmd === 'calibrate') {
    const judged = judgedLinks(root).filter((l) => !l.stale);
    const compiled = [];
    eachCompiled(root, (links) => { for (const c of links) compiled.push(c); });
    const prev = readJson(join(root, 'registry', 'calibration.json'));
    let controls = null;
    try {
      const { workRoot } = await import('./lib/workroot.mjs');
      const w = workRoot({ work: flag('work') });
      if (w.state) {
        controls = {};
        for (const type of ['judge', 'look']) {
          for (const f of listJson(join(w.state, 'done', type))) {
            const s = readJson(f)?.stats?.controls;
            if (!s) continue;
            const row = (controls[type] ??= { mismatch: 0, mismatchY: 0, known: 0, knownAgree: 0 });
            for (const k of Object.keys(row)) row[k] += s[k] ?? 0;
          }
        }
      }
    } catch {}
    const table = calibrate(judged, compiled, { prev, controls });
    const text = `${JSON.stringify(table, null, 1)}\n`;
    writeIfChanged(join(root, 'registry', 'calibration.json'), text);
    for (const [j, g] of Object.entries(table.judges)) console.log(`${j}: ${Object.entries(g).map(([k, v]) => `${k} ${v.p}${v.n ? ` (${v.upheld}/${v.n})` : ''}`).join(', ')}`);
    for (const [r, v] of Object.entries(table.compiled)) console.log(`rule ${r}: p ${v.p} (${v.upheld} of ${v.n}, ${v.exact} exact)`);
    console.log(`from ${judged.length} current judged links and ${compiled.length} compiled candidates; history ${table.history.length} round(s)`);
  } else if (cmd === 'numbers') {
    const m = await measure(root);
    if (argv.includes('--json')) {
      const { best, tagOf, reg, ...rest } = m;
      console.log(JSON.stringify(rest, null, 1));
    } else console.log(numbersText(m));
  } else if (cmd === 'check') {
    const m = await measure(root, { ideas: false });
    const lines = checkLines(m);
    console.log(lines.length ? lines.join('\n') : 'every required set is tagged and covered');
    process.exit(lines.length ? 1 : 0);
  } else if (cmd === 'gaps') {
    const m = await measure(root);
    if (argv.includes('--check')) {
      const lines = checkLines(m);
      console.log(lines.length ? lines.join('\n') : 'every required set is tagged and covered');
    }
    const g = gapsOf(m);
    writeIfChanged(join(compiledDir(root), 'gaps.json'), `${JSON.stringify(g)}\n`);
    console.log(`registry/compiled/gaps.json: ${g.gaps.length} closed-set gap(s) (${g.gaps.filter((x) => x.required).length} required), ${g.kinds.length} kind(s) with ideas below the threshold`);
    // The build type plans new effects from the work folder's copy: only the gaps judging cannot close.
    const { workRoot } = await import('./lib/workroot.mjs');
    const w = workRoot({ work: flag('work') });
    if (w.work) {
      const b = buildGapsOf(g);
      writeIfChanged(join(w.work, 'swarm', 'gaps.json'), `${JSON.stringify(b, null, 1)}\n`);
      console.log(`${join(w.work, 'swarm', 'gaps.json')}: ${b.gaps.length} gap(s) for build (required, every candidate judged)`);
    }
  } else {
    console.error('usage: node tools/coverage.mjs calibrate | numbers [--json] | check | gaps [--check]   [--work dir]');
    process.exit(2);
  }
}
