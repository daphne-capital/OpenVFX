// Tests of the source rules (tools/lib/scan.mjs). Each mutation puts one forbidden thing into the clean fixture
// effect (tools/fixtures/effects/impact/fx-clean.ts) or a shape it imports, writes it into a throwaway mirror of
// the repository, and asserts the scan reports exactly the rule that forbids it. The evasion and false-alarm tables
// keep ways the old text-matching rules were beaten or tripped, so a later change cannot reopen them.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileOf, mirror, readFixture } from './test-kit.mjs';

const CLEAN = readFixture('impact.fx-clean');
const BUILD = '  build(fx) {\n';
const EXPORT = 'export default defineEffect({\n';

/** Put `line` at the top of build(), where an effect's own code goes. */
const inBuild = (line) => (text) => text.replace(BUILD, `${BUILD}    ${line}\n`);
/** Put `lines` at module level, just before the definition. */
const atTop = (lines) => (text) => text.replace(EXPORT, `${lines}\n\n${EXPORT}`);
/** Put an import after the existing ones. */
const addImport = (line) => (text) => text.replace("import { ring } from '../../shapes/basic.ts';\n", `import { ring } from '../../shapes/basic.ts';\n${line}\n`);

/** The text padded with comment lines to exactly n lines, each ending in a newline. */
const withLines = (text, n) => text.concat('//\n'.repeat(n - (text.split('\n').length - 1)));

/** [name, change to the clean effect, rules expected]. */
const EFFECT_RULES = [
  ['Math.random', inBuild('const r = Math.random();'), ['no-random']],
  ['Date', inBuild('const now = Date.now();'), ['no-clock']],
  ['performance.now', inBuild('const t0 = performance.now();'), ['no-clock']],
  ['setTimeout', inBuild('setTimeout(() => undefined, 10);'), ['no-timers']],
  ['requestAnimationFrame', inBuild('requestAnimationFrame(() => undefined);'), ['no-timers']],
  ['queueMicrotask', inBuild('queueMicrotask(() => undefined);'), ['no-timers']],
  ['window', inBuild('const w = window.innerWidth;'), ['no-globals']],
  ['globalThis', inBuild('const g = globalThis;'), ['no-globals']],
  ['process', inBuild('const e = process.env;'), ['no-globals']],
  ['localStorage', inBuild("const s = localStorage.getItem('x');"), ['no-globals']],
  ['fetch', inBuild("fetch('data.json');"), ['no-loading']],
  ['eval', inBuild("eval('1');"), ['no-loading']],
  ['new Function', inBuild("const f = new Function('return 1');"), ['no-loading']],
  ['import()', inBuild("const mod = import('./other.ts');"), ['no-loading']],
  ['console', inBuild('console.log(fx.p.flares);'), ['no-console']],
  ['as any', inBuild('const p = fx.p as any;'), ['no-any']],
  [': any', inBuild('const n: any = 1;'), ['no-any']],
  ['any[]', inBuild('const list: any[] = [];'), ['no-any']],
  ['theme id', inBuild("if (fx.look.theme.id === 'toon') return;"), ['no-theme-branch']],
  ['element id', inBuild("if (fx.look.element?.id === 'fire') return;"), ['no-theme-branch']],
  ['hex colour', inBuild("const c = '#ff8800';"), ['roles-only']],
  ['short hex colour', inBuild("const c = '#f80';"), ['roles-only']],
  ['rgba()', inBuild("const c = 'rgba(255, 0, 0, 0.5)';"), ['roles-only']],
  ['hsl()', inBuild("const c = 'hsl(10, 80%, 50%)';"), ['roles-only']],
  // Only the definition's own `variants` may hold colours, not any object that happens to be called that.
  ['hex colour in a build variable named variants', inBuild("const variants = { toxic: { colors: '#ff8800' } };"), ['roles-only']],
  ['module let', atTop('let plays = 0;'), ['no-state']],
  ['module var', atTop('var plays = 0;'), ['no-state']],
  ['@ts-ignore', inBuild('// @ts-ignore'), ['no-suppress']],
  ['@ts-expect-error', inBuild('// @ts-expect-error'), ['no-suppress']],
  ['@ts-nocheck', atTop('// @ts-nocheck'), ['no-suppress']],
  ['eslint-disable', atTop('/* eslint-disable */'), ['no-suppress']],
  ['REPLACE', inBuild('// REPLACE with the real layers'), ['unfinished']],
  ['host import', addImport("import { canvasHost } from '../../hosts/canvas.ts';"), ['imports']],
  ['effect import', addImport("import other from '../impact/hit-spark.ts';"), ['imports']],
  ['node import', addImport("import { readFileSync } from 'node:fs';"), ['imports']],
  ['missing shape file', addImport("import { nothing } from '../../shapes/no-such-shape.ts';"), ['imports']],
  ['no default export', (t) => t.replace(EXPORT, 'const def = defineEffect({\n').concat('export { def };\n'), ['export']],
  ['id not matching the path', (t) => t.replace(/id: 'impact\.fx-scan-[a-z0-9-]+'/, "id: 'impact.fx-somewhere-else'"), ['id-path']],
  // AUTHORING.md: a file "stays under 900 lines". withLines makes a file of exactly n newline-ended lines.
  ['900 lines', (t) => withLines(t, 900), ['size']],
];

/** Shape source with `body` as its GLSL, for the shape rules. */
const shapeFile = (name, body, extra = '') => `import { defineShape } from '../core/define.ts';
${extra}
export const fxScanShape = defineShape({
  name: '${name}',
  about: 'Scan test shape.',
  params: { radius: 0.8 },
  glsl: \`vec4 shape(vec2 uv) {
${body}
  return vec4(c0, fill(length(uv) - p_radius));
}\`,
});
`;

/** [name, GLSL lines, rules expected]. */
const SHAPE_RULES = [
  ['discard', '  if (uv.x > 0.5) discard;', ['shape-discard']],
  ['texture()', '  vec4 t = texture(uScene, uv);', ['shape-texture']],
  ['sampler2D', '  sampler2D s;', ['shape-texture']],
  ['while', '  float x = 0.0;\n  while (x < 1.0) { x += 0.1; }', ['shape-loop']],
  ['do-while', '  float x = 0.0;\n  do { x += 0.1; } while (x < 1.0);', ['shape-loop']],
  ['16-step for', '  float x = 0.0;\n  for (int i = 0; i < 16; i++) { x += 0.1; }', ['shape-loop']],
  ['iTime', '  float k = iTime;', ['shape-inputs']],
  ['iResolution', '  vec2 r = iResolution.xy;', ['shape-inputs']],
  ['gl_FragCoord', '  vec2 q = gl_FragCoord.xy;', ['shape-inputs']],
];

/** Ways the old text rules were evaded: [name, change, rule that must fire, how the old rules missed it]. */
const EVASIONS = [
  ['destructured Math.random', atTop('const { random } = Math;'), 'no-random', 'the rule matches the text `Math.random` only'],
  ['bracketed Math.random', inBuild("const r = Math['random']();"), 'no-random', 'the rule matches the text `Math.random` only'],
  ['aliased Math', inBuild('const M = Math;\n    const r = M.random();'), 'no-random', 'the rule matches the text `Math.random` only'],
  ['crypto random numbers', inBuild('const r = crypto.getRandomValues(new Uint32Array(1));'), 'no-random', '`crypto` is not on any list'],
  ['Function without new', inBuild("const g = Function('return this')();"), 'no-loading', 'only `new Function` is matched; `Function(...)()` also reaches the global object'],
  ['setImmediate', inBuild('setImmediate(() => undefined);'), 'no-timers', 'not on the timer list'],
  ['self', inBuild('const w = self.innerWidth;'), 'no-globals', '`self` is not on the globals list'],
  ['clock through Intl', inBuild('const today = new Intl.DateTimeFormat().format();'), 'no-clock', 'formatting the current date reads the clock without naming Date'],
  ['code hidden by a regex literal', inBuild('const a = /[/*]/;\n    const r = Math.random();\n    const b = /x*/;'), 'no-random', 'stripComments does not know regex literals: `/*` in the first and `*/` in the second blank the code between'],
  ['Record<string, any>', inBuild('const bag: Record<string, any> = {};'), 'no-any', 'the no-any pattern needs `: any`, `as any`, `<any>` or `any[]`'],
  ['exported module let', atTop('export let plays = 0;'), 'no-state', 'no-state only matches lines that begin with let or var'],
  ['side-effect import', addImport("import '../../hosts/canvas.ts';"), 'imports', 'imports are found by `from \'...\'`; an import with no `from` is not seen'],
  ['decoy id before the definition', (t) => {
    const id = /id: '([^']+)'/.exec(t)?.[1] ?? '';
    return t.replace(EXPORT, `const tag = { id: '${id}' };\n\n${EXPORT}`).replace(`  id: '${id}',\n  title`, "  id: 'impact.hit-spark',\n  title");
  }, 'id-path', 'the id rule reads the first `id: \'...\'` in the file, here a decoy; the definition itself says impact.hit-spark'],
  ['colour as a paint function', inBuild("fx.sprites({ sprite: 'mote', count: 3, life: 0.3, speed: 1, size: 0.1, color: () => [1, 0, 0] });"), 'roles-only', 'a fixed tuple from a paint function is a colour value with no hex or rgb() text'],
];

/** Shape-file evasions the old rules missed: [name, GLSL, extra JS, rule, how]. */
const SHAPE_EVASIONS = [
  ['float loop of 100 steps', '  float x = 0.0;\n  for (float i = 0.0; i < 100.0; i += 1.0) { x += 0.01; }', '', 'shape-loop', 'the loop cap only parses `for (int ...; ... < <digits>`'],
  ['loop bound from a #define', '#define STEPS 64\n  float x = 0.0;\n  for (int i = 0; i < STEPS; i++) { x += 0.01; }', '', 'shape-loop', 'a named bound is not a number, so the cap is not checked'],
  ['colour literal in GLSL', '  vec3 red = vec3(1.0, 0.0, 0.0);', '', 'roles-only', 'roles-only looks for hex and rgb() text only; a shape can hard-code any colour'],
];

/** Lines that break no rule and the old rules reported: [name, change, why they were reported]. */
const FALSE_ALARMS = [
  ['the word window in a sentence', (t) => t.replace("use: 'A test fixture:", "use: 'A window shatters. A test fixture:"), 'the globals rule also reads strings, so prose about a window, a document or a process fails the gate'],
  ['the word Date in a sentence', (t) => t.replace("en: ['fixture',", "en: ['Date night', 'fixture',"), 'the clock rule also reads strings'],
];

let m;
let scanEffect;
let MAX_LINES;
let stripComments;
let serial = 0;

/** Write a mutated copy of the clean effect into the mirror and scan it. */
function scanMutant(change, shape) {
  serial += 1;
  const id = `impact.fx-scan-${serial}`;
  let text = CLEAN.replace("id: 'impact.fx-clean'", `id: '${id}'`);
  if (shape) {
    const name = `fx-scan-shape-${serial}`;
    m.writeShape(`${name}.ts`, shape(name));
    text = addImport(`import { fxScanShape } from '../../shapes/${name}.ts';`)(text);
  }
  text = change(text);
  m.writeEffect(id, text);
  const { findings } = scanEffect(fileOf(id));
  return { rules: [...new Set(findings.map((f) => f.rule))].sort(), findings };
}

const show = (findings) => findings.map((f) => `${f.rule} ${f.file}:${f.line} ${f.message}`).join('\n');

before(async () => {
  m = mirror('scan');
  ({ scanEffect, MAX_LINES, stripComments } = await m.scan());
});

after(() => m?.close());

test('the clean fixture breaks no rule', () => {
  const { findings } = scanMutant((t) => t);
  assert.deepEqual(findings, []);
});

test('colours in the definition\'s variants are allowed, written as a game writes them', () => {
  const { findings } = scanMutant((t) => t.replace("colors: '#7dff3a' }", "colors: [0x7dff3a, 'rgb(20, 200, 90)', '#fff'] }"));
  assert.deepEqual(findings, []);
});

describe('each forbidden thing in an effect is reported by its rule, and only by it', () => {
  for (const [name, change, rules] of EFFECT_RULES) {
    test(name, () => {
      const { rules: got, findings } = scanMutant(change);
      assert.deepEqual(got, rules, show(findings));
    });
  }

  test('a finding gives the line it is on', () => {
    const { findings } = scanMutant(inBuild('const r = Math.random();'));
    const line = CLEAN.split('\n').indexOf(BUILD.trimEnd()) + 2;
    assert.equal(findings[0]?.line, line);
  });

  test('a file of 899 lines is under the cap', () => {
    assert.equal(MAX_LINES, 900);
    assert.deepEqual(scanMutant((t) => withLines(t, 899)).rules, []);
  });

  // A file of 900 lines was once reported as "901 lines": the empty text after the last newline was counted.
  test('the size finding gives the file\'s real line count', () => {
    const { findings } = scanMutant((t) => withLines(t, 900));
    assert.match(findings[0]?.message ?? '', /^900 lines/);
  });
});

describe('each forbidden thing in an imported shape is reported', () => {
  for (const [name, body, rules] of SHAPE_RULES) {
    test(name, () => {
      const { rules: got, findings } = scanMutant((t) => t, (n) => shapeFile(n, body));
      assert.deepEqual(got, rules, show(findings));
    });
  }

  test('an 8-step loop is allowed', () => {
    const { findings } = scanMutant((t) => t, (n) => shapeFile(n, '  float x = 0.0;\n  for (int i = 0; i < 8; i++) { x += 0.1; }'));
    assert.deepEqual(findings, []);
  });

  test('a shape file importing an effect is reported', () => {
    const { rules } = scanMutant((t) => t, (n) => shapeFile(n, '', "import other from '../effects/impact/hit-spark.ts';"));
    assert.deepEqual(rules, ['imports']);
  });

  test('block imports cannot hide forbidden code or a shader dependency', () => {
    writeFileSync(join(m.root, 'blocks', 'outer.ts'), "export * from './inner.ts';");
    writeFileSync(join(m.root, 'blocks', 'inner.ts'), "import '../shapes/hidden.ts'; export const x = Math.random();");
    m.writeShape('hidden.ts', shapeFile('hidden', '  if (uv.x > 0.5) discard;'));
    const { rules } = scanMutant(addImport("import '../../blocks/outer.ts';"));
    assert.deepEqual(rules, ['no-random', 'shape-discard']);
  });

  test('a shape imported by an imported shape is scanned too', () => {
    m.writeShape('fx-scan-inner.ts', shapeFile('fx-scan-inner', '  if (uv.x > 0.5) discard;'));
    const { rules } = scanMutant((t) => t, (n) => shapeFile(n, '', "import { fxScanShape as inner } from './fx-scan-inner.ts';"));
    assert.deepEqual(rules, ['shape-discard']);
  });
});

describe('evasions: forbidden things written so the old text rules missed them', () => {
  for (const [name, change, rule, why] of EVASIONS) {
    test(name, () => {
      const { rules, findings } = scanMutant(change);
      assert.ok(rules.includes(rule), `expected ${rule} (old miss: ${why}); got ${show(findings) || 'no findings'}`);
    });
  }
  for (const [name, body, extra, rule, why] of SHAPE_EVASIONS) {
    test(`shape: ${name}`, () => {
      const { rules, findings } = scanMutant((t) => t, (n) => shapeFile(n, body, extra));
      assert.ok(rules.includes(rule), `expected ${rule} (old miss: ${why}); got ${show(findings) || 'no findings'}`);
    });
  }
});

describe('false alarms: allowed text the old rules rejected', () => {
  for (const [name, change, why] of FALSE_ALARMS) {
    test(name, () => {
      const { findings } = scanMutant(change);
      assert.deepEqual(findings, [], `${show(findings)} (old alarm: ${why})`);
    });
  }

  test('rules named in comments are not reported', () => {
    const { findings } = scanMutant(inBuild('// never Math.random, Date, window, console, `as any` or #ff0000 here\n    /* nor let x = setTimeout() */'));
    assert.deepEqual(findings, [], show(findings));
  });
});

describe('stripComments', () => {
  test('keeps every line, so findings keep their line numbers', () => {
    const text = 'a // one\n/* two\nthree */ b\nc';
    const out = stripComments(text);
    assert.equal(out.split('\n').length, text.split('\n').length);
    assert.equal(out, 'a \n\n b\nc');
  });

  test('keeps strings, template strings and escaped quotes whole', () => {
    for (const text of ["const u = 'http://x'; // c", 'const g = `// glsl ${x} /* c */`;', "const s = 'it\\'s // here';", 'const d = "say \\"/*\\" ok";']) {
      const code = text.split(' // c')[0];
      assert.equal(stripComments(text).trimEnd(), code.trimEnd());
    }
  });

  test('a comment at the very end of the file, with no newline, is removed', () => {
    assert.equal(stripComments('x // end'), 'x ');
    assert.equal(stripComments('x /* end'), 'x ');
  });
});

describe('the real effects', () => {
  test('every effect in effects/ breaks no source rule', async () => {
    const real = await import('./scan.mjs');
    const { effectFiles } = await import('./effects.mjs');
    const files = effectFiles();
    assert.ok(files.length >= 12, `only ${files.length} effect files`);
    const all = files.flatMap((file) => real.scanEffect(file).findings);
    assert.deepEqual(all, [], show(all));
  });
});
