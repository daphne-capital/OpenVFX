// Tests for tools/catalog.mjs: the real catalogue passes, and every rule rejects a domain built to break it. Broken
// domains are built in memory or in a temporary folder, never inside catalog/.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import { DOMAINS, FIELDS, SCHEMA, catalogProblems, counts, ideas, readDomains, schemaRules } from './catalog.mjs';
import { ROOT } from './lib/effects.mjs';

const real = readDomains();
const rules = schemaRules();
const base = real[0].domain;
const copy = () => structuredClone(base);
const problemsOf = (...domains) => catalogProblems(domains.map((d) => ({ file: `${d.id}.json`, domain: d })), rules);

const temps = [];
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-catalog-'));
  temps.push(dir);
  return dir;
};
after(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

describe('the real catalogue', () => {
  test('passes every rule', () => {
    assert.deepEqual(catalogProblems(real, rules), []);
    const n = counts(real);
    assert.ok(n.domains > 0 && n.families >= n.domains && n.ideas >= n.families, JSON.stringify(n));
  });

  test('still holds the ideas earlier checks looked up', () => {
    const all = ideas(real);
    const palms = all.filter((i) => i.id === 'air-between-palms');
    assert.equal(palms.length, 1);
    assert.equal(palms[0].domain, 'kinetics');
    assert.equal(palms[0].scale, 'body');
    assert.ok(palms[0].methods.includes('refraction'));
    assert.ok(all.filter((i) => i.domain === 'waters' && i.realm === 'imagined').length >= 4);
    const observed = all.find((i) => i.realm === 'observed');
    assert.ok(observed && all.some((i) => i.realm === 'imagined' && i.domain !== observed.domain));
  });

  test('the field list matches the schema', () => {
    const schema = JSON.parse(readFileSync(SCHEMA, 'utf8'));
    const levels = { domain: schema, family: schema.$defs.family, idea: schema.$defs.idea };
    for (const [kind, def] of Object.entries(levels)) {
      const fields = Object.keys(FIELDS[kind]).sort();
      assert.deepEqual([...def.required].sort(), fields, kind);
      assert.deepEqual(Object.keys(def.properties).sort(), fields, kind);
      assert.equal(def.additionalProperties, false, kind);
    }
  });

  test('the command line passes it', () => {
    const r = spawnSync(process.execPath, [join('tools', 'catalog.mjs'), 'verify'], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /domains, .* families, .* ideas, all well formed\./);
  });
});

describe('a broken domain fails', () => {
  test('the unbroken copy passes', () => {
    assert.ok(base.families.length >= 2, 'the first domain needs two families for these tests');
    assert.deepEqual(problemsOf(copy()), []);
  });

  /** [what is broken, how, a pattern the problem list must contain]. */
  const cases = [
    ['an unknown domain field', (d) => { d.extra = 1; }, /unknown field "extra"/],
    ['an unknown family field', (d) => { d.families[0].notes = ''; }, /families\[0\] \(.+\): unknown field "notes"/],
    ['an unknown idea field', (d) => { idea(d).constructor = 'x'; }, /ideas\[0\] \(.+\): unknown field "constructor"/],
    ['a missing field', (d) => { delete idea(d).cue; }, /missing field "cue"/],
    ['a field of the wrong type', (d) => { idea(d).methods = 'particles'; }, /"methods" must be an array of strings/],
    ['an idea that is not an object', (d) => { d.families[0].ideas[0] = 'idea'; }, /ideas\[0\]: must be an object/],
    ['an id that is not the file name', (d) => { d.id = `${d.id}-x`; }, /must be the file name/, (d) => ({ file: `${base.id}.json`, domain: d })],
    ['a domain id that is not a slug', (d) => { d.id = 'Deep_Sea'; }, /must be a lowercase slug/],
    ['no families', (d) => { d.families = []; }, /has no families/],
    ['a blank domain title', (d) => { d.title = '  '; }, /: title is blank/],
    ['a blank domain summary', (d) => { d.summary = ''; }, /: summary is blank/],
    ['a family id that is not a slug', (d) => { d.families[0].id = 'two--dashes'; }, /families\[0\].*id must be a lowercase slug/],
    ['two families with one id', (d) => { d.families[1].id = d.families[0].id; }, /id is used by another family/],
    ['a family with no ideas', (d) => { d.families[0].ideas = []; }, /has no ideas/],
    ['a blank family title', (d) => { d.families[0].title = '\t'; }, /families\[0\].*title is blank/],
    ['a blank family summary', (d) => { d.families[0].summary = ' '; }, /families\[0\].*summary is blank/],
    ['an idea id that is not a slug', (d) => { idea(d).id = '9-lives'; }, /ideas\[0\].*id must be a lowercase slug/],
    ['one idea in two families', (d) => { d.families[1].ideas.push(structuredClone(idea(d))); }, /id is also used by/],
    ['a title repeated in another case', (d) => { idea(d, 1).title = idea(d).title.toUpperCase(); }, /\(ignoring case\) is also used by/],
    ['a blank idea title', (d) => { idea(d).title = ' '; }, /ideas\[0\].*title is blank/],
    ['a cue repeated with extra spaces', (d) => { idea(d, 1).cue = ` ${idea(d).cue} `; }, /cue is also used by/],
    ['a short cue', (d) => { idea(d).cue = 'Too short to brief anyone.'; }, /cue must be at least 40 characters/],
    ['an unknown realm', (d) => { idea(d).realm = 'dreamt'; }, /realm "dreamt" must be one of/],
    ['an unknown scale', (d) => { idea(d).scale = 'huge'; }, /scale "huge" must be one of/],
    ['an unknown timing', (d) => { idea(d).timing = 'sometimes'; }, /timing "sometimes" must be one of/],
    ['no methods', (d) => { idea(d).methods = []; }, /must have 1 to 3 methods, not 0/],
    ['four methods', (d) => { idea(d).methods = ['particles', 'ribbons', 'sprites', 'meshes']; }, /must have 1 to 3 methods, not 4/],
    ['a repeated method', (d) => { idea(d).methods = ['particles', 'particles']; }, /methods repeat/],
    ['an undefined method', (d) => { idea(d).methods = ['particles', 'undefined']; }, /methods "undefined" are not in the schema/],
    ['one control', (d) => { idea(d).controls = ['speed']; }, /must have 2 to 4 controls, not 1/],
    ['five controls', (d) => { idea(d).controls = ['a', 'b', 'c', 'd', 'e']; }, /must have 2 to 4 controls, not 5/],
    ['a repeated control', (d) => { idea(d).controls = ['speed', 'speed']; }, /controls repeat/],
    ['a control that is not a slug', (d) => { idea(d).controls = ['speed', 'Glow Size']; }, /controls "Glow Size" must be lowercase slugs/],
  ];
  for (const [name, breakIt, expected, entryOf] of cases) {
    test(name, () => {
      const d = copy();
      breakIt(d);
      const problems = entryOf ? catalogProblems([entryOf(d)], rules) : problemsOf(d);
      assert.ok(problems.some((p) => expected.test(p)), `expected ${expected} in:\n${problems.join('\n')}`);
    });
  }

  test('an idea id, title or cue reused in another domain', () => {
    const other = structuredClone(real[1].domain);
    const reused = { ...structuredClone(idea(other)), id: idea(base).id };
    other.families[0].ideas[0] = reused;
    assert.ok(problemsOf(copy(), other).some((p) => p.startsWith(`${other.id}.json:`) && /id is also used by/.test(p)));
    other.families[0].ideas[0] = { ...reused, id: `${reused.id}-two`, title: idea(base).title, cue: idea(base).cue };
    const problems = problemsOf(copy(), other);
    assert.ok(problems.some((p) => /\(ignoring case\) is also used by/.test(p)), problems.join('\n'));
    assert.ok(problems.some((p) => /cue is also used by/.test(p)), problems.join('\n'));
  });

  test('two domains with one id', () => {
    assert.ok(problemsOf(copy(), copy()).some((p) => /is used by another domain/.test(p)));
  });

  test('an empty catalogue', () => {
    assert.deepEqual(catalogProblems([], rules), ['There are no domain files.']);
  });
});

describe('domain files on disk', () => {
  test('bad JSON, a byte order mark, invalid UTF-8 and a bad file name are reported', () => {
    const dir = temp();
    const good = JSON.stringify(copy());
    writeFileSync(join(dir, `${base.id}.json`), good);
    writeFileSync(join(dir, 'broken.json'), '{ "id": ');
    writeFileSync(join(dir, 'marked.json'), `﻿${good}`);
    writeFileSync(join(dir, 'bytes.json'), Buffer.from([0x7b, 0xff, 0x7d]));
    writeFileSync(join(dir, 'Upper_Case.json'), '{}');
    writeFileSync(join(dir, 'notes.txt'), 'not a domain file');
    const entries = readDomains(dir);
    assert.deepEqual(entries.map((e) => e.file), ['Upper_Case.json', `${base.id}.json`, 'broken.json', 'bytes.json', 'marked.json'].sort());
    const problems = catalogProblems(entries, rules);
    for (const file of ['broken.json', 'marked.json', 'bytes.json']) assert.ok(problems.some((p) => p.startsWith(`${file}: not valid JSON`)), `${file}:\n${problems.join('\n')}`);
    assert.ok(problems.some((p) => p.startsWith('Upper_Case.json: the file name must use only')));
    assert.ok(!problems.some((p) => p.startsWith(`${base.id}.json:`)), problems.join('\n'));
  });

  test('the command line exits 1 and lists the problems', () => {
    const dir = temp();
    const d = copy();
    idea(d).realm = 'dreamt';
    writeFileSync(join(dir, `${d.id}.json`), JSON.stringify(d));
    const r = spawnSync(process.execPath, [join('tools', 'catalog.mjs'), 'verify', '--dir', dir], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /realm "dreamt" must be one of/);
    assert.match(r.stdout, /1 problem\(s\) in 1 domains/);
  });

  test('reads the real folder by default', () => {
    assert.equal(real.length, readDomains(DOMAINS).length);
    assert.ok(real.every((e) => e.domain && e.error === undefined));
  });
});

function idea(d, f = 0, i = 0) {
  return d.families[f].ideas[i];
}
