// Plan first; the proposed definition is bundled in memory. Nothing in the checkout changes during comparison.
import { existsSync, readFileSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { effectProblems } from '../../core/define.ts';
import { definitionObject, readVariants, setFields } from '../migrate.mjs';
import { checkLock, loadWorld, LOCK, produced } from '../pages.mjs';
import { styledRun, timelineOf } from '../render.mjs';
import { span, stage, seek, measure, digest, STEP, sampleTimes, looks } from './behave.mjs';
import { variantChecks } from './variants.mjs';
import { describeEffect } from '../../core/describe.ts';
import { neon } from '../../themes/index.ts';
import { openPage } from './browser.mjs';
import { bundle } from './bundle.mjs';
import { evidence, linkFiles } from './dedupe.mjs';
import { proposal } from './dedupe-plan.mjs';
import { effectFiles, fileOfEffect, ROOT } from './effects.mjs';
import { isEffectId, loadDefFromSource, recordText, tagsFile } from './evidence.mjs';
import { readKinds } from './kinds.mjs';
import { canon, forgetHashes, hashOf, isCurrent, linkFileText, sha256 } from './links.mjs';
import { aliasTable } from './registry.mjs';
import { readRoles, rolesFile } from './role-record.mjs';
import { graded, LEVELS } from './searchwords.mjs';
import { diffStats, MATCH } from './sheet.mjs';

const read = (path) => existsSync(path) ? readFileSync(path, 'utf8') : null;
const requireThat = (ok, message) => { if (!ok) throw new Error(message); };

export function mergedSource(src, keeper, member, plan) {
  const former = [member.id, ...(member.aliases ?? [])];
  const aliases = [...(keeper.aliases ?? []), ...former];
  requireThat(new Set(aliases).size === aliases.length, 'Alias collision');
  const mapping = { ...keeper.aliasVariants, ...Object.fromEntries(former.map((id) => [id, plan.variant])) };
  const before = readVariants(src);
  requireThat(before, 'Keeper needs a literal variants object');
  const { src: text } = setFields(src, { aliases });
  const def = definitionObject(ts.createSourceFile('effect.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS));
  const field = (name) => def.properties.find((p) => p.name?.text === name);
  const variants = field('variants')?.initializer;
  requireThat(variants && ts.isObjectLiteralExpression(variants), 'Keeper needs a literal variants object');
  const edits = [];
  const existing = field('aliasVariants')?.initializer;
  if (existing) edits.push([existing.getStart(), existing.end, JSON.stringify(mapping)]);
  else edits.push([field('variants').getStart(), field('variants').getStart(), `aliasVariants: ${JSON.stringify(mapping)},\n  `]);
  const added = Object.entries(plan.additions).map(([name, v]) => `\n    ${name}: ${JSON.stringify(v)},`).join('');
  if (added) edits.push([variants.getStart() + 1, variants.getStart() + 1, added]);
  let out = text;
  for (const [start, end, replacement] of edits.sort(([a], [b]) => b - a)) out = out.slice(0, start) + replacement + out.slice(end);
  const after = readVariants(out);
  requireThat(before.names.every((n) => after?.bodies[n] === before.bodies[n]), 'Existing keeper variant changed');
  return out;
}

function combine(...groups) {
  const seen = new Set();
  return Object.fromEntries(LEVELS.map((level) => [level, groups.flatMap((g) => graded(g)[level])
    .filter((p) => !seen.has(p) && seen.add(p))]));
}

export function moveWords(keeper, member, def, plan) {
  const search = { ...keeper.search };
  for (const [lang, key] of [['en', 'variants'], ['zh', 'variantsZh']]) {
    const target = { ...search[key] };
    const own = { e: [...(def.find?.[lang] ?? []), ...(lang === 'en' ? [def.title, ...(member.learned ?? [])] : [])] };
    target[plan.variant] = combine(target[plan.variant], member.search?.[lang], own);
    for (const [name, words] of Object.entries(member.search?.[key] ?? {})) {
      requireThat(Object.hasOwn(plan.mapped, name), `Unknown member variant in tags: ${name}`);
      target[name] = combine(target[name], words);
    }
    search[key] = target;
  }
  return { ...keeper, search };
}

export function rewriteLink(link, keeper, member, plan) {
  const pair = Array.isArray(link.e), ids = [link.e].flat();
  const options = pair ? link.o ?? [{}, {}] : [link.o ?? {}];
  requireThat(ids.length === (pair ? 2 : 1) && Array.isArray(options) && options.length === ids.length, `Malformed link ${link.k}`);
  const o = options.map((style, i) => {
    if (ids[i] !== member) return style;
    requireThat(style && typeof style === 'object' && !Array.isArray(style), `Malformed settings on ${link.k}`);
    if (style.variant !== undefined) {
      const names = [style.variant].flat();
      requireThat(names.length && names.every((n) => Object.hasOwn(plan.mapped, n)), `Unknown variant on ${link.k}`);
      return style; // Member presets are transplanted under the same names, including its changed defaults.
    }
    return { ...style, variant: plan.variant };
  });
  const e = ids.map((id) => id === member ? keeper : id);
  return { ...link, e: pair ? e : e[0], o: pair ? o : o[0] };
}

export function compareFrames(left, right) {
  requireThat(left.length > 0 && left.length === right.length, 'Different frame counts');
  let mad = 0, over16 = 0, visible = false;
  for (let i = 0; i < left.length; i++) {
    const a = left[i], b = right[i];
    requireThat(a.length && a.length === b.length && a.length % 4 === 0, 'Different frame sizes');
    const d = diffStats(a, b, 4);
    visible ||= a.some((v) => v > 16) && b.some((v) => v > 16);
    mad = Math.max(mad, d.mad);
    over16 = Math.max(over16, d.over16);
    requireThat(mad <= MATCH.mad && over16 <= MATCH.over16, `Picture mismatch at frame ${i}: MAD ${mad}, over16 ${over16}`);
  }
  requireThat(visible, 'No visible frames to compare');
  return { mad, over16 };
}

async function pictures(root, sources, k, m, plan) {
  const script = await bundle('tools/stage/stage.ts', { only: [...sources.keys()], sources, root });
  const { page, problems, warnings, close } = await openPage({ script });
  const result = { frames: 0, mad: 0, over16: 0, tolerance: MATCH };
  try {
    for (const name of [null, ...Object.keys(plan.mapped)]) {
      const variant = name ?? plan.variant;
      const times = timelineOf(styledRun(m, span(m), m.variants?.[name]), 8);
      for (const [theme, seed] of [['neon', 1], ['toon', 7], ['pixel', 1]]) {
        const shots = await page.evaluate(([requests, times]) => requests.map((request) =>
          window.__stage.pixels(request, times, 128).frames.map((f) => f.rgba)), [[
          { effect: m.id, theme, seed, bg: 'clear', style: name ? { variant: name } : {} },
          { effect: k.id, theme, seed, bg: 'clear', style: { variant } },
        ], times]);
        const [a, b] = shots.map((frames) => frames.map((s) => Buffer.from(s, 'base64')));
        const d = compareFrames(a, b);
        result.frames += times.length;
        result.mad = Math.max(d.mad, result.mad);
        result.over16 = Math.max(d.over16, result.over16);
      }
    }
    requireThat(!problems.length && !warnings.length, [...problems, ...warnings].join('; '));
    return result;
  } finally { await close(); }
}

// Pre-stage the whole write set. Keep originals for rollback until every rename, including removals, succeeds.
export function install(root, changes) {
  const scratch = join(root, '.work', 'dedupe');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'install-'));
  const undo = [];
  let safe = true;
  try {
    for (const [i, { after }] of changes.entries()) if (after !== null) writeFileSync(join(dir, `new-${i}`), after, { flag: 'wx' });
    for (const [i, { path, before, after }] of changes.entries()) {
      requireThat(read(path) === before, `Concurrent change: ${path}`);
      const backup = join(dir, `old-${i}`);
      if (before !== null) {
        renameSync(path, backup);
        undo.push(() => renameSync(backup, path));
      }
      if (after !== null) {
        mkdirSync(dirname(path), { recursive: true });
        renameSync(join(dir, `new-${i}`), path);
        undo.push(() => rmSync(path));
      }
    }
  } catch (err) {
    try { for (const reverse of undo.reverse()) reverse(); }
    catch (rollback) { safe = false; throw new AggregateError([err, rollback], `Restore originals from ${dir}`); }
    throw err;
  } finally {
    if (safe) rmSync(dir, { recursive: true, force: true });
    forgetHashes();
  }
}

async function checkAddresses(root, k, m, lock) {
  const effects = [k];
  for (const file of effectFiles({ root })) {
    if (file === fileOfEffect(k.id) || file === fileOfEffect(m.id)) continue;
    effects.push((await import(pathToFileURL(join(root, file)).href)).default);
  }
  const { problems, table } = aliasTable(effects);
  requireThat(!problems.length && table[m.id] === k.id, `Alias conflict: ${problems.join('; ')}`);
  const world = await loadWorld(ROOT, { effects, aliases: table });
  requireThat(lock, `Missing page lock ${LOCK}`);
  const { missing } = checkLock(JSON.parse(lock), world);
  requireThat(!missing.length, `Lost published address: ${missing[0]?.path}`);
  return produced(world).redirects.get(`/effects/${m.id.replace('.', '/')}/`);
}

export async function merge(root, keeper, member, { yes = false } = {}) {
  requireThat(isEffectId(keeper) && isEffectId(member) && keeper !== member, 'Expected two distinct effect ids');
  const changes = [];
  const edit = (path, before, after) => { if (before !== after) changes.push({ path, before, after }); };
  const kinds = readKinds(root);
  const load = async (id) => {
    const file = fileOfEffect(id), path = join(root, file), src = read(path);
    requireThat(src, `Missing source ${file}`);
    const { def } = await loadDefFromSource(src, path, { root });
    requireThat(def.id === id, `Id mismatch in ${file}`);
    const tagPath = join(root, tagsFile(id)), text = read(tagPath);
    const tags = text ? JSON.parse(text) : { v: 1, id };
    requireThat(tags.id === id && tags.v === 1, `Bad tags for ${id}`);
    const roles = readRoles(root, file);
    requireThat(!roles.problems.length, `Invalid roles for ${id}`);
    return { ...evidence(def, tags, new Set(kinds.keys())), file, path, src, tags, tagPath, text, roles: roles.roles };
  };
  const a = await load(keeper), b = await load(member);
  const plan = proposal(a, b, root);
  requireThat(plan.expressible, plan.reason);
  requireThat(canon(a.roles) === canon(b.roles), 'Different role assignments');
  requireThat(![...kinds.values()].some((kind) => kind.lead === member), 'Choose another kind lead before merging');
  const bindings = join(root, 'events/bindings.ts');
  if (existsSync(bindings)) {
    const { BINDINGS } = await import(pathToFileURL(bindings).href);
    requireThat(!Object.values(BINDINGS).some((b) => b.effect === member), 'Member has a direct event binding');
  }
  requireThat(!existsSync(join(root, 'registry/fit', `${member}.json`)), 'Member has independent fit grades');
  const src = mergedSource(a.src, a.def, b.def, plan);
  const { def } = await loadDefFromSource(src, a.path, { root });
  const issues = effectProblems(def);
  requireThat(!issues.length, issues.join('; '));
  requireThat(canon(def.variants) === canon({ ...a.def.variants, ...plan.additions }), 'Variant edit did not round-trip');
  const h = { stage, seek, measure, span, digest, STEP, times: sampleTimes(def), looks: looks(def),
    cyclic: Number.isFinite(span(def).stopAt), warps: describeEffect(def, neon).warps };
  variantChecks(def, h, (id, ok, detail) => requireThat(ok, id + ': ' + detail), {});
  const lock = read(join(root, LOCK));
  const redirect = await checkAddresses(root, def, b.def, lock);
  requireThat(redirect?.endsWith(`?variant=${plan.variant}`), 'Missing variant redirect');
  const hash = sha256(src);
  edit(a.path, a.src, src);
  const tags = moveWords(a.tags, b.tags, b.def, plan);
  tags.src = { [a.file]: hash };
  edit(a.tagPath, a.text, recordText(tags));
  if (a.roles) {
    const path = join(root, rolesFile(keeper)), text = read(path);
    edit(path, text, recordText({ ...JSON.parse(text), src: { [a.file]: hash } }));
  }
  forgetHashes();
  const former = new Set([member, ...(b.def.aliases ?? [])]);
  const linkInputs = new Map();
  let rewritten = 0, stale = 0;
  for (const { path, links, text, data } of linkFiles(root)) {
    linkInputs.set(path, sha256(text));
    let changed = false;
    const rows = links.map((l) => {
      const ids = [l.e].flat();
      const moved = [...new Set(ids.filter((id) => former.has(id)))];
      if (!moved.length && !ids.includes(keeper)) return l;
      requireThat(ids.every(isEffectId), `Bad effect id in ${path}`);
      const next = moved.reduce((link, id) => rewriteLink(link, keeper, id, plan), { ...l });
      if (moved.length) rewritten++;
      if (isCurrent(root, l)) {
        next.h = hashOf([next.e].flat().map((id) => id === keeper ? hash : sha256(readFileSync(join(root, fileOfEffect(id))))), next.o);
      } else stale++;
      changed ||= canon(l) !== canon(next);
      return next;
    });
    if (changed) {
      const formatted = linkFileText(rows);
      const expected = Array.isArray(data) ? rows : { ...data, links: rows };
      edit(path, text, canon(JSON.parse(formatted)) === canon(expected) ? formatted : recordText(expected));
    }
  }
  edit(b.tagPath, b.text, null);
  for (const folder of ['roles', 'review', 'gate']) {
    const path = join(root, 'registry', folder, `${member}.json`);
    edit(path, read(path), null);
  }
  edit(b.path, b.src, null);
  const comparison = await pictures(root, new Map([[a.file, src], [b.file, b.src]]), def, b.def, plan);
  const review = JSON.parse(read(join(root, 'registry/review', `${keeper}.json`)) ?? '{}');
  if (yes) {
    // Rendering can take long enough for a new link to appear in a previously untouched file.
    requireThat(read(join(root, LOCK)) === lock, 'Concurrent page lock change');
    for (const { path, text } of linkFiles(root)) {
      requireThat(linkInputs.get(path) === sha256(text), `Concurrent link change: ${path}`);
      linkInputs.delete(path);
    }
    requireThat(!linkInputs.size, 'Link file removed during comparison');
    install(root, changes);
  }
  return { mode: yes ? 'applied' : 'dry run', keeper, member, variant: plan.variant, style: plan.style, redirect, comparison,
    rewritten, stale, files: changes.map((c) => c.path), next: [`node tools/check.mjs ${keeper}`,
      `node tools/review.mjs request ${keeper} --author ${review.author ?? '<author>'}`,
      'node tools/registry.mjs', 'node tools/keywords.mjs', 'node tools/pages.mjs check'] };
}
