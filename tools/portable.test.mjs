// Tests of the shape portability check (tools/portable.mjs, tools/lib/portable.mjs), without a browser: that the
// shared shaders and the contract's shapes convert to valid WGSL, that a shape which cannot is reported with the
// construct named, that the gate reports it without failing anything, and that the survey reads branches through
// git. The fixture shapes are in tools/fixtures/portable; nothing under shapes/, effects/ or registry/ changes.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import {
  SHAPE_PORTABLE_LEVEL, WGSL_HEADER, checkShape, checkShapeFile, checkShared, convert, converter, readBatch, readTree,
  sayProblem, shapePortable, shapePrograms, surveyBranches, toVulkanGlsl, wgslStrangers,
} from './lib/portable.mjs';
import { REPO, details, mirror, readFixture, verdict } from './lib/test-kit.mjs';

const GOOD = 'tools/fixtures/portable/fx-portable-good.ts';
const BAD = 'tools/fixtures/portable/fx-portable-bad.ts';
const loaded = await converter();
// The converter is a development dependency: after `npm install` it is there, and a test run without it says so.
const skip = loaded.ok ? false : loaded.why;

describe('the rewrite to the GLSL the converter reads', () => {
  const vs = '#version 300 es\nprecision highp float;\nprecision highp int;\nuniform mat4 uViewProj;\nin vec4 a0; in vec4 a1;\nuniform vec4 uStyle;\nout vec2 vUV; flat out vec4 vColor; out vec3 vfxClipH;\nvoid main() {\n  int vid = gl_VertexID % 6;\n  vUV = a0.xy; vColor = a1; vfxClipH = vec3(1.0);\n  gl_Position = uViewProj * a0;\n}';
  const fs = '#version 300 es\nprecision highp float;\nprecision highp int;\nout vec4 vfxFrag;\nin vec2 vUV; flat in vec4 vColor;\nuniform vec4 uStyle;\nuniform sampler2D uTex;\nin vec3 vfxClipH;\nvoid polar(in vec2 p, out float r) { r = length(p); }\nvoid main() {\n  float r;\n  polar(vUV, r);\n  vfxFrag = texture(uTex, vUV) * vColor * uStyle.x * r;\n}';

  test('every line keeps its number, so an error names the line of the original', () => {
    assert.equal(toVulkanGlsl(vs, 'vertex').split('\n').length, vs.split('\n').length);
    assert.equal(toVulkanGlsl(fs, 'fragment').split('\n').length, fs.split('\n').length);
  });

  test('the version becomes 450 and the precision lines go', () => {
    const out = toVulkanGlsl(vs, 'vertex');
    assert.match(out, /^#version 450\n/);
    assert.doesNotMatch(out, /\bprecision\b/);
  });

  test('plain uniforms are gathered into one block: binding 0 for a vertex program, 1 for a fragment program', () => {
    assert.match(toVulkanGlsl(vs, 'vertex'), /layout\(set = 0, binding = 0\) uniform VfxUniforms \{ mat4 uViewProj; vec4 uStyle; \};/);
    assert.match(toVulkanGlsl(fs, 'fragment'), /layout\(set = 0, binding = 1\) uniform VfxUniforms \{ vec4 uStyle; \};/);
    assert.doesNotMatch(toVulkanGlsl(vs, 'vertex'), /^uniform /m);
  });

  test('a sampler2D becomes a texture and a sampler, and each use joins them again', () => {
    const out = toVulkanGlsl(fs, 'fragment');
    assert.match(out, /layout\(set = 0, binding = 2\) uniform texture2D uTex_t; layout\(set = 0, binding = 3\) uniform sampler uTex_s;/);
    assert.match(out, /texture\(sampler2D\(uTex_t, uTex_s\), vUV\)/);
  });

  test('vertex inputs and fragment outputs are numbered in order, varyings by name in both stages', () => {
    const v = toVulkanGlsl(vs, 'vertex');
    const f = toVulkanGlsl(fs, 'fragment');
    assert.match(v, /layout\(location = 0\) in vec4 a0; layout\(location = 1\) in vec4 a1;/);
    assert.match(f, /layout\(location = 0\) out vec4 vfxFrag;/);
    for (const [name, location] of [['vUV', 0], ['vColor', 1], ['vfxClipH', 6]]) {
      assert.match(v, new RegExp(`layout\\(location = ${location}\\) (?:flat )?out \\w+ ${name};`), `${name} in the vertex program`);
      assert.match(f, new RegExp(`layout\\(location = ${location}\\) (?:flat )?in \\w+ ${name};`), `${name} in the fragment program`);
    }
    assert.match(v, /flat out vec4 vColor;/);
  });

  test('a function\'s in and out parameters are not taken for variables', () => {
    assert.match(toVulkanGlsl(fs, 'fragment'), /void polar\(in vec2 p, out float r\)/);
  });

  test('gl_VertexID becomes the Vulkan name, as an int', () => {
    assert.match(toVulkanGlsl(vs, 'vertex'), /int vid = int\(gl_VertexIndex\) % 6;/);
  });

  test('anything but a WebGL2 shader of core/glsl.ts is refused', () => {
    assert.throws(() => toVulkanGlsl('#version 450\nvoid main() {}', 'fragment'), /not a "#version 300 es" shader/);
  });

  test('the rewritten programs convert', { skip }, async () => {
    for (const [source, stage] of [[vs, 'vertex'], [fs, 'fragment']]) {
      const r = await convert(source, stage);
      assert.ok(r.ok, r.problem?.raw);
      assert.ok(r.wgsl.startsWith(WGSL_HEADER));
    }
  });
});

describe('calls that are not WGSL', () => {
  test('the functions of the specification, a module\'s own functions and its types are not strangers', () => {
    const wgsl = 'struct S { a: f32 }\nfn mine(p: vec2<f32>) -> f32 { return length(p); }\n@fragment fn main(@location(0) v: vec2<f32>) -> @location(0) vec4<f32> {\n  let m = mat2x2<f32>(vec2<f32>(1f, 0f), vec2<f32>(0f, 1f));\n  if (mine(v) > 0.5f) { return vec4(fwidth(v.x)); }\n  return vec4<f32>(textureSample(t, s, m * v).rgb, f32(i32(v.x)));\n}';
    assert.deepEqual(wgslStrangers(wgsl), []);
  });

  test('a call to a function WGSL does not have is named', () => {
    assert.deepEqual(wgslStrangers('fn main() { let m = inverse(mat2x2<f32>(1f, 0f, 0f, 1f)); let k = isnan(1f); }'), ['inverse', 'isnan']);
  });
});

describe('the shared shaders of core/glsl.ts', { skip }, () => {
  let shared;
  before(async () => {
    shared = await checkShared();
  });

  test('every vertex program, and every fragment program with each blend, converts to valid WGSL', () => {
    assert.equal(shared.length, 17);
    assert.deepEqual(shared.filter((p) => !p.ok).map((p) => `${p.name}: ${p.problem.message}`), []);
    for (const p of shared) assert.match(p.wgsl, p.stage === 'vertex' ? /@vertex\s+fn main\(/ : /@fragment\s+fn main\(/, p.name);
  });

  test('each fragment program reads its varyings where its vertex program writes them', () => {
    const wrote = (wgsl) => new Set([...(/struct VertexOutput \{([^}]*)\}/.exec(wgsl)?.[1] ?? '').matchAll(/@location\((\d+)\) (@interpolate\(flat\) )?\w+: ([\w<>]+)/g)].map((m) => `${m[1]} ${m[2] ? 'flat ' : ''}${m[3]}`));
    const reads = (wgsl) => [...(/@fragment\s+fn main\((.*?)\) ->/s.exec(wgsl)?.[1] ?? '').matchAll(/@location\((\d+)\) (@interpolate\(flat\) )?\w+: ([\w<>]+)/g)].map((m) => `${m[1]} ${m[2] ? 'flat ' : ''}${m[3]}`);
    const vertex = Object.fromEntries(shared.filter((p) => p.stage === 'vertex').map((p) => [p.name, wrote(p.wgsl)]));
    assert.deepEqual(vertex.fieldVertex, vertex.marksVertex, 'fields share the marks fragment shader');
    assert.ok(vertex.marksVertex.size >= 5 && vertex.ribbonVertex.size >= 4 && vertex.quadVertex.size >= 2, 'the vertex outputs were not read from the WGSL');
    for (const p of shared.filter((x) => x.stage === 'fragment')) {
      const from = p.name.startsWith('mesh') ? 'meshVertex' : p.name.startsWith('marks') ? 'marksVertex' : p.name.startsWith('ribbon') ? 'ribbonVertex' : 'quadVertex';
      const read = reads(p.wgsl);
      assert.ok(read.length >= 1, `${p.name}: no varyings read from the WGSL`);
      for (const v of read) assert.ok(vertex[from].has(v), `${p.name} reads "${v}", which ${from} does not write (it writes ${[...vertex[from]].join(', ')})`);
    }
  });

  test('a vertex program and a fragment program never share a uniform binding', () => {
    for (const p of shared) {
      const block = /@group\(0\) @binding\((\d+)\)\s+var<uniform>/.exec(p.wgsl);
      assert.ok(block, `${p.name} has no uniform block`);
      assert.equal(block[1], p.stage === 'vertex' ? '0' : '1', p.name);
    }
  });
});

describe('the shapes of the library', { skip }, () => {
  // The three shared shape files every author builds on (docs/ARCHITECTURE.md): a WebGPU renderer needs them first.
  for (const file of ['shapes/basic.ts', 'shapes/screen.ts', 'shapes/warp.ts']) {
    test(`every shape in ${file} converts to valid WGSL`, async () => {
      const r = await checkShapeFile(file);
      assert.ok(r.shapes.length >= 2, `${file}: only ${r.shapes.length} shapes found`);
      assert.deepEqual(r.shapes.filter((s) => !s.ok).map((s) => sayProblem(s, file)), []);
    });
  }

  // Every other shape file is an author's: it is reported on, and a test must not fail work in flight. The answer
  // for each must still be whole: a verdict for every shape, and a reason an author can act on when it is no.
  test('every shape file gets an answer: each shape converts, or the reason is given', async () => {
    const files = readdirSync(join(REPO, 'shapes')).filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts')).map((n) => `shapes/${n}`);
    assert.ok(files.length >= 10, `only ${files.length} shape files found`);
    for (const file of files) {
      const r = await checkShapeFile(file);
      assert.equal(r.problem, undefined, `${file} ${r.problem}`);
      assert.ok(r.shapes.length >= 1, `${file} exports no shape`);
      for (const s of r.shapes) {
        assert.equal(s.programs.length, s.warp ? 1 : 3, `${s.name}: one program per blend, or one for a warp`);
        if (!s.ok) assert.ok(s.problem.message.length > 20 && s.problem.reason.length > 0, `${s.name}: no reason given`);
      }
    }
  });
});

describe('the fixture shapes', { skip }, () => {
  test('shapes written with what does convert pass: integer hashes, out parameters, a struct, a switch, inverse(), a warp', async () => {
    const r = await checkShapeFile(GOOD);
    assert.deepEqual(r.shapes.map((s) => s.name).sort(), ['fx-portable-good', 'fx-portable-warp']);
    assert.deepEqual(r.shapes.filter((s) => !s.ok).map((s) => sayProblem(s, GOOD)), []);
    assert.ok(r.ok);
  });

  // [shape, reason, what the message must name, the line of its own GLSL]
  const BITES = [
    ['fx-portable-nan', 'isnan', /isnan\(\): WGSL has no test for not-a-number/, 4, /isnan\(glow\)/],
    ['fx-portable-fall', 'switch-fall-through', /a switch case that runs on into the next one: WGSL has no fall-through/, 3, /switch \(int\(p_kind\)\)/],
    ['fx-portable-outer', 'outer-product', /outerProduct\(\): WGSL has no outer product/, 2, /outerProduct\(/],
    ['fx-portable-modf', 'modf', /modf\(x, whole\): the converter does not read it/, 3, /modf\(uv\.x/],
  ];
  let bad;
  before(async () => {
    bad = await checkShapeFile(BAD);
  });

  test('every fixture shape that cannot be written as WGSL is listed below', () => {
    assert.deepEqual(bad.shapes.map((s) => s.name).sort(), BITES.map(([name]) => name).sort());
    assert.equal(bad.ok, false);
  });

  for (const [name, reason, says, line, text] of BITES) {
    test(`${name} is refused for ${reason}, naming the construct and line ${line} of its GLSL`, () => {
      const s = bad.shapes.find((x) => x.name === name);
      assert.ok(s, `${name} was not checked`);
      assert.equal(s.ok, false);
      assert.equal(s.problem.reason, reason, s.problem.raw);
      assert.match(s.problem.message, says);
      assert.equal(s.where, `line ${line} of its GLSL`);
      assert.match(s.text, text);
      assert.match(sayProblem(s, BAD), new RegExp(`^${name} in ${BAD.replaceAll('.', '\\.')} \\(line ${line} of its GLSL: `));
    });
  }

  test('GLSL that is not GLSL at all is refused too, and the undeclared name is given', async () => {
    const s = await checkShape({ name: 'fx-undeclared', about: '', params: { spikes: 6 }, glsl: 'vec4 shape(vec2 uv) {\n  float d = length(uv) - radius;\n  return vec4(c0, fill(d));\n}' });
    assert.equal(s.ok, false);
    assert.equal(s.problem.reason, 'unknown-name');
    assert.match(s.problem.message, /"radius" is not declared/);
    assert.equal(s.where, 'line 2 of its GLSL');
  });

  test('a shape is converted once for each blend, a warp once', () => {
    assert.deepEqual(shapePrograms({ name: 'a', about: '', params: {}, glsl: 'vec4 shape(vec2 uv) { return vec4(c0, 1.0); }' }).map((p) => p.name), ['a', 'a VFX_MULTIPLY', 'a VFX_SCREEN']);
    assert.deepEqual(shapePrograms({ name: 'b', about: '', params: {}, warp: true, glsl: 'vec2 warp(vec2 uv) { return vec2(0.0); }' }).map((p) => p.name), ['b (warp)']);
  });
});

describe('the gate\'s shape-portable check', { skip }, () => {
  test('until the owner decides otherwise, a shape that does not convert is a note: it fails nothing', () => {
    // Changing this is the owner's decision (docs/PORTABILITY.md, "Making it a failing check").
    assert.equal(SHAPE_PORTABLE_LEVEL, 'note');
  });

  test('shape files that convert pass, and the detail says how much was converted', async () => {
    const c = await shapePortable(['shapes/basic.ts', 'shapes/warp.ts']);
    assert.deepEqual([c.id, c.ok, c.level], ['shape-portable', true, 'pass']);
    assert.match(c.detail, /every shape in shapes\/basic\.ts, shapes\/warp\.ts converts to valid WGSL.*\(7 shape\(s\), 17 program\(s\)/);
  });

  test('an effect with no shape files passes', async () => {
    const c = await shapePortable([]);
    assert.deepEqual([c.ok, c.level], [true, 'pass']);
  });

  test('a shape file that does not convert is reported at the level set, with each shape, line and reason', async () => {
    const c = await shapePortable([GOOD, BAD]);
    assert.deepEqual([c.id, c.ok, c.level], ['shape-portable', false, SHAPE_PORTABLE_LEVEL]);
    assert.match(c.detail, /^4 of 6 shape\(s\) cannot be written as WGSL/);
    assert.match(c.detail, /fx-portable-nan in .*\(line 4 of its GLSL: if \(isnan\(glow\)\) glow = 0\.0;\): isnan\(\)/);
    assert.match(c.detail, /docs\/PORTABILITY\.md/);
  });

  test('a shape file that cannot be imported is reported, not thrown', async () => {
    const c = await shapePortable(['shapes/no-such-shape-file.ts']);
    assert.equal(c.ok, false);
    assert.match(c.detail, /shapes\/no-such-shape-file\.ts could not be imported/);
  });
});

describe('the gate itself, on an effect whose shape cannot be written as WGSL', { skip }, () => {
  // fx-clean, the gate tests' control, twice: as it is, and drawing its ring with a shape that calls isnan(). The
  // gate runs in a throwaway mirror of the repository (tools/lib/test-kit.mjs), as it does for every fixture.
  const NAN_SHAPE = `// Generated by tools/portable.test.mjs: a ring that calls isnan(), which WGSL does not have.
import { defineShape } from '../core/define.ts';

export const fxPortableRing = defineShape({
  name: 'fx-portable-ring',
  about: 'Fixture ring that calls isnan(), which cannot be written as WGSL.',
  params: { radius: 0.7, width: 0.08 },
  glsl: \`vec4 shape(vec2 uv) {
  float d = abs(length(uv) - p_radius) - p_width;
  float edge = p_width / d;
  if (isnan(edge)) edge = 0.0;
  return vec4(mix(c0, c1, clamp(edge, 0.0, 1.0)), fill(d));
}\`,
});
`;
  let m;
  let clean;
  let nan;
  before(async () => {
    m = mirror('portable');
    m.addFixtures(['impact.fx-clean']);
    m.writeShape('fx-portable-ring.ts', NAN_SHAPE);
    const source = readFixture('impact.fx-clean').replace("id: 'impact.fx-clean'", "id: 'impact.fx-portable-nan'")
      .replace("import { ring } from '../../shapes/basic.ts';", "import { fxPortableRing as ring } from '../../shapes/fx-portable-ring.ts';");
    assert.match(source, /fxPortableRing as ring/);
    m.writeEffect('impact.fx-portable-nan', source);
    const { checkEffects } = await m.gate();
    [clean, nan] = await checkEffects(['impact.fx-clean', 'impact.fx-portable-nan'], { look: false });
  });
  after(() => m?.close());

  const mine = (r) => r.checks.find((c) => c.id === 'shape-portable');

  test('the control passes the check', () => {
    assert.deepEqual([mine(clean)?.ok, mine(clean)?.level], [true, 'pass'], details(clean, ['shape-portable']));
  });

  test('the effect is reported: the check is in its result, with the shape, the line and the reason', () => {
    assert.deepEqual([mine(nan)?.ok, mine(nan)?.level], [false, SHAPE_PORTABLE_LEVEL]);
    assert.match(mine(nan).detail, /fx-portable-ring in shapes\/fx-portable-ring\.ts \(line 4 of its GLSL: .*isnan\(\): WGSL has no test for not-a-number/);
  });

  test('and nothing else about its verdict changes: it passes as the control does, with the same failures and warnings', () => {
    assert.deepEqual(verdict(nan), verdict(clean), details(nan, [...verdict(nan).fails, ...verdict(nan).warns]));
    assert.equal(nan.pass, clean.pass);
    assert.equal(nan.pass, true, details(nan, verdict(nan).fails));
    assert.ok(!nan.warned.includes('shape-portable') && !nan.failed.includes('shape-portable'));
  });

  test('the command line prints it as a note and still exits 0', () => {
    const r = spawnSync(process.execPath, [join(m.root, 'tools', 'check.mjs'), 'impact.fx-portable-nan', '--no-look'], { cwd: m.root, encoding: 'utf8', timeout: 120_000 });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}impact\.fx-portable-nan/);
    assert.match(r.stdout, /\n {2}note {2}shape-portable: 1 of 1 shape\(s\) cannot be written as WGSL.*isnan\(\).*This does not fail the gate yet\./);
  });
});

describe('the command line', { skip }, () => {
  const run = (...args) => spawnSync(process.execPath, [join(REPO, 'tools', 'portable.mjs'), ...args], { cwd: REPO, encoding: 'utf8', timeout: 120_000 });

  test('a shape file that converts: exit code 0', () => {
    const r = run(GOOD);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, / {2}ok {4}fx-portable-good\n {2}ok {4}fx-portable-warp \(warp\)\n/);
    assert.match(r.stdout, /2 of 2 shape\(s\) in 1 file\(s\) convert to valid WGSL \(naga [\d.]+\)\./);
  });

  test('a shape file that does not: exit code 1, each shape with its line and reason', () => {
    const r = run(BAD);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, / {2}FAIL {2}fx-portable-fall \(line 3 of its GLSL: switch \(int\(p_kind\)\) \{\): a switch case that runs on/);
    assert.match(r.stdout, /0 of 4 shape\(s\) in 1 file\(s\) convert to valid WGSL/);
  });

  test('an effect id checks the shape files that effect uses', () => {
    const r = run('impact.hit-spark');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /^impact\.hit-spark draws with shapes\/basic\.ts\n/);
  });

  test('--json prints a report that parses, without the WGSL text', () => {
    const r = run(GOOD, BAD, '--json');
    assert.equal(r.status, 1, r.stderr);
    const report = JSON.parse(r.stdout);
    assert.equal(report.ok, false);
    assert.match(report.converter, /^naga \d/);
    assert.deepEqual(report.files.map((f) => [f.file, f.ok]), [[GOOD, true], [BAD, false]]);
    assert.ok(!r.stdout.includes('@fragment'));
    assert.equal(report.files[1].shapes.find((s) => s.name === 'fx-portable-nan').problem.reason, 'isnan');
  });

  test('--out writes one .wgsl file for each program that converts', () => {
    const dir = join(REPO, '.preview', 'portable-test', `out-${process.pid}`);
    try {
      const r = run(GOOD, '--out', dir);
      assert.equal(r.status, 0, r.stdout + r.stderr);
      const names = readdirSync(dir).sort();
      assert.deepEqual(names, ['shape-fx-portable-good-VFX_MULTIPLY.wgsl', 'shape-fx-portable-good-VFX_SCREEN.wgsl', 'shape-fx-portable-good.wgsl', 'shape-fx-portable-warp-warp.wgsl']);
      assert.ok(readFileSync(join(dir, 'shape-fx-portable-good.wgsl'), 'utf8').startsWith(WGSL_HEADER));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('an unknown effect, a missing file and a misused flag: exit code 2', () => {
    for (const args of [['nope.nope'], ['shapes/no-such-file.ts'], ['--branches', 'impact.hit-spark'], ['--out']]) {
      const r = run(...args);
      assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`);
    }
  });
});

describe('reading git\'s own formats', () => {
  test('cat-file --batch: objects in order, and null for a name git does not have', () => {
    const out = Buffer.concat([Buffer.from('aaaa tree 3\n'), Buffer.from([1, 10, 3]), Buffer.from('\nmain:shapes missing\nbbbb blob 5\nhello\n')]);
    const got = readBatch(out);
    assert.deepEqual(got.map((e) => e && e.type), ['tree', null, 'blob']);
    assert.deepEqual([...got[0].body], [1, 10, 3]);
    assert.equal(got[2].body.toString('utf8'), 'hello');
  });

  test('a tree object: mode, name and id of each entry', () => {
    const id = (n) => Buffer.alloc(20, n);
    const body = Buffer.concat([Buffer.from('100644 basic.ts\0'), id(0xab), Buffer.from('40000 more\0'), id(0x01)]);
    assert.deepEqual(readTree(body), [{ mode: '100644', name: 'basic.ts', sha: 'ab'.repeat(20) }, { mode: '40000', name: 'more', sha: '01'.repeat(20) }]);
  });
});

describe('the survey of branches', { skip }, () => {
  // A throwaway repository under .preview, with a main branch and four effect branches. Its git reads an empty file
  // in place of the machine's configuration, so the test behaves the same everywhere.
  const root = join(REPO, '.preview', 'portable-test', `repo-${process.pid}`);
  const config = `${root}.gitconfig`;
  const env = { ...process.env, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'fixture@example.invalid', GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'fixture@example.invalid' };
  const g = (...args) => {
    const r = spawnSync('git', args, { cwd: root, env, encoding: 'utf8', windowsHide: true });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr || r.error}`);
  };
  const shape = (name, body) => `import { defineShape } from '../core/define.ts';\nexport const s = defineShape({ name: '${name}', about: 'A fixture shape.', params: { r: 0.5 }, glsl: \`vec4 shape(vec2 uv) {\n  ${body}\n}\` });\n`;
  const put = (file, text) => writeFileSync(join(root, 'shapes', file), text);
  const hasGit = spawnSync('git', ['--version'], { windowsHide: true }).status === 0;
  let survey;

  before(async () => {
    if (!hasGit) return;
    rmSync(root, { recursive: true, force: true });
    mkdirSync(join(root, 'shapes'), { recursive: true });
    writeFileSync(config, '');
    g('init', '-q', '-b', 'main');
    put('base.ts', shape('base', 'return vec4(c0, fill(length(uv) - p_r));'));
    g('add', '.');
    g('commit', '-q', '-m', 'base');
    g('branch', 'effect/gamma.nothing');
    g('checkout', '-q', '-b', 'effect/alpha.good');
    put('alpha.ts', shape('alpha', 'return vec4(c1, stroke(length(uv) - p_r, 0.05));'));
    g('add', '.');
    g('commit', '-q', '-m', 'alpha');
    g('checkout', '-q', '-b', 'effect/beta.bad', 'main');
    put('beta.ts', shape('beta', 'float k = 1.0 / (length(uv) - p_r);\n  if (isnan(k)) k = 0.0;\n  return vec4(c0, k);'));
    g('add', '.');
    g('commit', '-q', '-m', 'beta');
    g('checkout', '-q', '-b', 'effect/delta.changed', 'main');
    put('base.ts', shape('base', 'return vec4(c2, fill(length(uv) - p_r * 0.5));'));
    g('add', '.');
    g('commit', '-q', '-m', 'delta');
    g('checkout', '-q', '-b', 'other/not-an-effect', 'main');
    put('other.ts', shape('other', 'return vec4(c0, 1.0);'));
    g('add', '.');
    g('commit', '-q', '-m', 'other');
    g('checkout', '-q', 'main');
    survey = await surveyBranches({ cwd: root, base: 'main', scratch: join(root, 'scratch') });
  });
  after(() => {
    rmSync(root, { recursive: true, force: true });
    rmSync(config, { force: true });
    try {
      if (readdirSync(join(REPO, '.preview', 'portable-test')).length === 0) rmSync(join(REPO, '.preview', 'portable-test'), { recursive: true, force: true });
    } catch {
      // Another test of this file may be using the folder; either way this repository is gone.
    }
  });

  test('only the effect branches are read, and only their own shape files are counted', { skip: hasGit ? false : 'git is not installed' }, () => {
    assert.equal(survey.branches, 4);
    assert.equal(survey.withShapes, 3);
    assert.deepEqual(survey.rows.map((r) => [r.branch, r.files.map((f) => f.file)]), [
      ['effect/alpha.good', ['shapes/alpha.ts']], ['effect/beta.bad', ['shapes/beta.ts']], ['effect/delta.changed', ['shapes/base.ts']],
    ]);
    assert.deepEqual([survey.files, survey.distinct, survey.shapes, survey.converted], [3, 3, 3, 2]);
  });

  test('a shape that does not convert is counted by its reason, with the branch and the line', { skip: hasGit ? false : 'git is not installed' }, () => {
    assert.deepEqual(survey.reasons.map((r) => [r.reason, r.count]), [['isnan', 1]]);
    assert.match(survey.reasons[0].example, /^effect\/beta\.bad: beta in shapes\/beta\.ts \(line 3 of its GLSL: if \(isnan\(k\)\) k = 0\.0;\): isnan\(\)/);
  });

  test('the folder the shape files were imported from is removed', { skip: hasGit ? false : 'git is not installed' }, () => {
    assert.ok(!readdirSync(root).includes('scratch'));
  });
});
