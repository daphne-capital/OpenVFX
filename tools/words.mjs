#!/usr/bin/env node
// Search words for one variant of an effect, written into its tags record (registry/tags/<id>.json) by code, so no
// one edits a record by hand. Used by `variant` and `build` jobs for the requests a new variant answers.
//   node tools/words.mjs variant <id> <variant> --e "<phrase>" [--e ...] [--c ...] [--l ...] [--root <library root>]
// Each phrase is plain lower-case words (tools/lib/searchwords.mjs): e exact (says what the variant shows), c close,
// l loose. A variant takes 3 to 12 phrases in all, at least one e. The variant must be declared in the effect file.
// Phrases already stored for that variant are kept; the new ones are added at their level. Exit 0 written, 1 refused,
// 2 usage.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { ROOT, effectFile, isEffectId, readJsonOr, recordText, tagsFile } from './lib/evidence.mjs';
import { LEVELS, LIMITS, blockedTerms, enProblem, graded, phraseOf } from './lib/searchwords.mjs';
import { readVariants } from './migrate.mjs';

export const MAX = 12;

/**
 * The tags record with `phrases` ({ e, c, l }) added to variant `name` of effect `id`, or { errors }.
 * Pure apart from reading the effect file and the block list under `root`.
 */
export function addVariantWords(root, id, name, phrases) {
  const errors = [];
  if (!isEffectId(id)) return { errors: [`bad effect id ${id}`] };
  const file = join(root, effectFile(id));
  if (!existsSync(file)) return { errors: [`no effect file ${effectFile(id)}`] };
  const variants = readVariants(readFileSync(file, 'utf8'));
  if (!variants) return { errors: [`cannot read the variants of ${id}`] };
  if (!variants.names.includes(name)) return { errors: [`${name} is not a variant of ${id} (${variants.names.join(', ') || 'none'})`] };
  const blocked = blockedTerms(root);
  const rec = readJsonOr(join(root, tagsFile(id))) ?? { v: 1, id };
  const old = graded(rec.search?.variants?.[name]);
  const add = graded(phrases);
  const seen = new Map();
  for (const level of LEVELS) for (const p of old[level]) if (!seen.has(phraseOf(p))) seen.set(phraseOf(p), level);
  for (const level of LEVELS) for (const p of add[level]) {
    const why = enProblem(p, blocked);
    if (why) { errors.push(`"${p}" ${why}`); continue; }
    const key = phraseOf(p);
    if (seen.has(key) && seen.get(key) !== level) errors.push(`"${key}" is already stored at level ${seen.get(key)}`);
    seen.set(key, seen.get(key) ?? level);
  }
  const out = Object.fromEntries(LEVELS.map((level) => [level, [...seen].filter(([, l]) => l === level).map(([p]) => p)]));
  const total = LEVELS.reduce((n, level) => n + out[level].length, 0);
  // A words job writes 3 to 8; requests a variant answers may add up to MAX.
  const [min] = LIMITS.variant;
  const max = MAX;
  if (total < min || total > max) errors.push(`variant ${name} would have ${total} phrases, give ${min} to ${max} in all`);
  if (!out.e.length) errors.push(`variant ${name} needs at least one exact (e) phrase`);
  if (errors.length) return { errors };
  const levels = Object.fromEntries(LEVELS.filter((level) => out[level].length).map((level) => [level, out[level]]));
  return { record: { ...rec, search: { ...(rec.search ?? {}), variants: { ...(rec.search?.variants ?? {}), [name]: levels } } } };
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { e: { type: 'string', multiple: true }, c: { type: 'string', multiple: true }, l: { type: 'string', multiple: true }, root: { type: 'string' } },
  });
  const [command, id, name] = positionals;
  if (command !== 'variant' || !id || !name) {
    console.error('usage: node tools/words.mjs variant <id> <variant> --e "<phrase>" [--e ...] [--c ...] [--l ...]');
    return 2;
  }
  const root = values.root ? resolve(values.root) : ROOT;
  const { record, errors } = addVariantWords(root, id, name, { e: values.e ?? [], c: values.c ?? [], l: values.l ?? [] });
  if (errors) {
    for (const e of errors) console.log(`refused: ${e}`);
    return 1;
  }
  writeFileSync(join(root, tagsFile(id)), recordText(record));
  const v = record.search.variants[name];
  console.log(`${tagsFile(id)}: variant ${name} has ${LEVELS.map((level) => `${(v[level] ?? []).length} ${level}`).join(', ')}`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exit(await main());
