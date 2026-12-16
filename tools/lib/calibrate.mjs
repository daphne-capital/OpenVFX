// Calibration: what a grade is worth. p(link) is the share of a judge's grade that the reference judge (an audit,
// a strong model that saw the picture) upheld, as (upheld + 1) / (n + 2). Unjudged compiled candidates take the
// measured acceptance of the rule that made them. registry/calibration.json is written by tools/coverage.mjs
// calibrate only; every round appends to its history.
import { judgeKind, linkKey, JUDGE_ORDER } from './links.mjs';

/** The reference judge's own grades, until they can be measured against people or a second reference. */
export const REFERENCE = { y: 0.9, c: 0.05, n: 0.01 };
/** A compiled rule nothing has measured yet: low on purpose, so an unmeasured rule never covers a keyword. */
export const UNMEASURED_RULE = 0.05;
/** A judge the table has never measured. */
export const UNMEASURED_JUDGE = { y: 0.1, c: 0.02, n: 0.01 };

export const rate = (upheld, n) => (upheld + 1) / (n + 2);
const r4 = (x) => Math.round(x * 1e4) / 1e4;

/** p of a judged link from the table. */
export function pOfGrade(j, g, table) {
  const row = table?.judges?.[j]?.[g];
  if (row && typeof row.p === 'number') return row.p;
  if (judgeKind(j) === 'audit') return REFERENCE[g] ?? 0;
  return UNMEASURED_JUDGE[g] ?? 0;
}
export const pOfLink = (link, table) => pOfGrade(link.j, link.g, table);
export const pOfRule = (rule, table) => table?.compiled?.[rule]?.p ?? UNMEASURED_RULE;

const trust = (j) => { const i = JUDGE_ORDER.indexOf(judgeKind(j)); return i === -1 ? JUDGE_ORDER.length : i; };
/** Of several judged links for one k, e, h, the one whose judge is trusted most (ties: the later judge name). */
export function bestJudged(links) {
  return [...links].sort((a, b) => trust(a.j) - trust(b.j) || (a.j < b.j ? -1 : a.j > b.j ? 1 : 0))[0];
}

/**
 * Build the table from judged links (all of them, any file) and compiled candidates ({k, e, o, rule, h}).
 * `prev` is the table as it was (its history is kept); `controls` is a summary of planted control results.
 * Returns the new table.
 */
export function calibrate(judged, compiled = [], { prev = null, at = new Date().toISOString(), controls = null } = {}) {
  const groups = new Map();
  for (const l of judged) { const key = linkKey(l); (groups.get(key) ?? groups.set(key, []).get(key)).push(l); }
  const judges = {};
  const cell = (j, g) => ((judges[j] ??= {})[g] ??= { upheld: 0, n: 0 });
  for (const list of groups.values()) {
    const refs = list.filter((l) => judgeKind(l.j) === 'audit');
    if (!refs.length) continue;
    const ref = bestJudged(refs);
    for (const l of list) {
      if (judgeKind(l.j) === 'audit') continue;
      const c = cell(l.j, l.g);
      c.n += 1;
      if (ref.g === 'y') c.upheld += 1;
    }
  }
  for (const [j, grades] of Object.entries(judges)) for (const [g, c] of Object.entries(grades)) c.p = r4(rate(c.upheld, c.n));
  // Reference judges are the yardstick: their grades keep the stated values until measured some other way.
  for (const l of judged) if (judgeKind(l.j) === 'audit' && !judges[l.j]) judges[l.j] = Object.fromEntries(Object.entries(REFERENCE).map(([g, p]) => [g, { p, n: 0, note: 'reference, not measured' }]));
  const table = { judges };

  // Compiled rules: each compiled candidate that was later judged counts once. An exact match (same k, e, h) counts
  // the grade's probability; failing that, a judged link for the same keyword and effect with other settings counts
  // as an approximate match, so a first table can be had from judgements made before the compiler existed.
  const exact = new Map();
  const loose = new Map();
  for (const list of groups.values()) {
    const best = bestJudged(list);
    exact.set(linkKey(best), best);
    const ke = `${best.k}|${[best.e].flat().join('+')}`;
    const was = loose.get(ke);
    const value = (l) => (judgeKind(l.j) === 'audit' ? (l.g === 'y' ? 1 : 0) : pOfGrade(l.j, l.g, table));
    if (!was || value(best) > value(was)) loose.set(ke, best);
  }
  const rules = {};
  for (const c of compiled) {
    const hit = exact.get(linkKey(c));
    const near = hit ? null : loose.get(`${c.k}|${[c.e].flat().join('+')}`);
    const l = hit ?? near;
    if (!l) continue;
    const r = (rules[c.rule] ??= { upheld: 0, n: 0, exact: 0 });
    r.n += 1;
    if (hit) r.exact += 1;
    r.upheld += judgeKind(l.j) === 'audit' ? (l.g === 'y' ? 1 : 0) : pOfGrade(l.j, l.g, table);
  }
  for (const r of Object.values(rules)) { r.upheld = r4(r.upheld); r.p = r4(rate(r.upheld, r.n)); }
  // A rule measured before and not seen this round keeps its old row.
  const compiledTable = { ...(prev?.compiled ?? {}), ...rules };

  const summary = {
    at,
    judges: Object.fromEntries(Object.entries(judges).map(([j, g]) => [j, Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.n ? `${v.upheld}/${v.n}` : v.p]))])),
    compiled: Object.fromEntries(Object.entries(compiledTable).map(([k, v]) => [k, `${v.upheld}/${v.n}`])),
    links: judged.length,
  };
  return {
    v: 1,
    at,
    about: 'p = (upheld + 1) / (n + 2): the share of a grade the reference judge (audit) accepted. Written by tools/coverage.mjs calibrate.',
    judges,
    compiled: compiledTable,
    ...(controls ? { controls } : prev?.controls ? { controls: prev.controls } : {}),
    history: [...(prev?.history ?? []), summary],
  };
}
