#!/usr/bin/env node
// The idea catalogue check: every catalog/domains/<id>.json is well formed, and the catalogue as a whole is consistent.
//   node tools/catalog.mjs verify               every domain file follows the rules below (CI); exit 1 with the problems
//   node tools/catalog.mjs verify --all         print every problem, not only the first 200
//   node tools/catalog.mjs verify --dir <path>  check another folder of domain files, for example a draft
// The slug pattern, the controlled vocabulary (realm, scale, timing, method), the number of methods and controls and
// the shortest cue come from schema/domain.schema.json. Beyond the schema: a domain's id is its file name, family ids
// are unique in their domain, idea ids, idea titles (ignoring case) and cues are unique across the whole catalogue,
// and no title or summary is blank.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

export const DOMAINS = join(ROOT, 'catalog', 'domains');
export const SCHEMA = join(ROOT, 'schema', 'domain.schema.json');
const FILE = /^[a-z0-9-]+\.json$/;
const SHOWN = 200;

/** The fields of each level and their types. Every field is required; any other field is a problem. */
export const FIELDS = {
  domain: { id: 'string', title: 'string', summary: 'string', families: 'array' },
  family: { id: 'string', title: 'string', summary: 'string', ideas: 'array' },
  idea: { id: 'string', title: 'string', realm: 'string', scale: 'string', timing: 'string', methods: 'strings', controls: 'strings', cue: 'string' },
};

/** The limits the checks take from the schema. */
export function schemaRules(schema = JSON.parse(readFileSync(SCHEMA, 'utf8'))) {
  const defs = schema.$defs;
  const idea = defs.idea.properties;
  return {
    slug: new RegExp(defs.slug.pattern),
    realm: defs.realm.enum,
    scale: defs.scale.enum,
    timing: defs.timing.enum,
    method: defs.method.enum,
    methods: [idea.methods.minItems, idea.methods.maxItems],
    controls: [idea.controls.minItems, idea.controls.maxItems],
    cue: idea.cue.minLength,
  };
}

/**
 * Every .json file in `dir`, sorted by name, as { file, domain } or, when it is not valid UTF-8 JSON, { file, error }.
 * A byte order mark counts as invalid.
 */
export function readDomains(dir = DOMAINS) {
  const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  return readdirSync(dir).filter((name) => name.endsWith('.json')).sort().map((file) => {
    try {
      return { file, domain: JSON.parse(utf8.decode(readFileSync(join(dir, file)))) };
    } catch (error) {
      return { file, error: error instanceof Error ? error.message : String(error) };
    }
  });
}

/** Every idea of the readable domains, with the ids of its domain and family. */
export function ideas(entries) {
  return entries.flatMap(({ domain: d }) => (Array.isArray(d?.families) ? d.families : [])
    .flatMap((f) => (Array.isArray(f?.ideas) ? f.ideas.map((i) => ({ domain: d.id, family: f.id, ...i })) : [])));
}

export function counts(entries) {
  const readable = entries.filter((e) => Array.isArray(e.domain?.families));
  return { domains: entries.length, families: readable.reduce((n, e) => n + e.domain.families.length, 0), ideas: ideas(entries).length };
}

const typeName = { string: 'a string', array: 'an array', strings: 'an array of strings' };
const hasType = (value, type) => (type === 'string' ? typeof value === 'string'
  : Array.isArray(value) && (type === 'array' || value.every((v) => typeof v === 'string')));
const blank = (s) => s.trim() === '';
const listed = (list) => list.map((s) => `"${s}"`).join(', ');

/**
 * Problems with the fields of one object, through `say`. True when its fields have the right types, so the other
 * checks can read them. An unknown field is a problem but does not stop the other checks.
 */
function fieldsOk(value, kind, say) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    say('must be an object');
    return false;
  }
  const fields = FIELDS[kind];
  for (const key of Object.keys(value)) if (!Object.hasOwn(fields, key)) say(`unknown field "${key}"`);
  let ok = true;
  for (const [key, type] of Object.entries(fields)) {
    const problem = value[key] === undefined ? `missing field "${key}"` : hasType(value[key], type) ? '' : `"${key}" must be ${typeName[type]}`;
    if (problem) {
      say(problem);
      ok = false;
    }
  }
  return ok;
}

/**
 * Every problem in a catalogue, as "<file>: <where>: <what>" sentences. Empty when it is well formed. `entries` is
 * what readDomains returns; the uniqueness rules span all of them.
 */
export function catalogProblems(entries, rules = schemaRules()) {
  if (entries.length === 0) return ['There are no domain files.'];
  const problems = [];
  const domainIds = new Set();
  const ideaIds = new Map();
  const titles = new Map();
  const cues = new Map();
  const [fewestMethods, mostMethods] = rules.methods;
  const [fewestControls, mostControls] = rules.controls;
  const distinct = (list) => new Set(list).size === list.length;
  const named = (at, value) => (typeof value?.id === 'string' ? `${at} (${value.id})` : at);

  for (const { file, domain: d, error } of entries) {
    const sayAt = (at) => (text) => problems.push(`${file}: ${at ? `${at}: ` : ''}${text}`);
    const say = sayAt('');
    if (!FILE.test(file)) say('the file name must use only a-z, 0-9 and -');
    if (error !== undefined) {
      say(`not valid JSON: ${error}`);
      continue;
    }
    if (!fieldsOk(d, 'domain', say)) continue;
    if (d.id !== file.slice(0, -'.json'.length)) say(`id "${d.id}" must be the file name without .json`);
    if (!rules.slug.test(d.id)) say(`id "${d.id}" must be a lowercase slug like "deep-sea"`);
    if (domainIds.has(d.id)) say(`id "${d.id}" is used by another domain`);
    domainIds.add(d.id);
    if (blank(d.title)) say('title is blank');
    if (blank(d.summary)) say('summary is blank');
    if (d.families.length === 0) say('has no families');

    const familyIds = new Set();
    d.families.forEach((f, fi) => {
      const sayFamily = sayAt(named(`families[${fi}]`, f));
      if (!fieldsOk(f, 'family', sayFamily)) return;
      if (!rules.slug.test(f.id)) sayFamily('id must be a lowercase slug');
      if (familyIds.has(f.id)) sayFamily('id is used by another family in this domain');
      familyIds.add(f.id);
      if (blank(f.title)) sayFamily('title is blank');
      if (blank(f.summary)) sayFamily('summary is blank');
      if (f.ideas.length === 0) sayFamily('has no ideas');

      f.ideas.forEach((i, ii) => {
        const sayIdea = sayAt(named(`families[${fi}].ideas[${ii}]`, i));
        if (!fieldsOk(i, 'idea', sayIdea)) return;
        const here = `${d.id}/${f.id}/${i.id}`;
        const unique = (seen, key, what) => {
          if (seen.has(key)) sayIdea(`${what} is also used by ${seen.get(key)}`);
          else seen.set(key, here);
        };
        if (!rules.slug.test(i.id)) sayIdea('id must be a lowercase slug');
        unique(ideaIds, i.id, 'id');
        if (blank(i.title)) sayIdea('title is blank');
        unique(titles, i.title.toLowerCase(), `title "${i.title}" (ignoring case)`);
        unique(cues, i.cue.trim(), 'cue');
        if ([...i.cue.trim()].length < rules.cue) sayIdea(`cue must be at least ${rules.cue} characters`);
        for (const facet of ['realm', 'scale', 'timing']) {
          if (!rules[facet].includes(i[facet])) sayIdea(`${facet} "${i[facet]}" must be one of ${rules[facet].join(', ')}`);
        }
        if (i.methods.length < fewestMethods || i.methods.length > mostMethods) sayIdea(`must have ${fewestMethods} to ${mostMethods} methods, not ${i.methods.length}`);
        if (!distinct(i.methods)) sayIdea('methods repeat');
        const unknown = i.methods.filter((m) => !rules.method.includes(m));
        if (unknown.length > 0) sayIdea(`methods ${listed(unknown)} are not in the schema's method list`);
        if (i.controls.length < fewestControls || i.controls.length > mostControls) sayIdea(`must have ${fewestControls} to ${mostControls} controls, not ${i.controls.length}`);
        if (!distinct(i.controls)) sayIdea('controls repeat');
        const bad = i.controls.filter((c) => !rules.slug.test(c));
        if (bad.length > 0) sayIdea(`controls ${listed(bad)} must be lowercase slugs`);
      });
    });
  }
  return problems;
}

if (import.meta.filename === process.argv[1]) {
  const args = parseArgs(process.argv.slice(2));
  if (args._.length !== 1 || args._[0] !== 'verify' || args.dir === true) {
    console.error('Usage: node tools/catalog.mjs verify [--all] [--dir <folder of domain files>]');
    process.exit(2);
  }
  let entries;
  try {
    entries = readDomains(args.dir ? resolve(String(args.dir)) : DOMAINS);
  } catch (error) {
    console.error(`Could not read the domain files: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(2);
  }
  const problems = catalogProblems(entries);
  const shown = args.all ? problems : problems.slice(0, SHOWN);
  for (const p of shown) console.log(p);
  if (shown.length < problems.length) console.log(`... and ${problems.length - shown.length} more (--all prints every one).`);
  const n = counts(entries);
  const tally = `${n.domains.toLocaleString('en-US')} domains, ${n.families.toLocaleString('en-US')} families, ${n.ideas.toLocaleString('en-US')} ideas`;
  console.log(problems.length === 0 ? `${tally}, all well formed.` : `\n${problems.length} problem(s) in ${tally}.`);
  process.exit(problems.length === 0 ? 0 : 1);
}
