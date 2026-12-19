// Whether OpenVFX's shaders can be written as WGSL, the shader language of WebGPU. Effects draw with small GLSL
// shapes (shapes/) over shared shader code (core/glsl.ts); a WebGPU renderer needs every one of them as WGSL. This
// file converts a shader exactly as core/glsl.ts assembles it for WebGL2 and says whether valid WGSL came out, and
// why not when it did not. No browser: it runs in Node, in the gate (the `shape-portable` check of tools/check.mjs),
// in `npm test` and behind the command tools/portable.mjs. docs/PORTABILITY.md explains it for authors.
//
// "Converts" means all of this, in order (convert below):
//   1. the mechanical rewrite to the GLSL the converter reads (toVulkanGlsl below: it changes declarations only);
//   2. naga, the shader translator of the wgpu project, reads that GLSL (package naga-wasm, a WebAssembly build);
//   3. naga's validator accepts the module;
//   4. naga writes it as WGSL;
//   5. naga reads its own WGSL back and validates it again, so what is kept is text that parses, not only a module;
//   6. the WGSL calls no function outside the WGSL specification (wgslStrangers below): naga's reader accepts a few
//      of its own, such as inverse(), that browsers refuse. (Its writer spells those out today; this guards the day it does not.)
// What it does not prove is listed in docs/PORTABILITY.md under "What a pass does not prove".
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  fieldVertex, marksFragment, marksVertex, quadVertex, ribbonFragment, ribbonVertex, shapeFragment, textFragment, warpFragment, withDefine,
} from '../../core/glsl.ts';
import { meshFragment, meshVertex } from '../../core/glsl-mesh.ts';
import { ROOT } from './effects.mjs';

/**
 * The level of the gate's `shape-portable` check when a shape does not convert. 'note' reports it and leaves the
 * verdict, the warnings and the gate records as they were. Change this one word to 'fail' to make the gate refuse
 * such an effect: docs/PORTABILITY.md says what else has to change with it.
 */
export const SHAPE_PORTABLE_LEVEL = 'note';

/** The blends a fragment program is built for (BLEND in core/glsl.ts): the usual mix, multiply and screen. */
const BLENDS = [null, 'VFX_MULTIPLY', 'VFX_SCREEN'];

/**
 * Written first in every WGSL module kept. GLSL lets a shader take a derivative (fwidth, dFdx, an implicit texture
 * level) anywhere; WGSL refuses one where control flow depends on a value that differs between fragments, unless
 * the module says this. With it the WGSL behaves as the GLSL does: such a derivative is undefined, not an error.
 * The shared marks shader needs it (it branches on the mark's shape, a flat varying, before fwidth).
 */
export const WGSL_HEADER = 'diagnostic(off, derivative_uniformity);\n';

// ---------------------------------------------------------------- the rewrite

/**
 * The varyings core/glsl.ts declares, in the order of their locations, so a vertex program and a fragment program
 * converted apart still meet. A varying not listed here gets the next location in the order it is declared, so one
 * that the two programs declare in different orders (the sheet varyings of core/flipbook-glsl.ts) must be listed.
 */
const VARYINGS = ['vUV', 'vColor', 'vA', 'vB', 'vR', 'vAdd', 'vfxClipH', 'vSheetPos', 'vSheetCenter', 'vSheetU', 'vSheetV'];

/**
 * Rewrite a WebGL2 shader (GLSL ES 3.00, as core/glsl.ts writes it for the 'gl2' target) into the GLSL naga reads:
 * version 450 with Vulkan's rules. Declarations change; no expression and no statement of a shader's body does, and
 * every line keeps its number, so an error's line is the line of the original. The changes:
 *   - `#version 300 es` becomes `#version 450`, and the `precision` lines go (WGSL has no precisions);
 *   - plain uniforms move into one uniform block in group 0 (Vulkan and WebGPU have no loose uniforms): binding 0
 *     for a vertex program and binding 1 for a fragment program, so the two blocks of one pipeline never share a
 *     binding (a uniform both declare, such as uStyle, is then set in both);
 *   - `uniform sampler2D x` becomes a texture `x_t` and a sampler `x_s` with a binding each, from 2 up, and each use
 *     of `x` becomes `sampler2D(x_t, x_s)`: WGSL keeps the two apart, and naga does not read the combined form;
 *   - `in` and `out` variables get a location: vertex inputs and fragment outputs in order, varyings by name;
 *   - `gl_VertexID` and `gl_InstanceID` become `int(gl_VertexIndex)` and `int(gl_InstanceIndex)`.
 */
export function toVulkanGlsl(source, stage) {
  if (!/^#version 300 es\b/.test(source)) throw new Error('not a "#version 300 es" shader: only the WebGL2 form of core/glsl.ts (target gl2) can be converted');
  let s = source.replace(/^#version 300 es[^\n]*/, '#version 450');
  const members = [];
  const samplers = [];
  let binding = 2;
  s = s.replace(/\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+(\w+)\s*(\[\s*\w+\s*\])?\s*;/g, (all, type, name, size = '') => {
    if (type === 'sampler2D' && size === '') {
      samplers.push(name);
      binding += 2;
      return `layout(set = 0, binding = ${binding - 2}) uniform texture2D ${name}_t; layout(set = 0, binding = ${binding - 1}) uniform sampler ${name}_s;`;
    }
    // Any other sampler or image is left as written: the converter then says what it cannot read.
    if (/sampler|image/.test(type)) return all;
    members.push(`${type} ${name}${size};`);
    return '';
  });
  for (const name of samplers) s = s.replace(new RegExp(`\\b${name}\\b`, 'g'), `sampler2D(${name}_t, ${name}_s)`);
  const next = { in: 0, out: 0 };
  const later = new Map();
  const varying = (name) => {
    const known = VARYINGS.indexOf(name);
    if (known >= 0) return known;
    if (!later.has(name)) later.set(name, VARYINGS.length + later.size);
    return later.get(name);
  };
  // A declaration at the start of a line or after another one; a function's `in` and `out` parameters end in a
  // comma or a bracket, not a semicolon, so they are never taken for one.
  s = s.replace(/(?<=^[ \t]*|[;{}][ \t]*)((?:flat|smooth)\s+)?(in|out)\s+((?:(?:highp|mediump|lowp)\s+)?\w+)\s+(\w+)\s*;/gm, (_all, interpolation = '', way, type, name) => {
    const between = (stage === 'vertex') === (way === 'out');
    const location = between ? varying(name) : next[way]++;
    return `layout(location = ${location}) ${interpolation}${way} ${type} ${name};`;
  });
  const block = members.length > 0 ? `layout(set = 0, binding = ${stage === 'vertex' ? 0 : 1}) uniform VfxUniforms { ${members.join(' ')} };` : '';
  let precisions = 0;
  s = s.replace(/^precision\s+\w+\s+\w+\s*;[^\n]*$/gm, () => (precisions++ === 0 ? block : ''));
  if (precisions === 0 && block !== '') throw new Error('no `precision` line to put the uniform block on: not a shader of core/glsl.ts');
  if (stage === 'vertex') s = s.replace(/\bgl_VertexID\b/g, 'int(gl_VertexIndex)').replace(/\bgl_InstanceID\b/g, 'int(gl_InstanceIndex)');
  return s;
}

// ---------------------------------------------------------------- WGSL's own functions

/** Every built-in function of the WGSL specification. A call to anything else must be a function of the module. */
const WGSL_BUILTINS = new Set(`
  bitcast all any select arrayLength
  abs acos acosh asin asinh atan atanh atan2 ceil clamp cos cosh countLeadingZeros countOneBits countTrailingZeros
  cross degrees determinant distance dot dot4U8Packed dot4I8Packed exp exp2 extractBits faceForward firstLeadingBit
  firstTrailingBit floor fma fract frexp insertBits inverseSqrt ldexp length log log2 max min mix modf normalize pow
  quantizeToF16 radians reflect refract reverseBits round saturate sign sin sinh smoothstep sqrt step tan tanh
  transpose trunc
  dpdx dpdxCoarse dpdxFine dpdy dpdyCoarse dpdyFine fwidth fwidthCoarse fwidthFine
  textureDimensions textureGather textureGatherCompare textureLoad textureNumLayers textureNumLevels
  textureNumSamples textureSample textureSampleBias textureSampleCompare textureSampleCompareLevel textureSampleGrad
  textureSampleLevel textureSampleBaseClampToEdge textureStore
  atomicLoad atomicStore atomicAdd atomicSub atomicMax atomicMin atomicAnd atomicOr atomicXor atomicExchange
  atomicCompareExchangeWeak
  pack4x8snorm pack4x8unorm pack4xI8 pack4xU8 pack4xI8Clamp pack4xU8Clamp pack2x16snorm pack2x16unorm pack2x16float
  unpack4x8snorm unpack4x8unorm unpack4xI8 unpack4xU8 unpack2x16snorm unpack2x16unorm unpack2x16float
  storageBarrier workgroupBarrier textureBarrier workgroupUniformLoad
`.split(/\s+/).filter(Boolean));

/** Words that come before a bracket in WGSL without being a call: statements, and the types values are built from. */
const WGSL_NOT_CALLS = new Set(`
  if else while for loop switch case return fn continuing break default
  bool f16 f32 i32 u32 array atomic ptr
  vec2 vec3 vec4 vec2f vec3f vec4f vec2i vec3i vec4i vec2u vec3u vec4u vec2h vec3h vec4h
  mat2x2 mat2x3 mat2x4 mat3x2 mat3x3 mat3x4 mat4x2 mat4x3 mat4x4
  mat2x2f mat2x3f mat2x4f mat3x2f mat3x3f mat3x4f mat4x2f mat4x3f mat4x4f
  mat2x2h mat2x3h mat2x4h mat3x2h mat3x3h mat3x4h mat4x2h mat4x3h mat4x4h
`.split(/\s+/).filter(Boolean));

/**
 * The functions a WGSL module calls that are neither its own nor in the WGSL specification, sorted. naga reads a few
 * functions of its own in WGSL (inverse() is one), so its reading a module back does not show that a browser will.
 * Its writer does not use them today (it writes a GLSL inverse() out as a function of the module).
 */
export function wgslStrangers(wgsl) {
  const own = new Set();
  for (const m of wgsl.matchAll(/\b(?:fn|struct|alias)\s+([A-Za-z_]\w*)/g)) own.add(m[1]);
  const strangers = new Set();
  // A name, an optional type list in angle brackets, then an opening bracket; attributes (@location(0)) are not calls.
  for (const m of wgsl.matchAll(/(?<![@\w.])([A-Za-z_]\w*)\s*(?:<[^()<>;]*(?:<[^()<>;]*>[^()<>;]*)*>)?\s*\(/g)) {
    const name = m[1];
    if (!own.has(name) && !WGSL_BUILTINS.has(name) && !WGSL_NOT_CALLS.has(name) && name !== 'diagnostic') strangers.add(name);
  }
  return [...strangers].sort();
}

// ---------------------------------------------------------------- converting one program

let loading;
/**
 * The converter, loaded once: { ok: true, naga, version } or { ok: false, why }. It is a development dependency, so a
 * game that copied effects in never has it, and a checkout without `npm install` is told so instead of crashing.
 */
export function converter() {
  loading ??= import('naga-wasm').then(
    (naga) => ({ ok: true, naga, version: String(naga.nagaVersion) }),
    (error) => ({ ok: false, why: `the converter (the package naga-wasm) could not be loaded: run npm install (${String(error instanceof Error ? error.message : error).split('\n')[0]})` }),
  );
  return loading;
}

/**
 * What a known refusal means for whoever wrote the GLSL. `find` is the GLSL that causes it, used to name the line
 * when the converter gives none (it refuses these while writing WGSL, after the lines are gone).
 */
const REASONS = [
  { match: /Unsupported relational function: IsNan/, reason: 'isnan', find: /\bisnan\s*\(/, says: 'isnan(): WGSL has no test for not-a-number. Keep the value finite instead: guard the division or the square root that could make one' },
  { match: /Unsupported relational function: IsInf/, reason: 'isinf', find: /\bisinf\s*\(/, says: 'isinf(): WGSL has no test for infinity. Keep the value finite instead: guard the division that could make one' },
  { match: /fall-through switch case/, reason: 'switch-fall-through', find: /\bswitch\s*\(/, says: 'a switch case that runs on into the next one: WGSL has no fall-through. End every case with break, or write the cases as if and else' },
  { match: /Unsupported math function: Outer/, reason: 'outer-product', find: /\bouterProduct\s*\(/, says: 'outerProduct(): WGSL has no outer product. Build the matrix from its columns: mat2(a * b.x, a * b.y)' },
  { match: /Unknown function 'modf'/, reason: 'modf', find: /\bmodf\s*\(/, says: 'modf(x, whole): the converter does not read it, and WGSL spells it another way. Write floor(x) and fract(x), or trunc(x) and x - trunc(x) for negative numbers' },
  { match: /Unknown function '(\w+)'/, reason: 'unknown-function', says: (m) => `${m[1]}(): the converter knows no such GLSL function` },
  { match: /Unknown variable: (\w+)/, reason: 'unknown-name', says: (m) => `"${m[1]}" is not declared: this is not valid GLSL either` },
  { match: /Not implemented: variable qualifier/, reason: 'sampler-kind', find: /\buniform\s+\w*(?:sampler|image)\w*/, says: 'a sampler or image other than a plain sampler2D: the rewrite to WGSL handles sampler2D only' },
];
const firstLine = (text) => String(text).split('\n')[0].replace(/^error: /, '').trim();

/** A refusal as { step, reason, message, raw, line, column } with `line` in the converted source when one is known. */
function problemOf(step, error, source) {
  const raw = String(error?.formatted ?? error?.message ?? error);
  const head = firstLine(raw);
  const at = /\b(?:glsl|wgsl):(\d+):(\d+)/.exec(raw);
  let line = at && step === 'read' ? Number(at[1]) : 0;
  const column = at && step === 'read' ? Number(at[2]) : 0;
  let reason = step === 'read' ? 'glsl-not-read' : step === 'validate' ? 'module-invalid' : step === 'write' ? 'wgsl-not-written' : 'wgsl-not-valid';
  let message = head;
  for (const r of REASONS) {
    const m = r.match.exec(raw);
    if (!m) continue;
    reason = r.reason;
    message = `${typeof r.says === 'function' ? r.says(m) : r.says} (the converter: ${head})`;
    if (line === 0 && r.find) line = lineOf(source, r.find);
    break;
  }
  return { step, reason, message, raw, line, column };
}

/** The 1-based number of the first line of `source` that `pattern` matches outside a comment, or 0. */
function lineOf(source, pattern) {
  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i += 1) if (pattern.test((lines[i] ?? '').replace(/\/\/.*$/, ''))) return i + 1;
  return 0;
}

const cache = new Map();

/**
 * Convert one program: `source` as core/glsl.ts assembles it for the gl2 target, `stage` 'vertex' or 'fragment'.
 * Returns { ok: true, wgsl } or { ok: false, problem }; see the top of this file for what a pass means. With no
 * converter installed it returns { ok: false, skipped: true, problem }.
 */
export async function convert(source, stage) {
  const key = createHash('sha256').update(`${stage}\n${source}`).digest('hex');
  const hit = cache.get(key);
  if (hit) return hit;
  const result = await convertNow(source, stage);
  cache.set(key, result);
  return result;
}

async function convertNow(source, stage) {
  const loaded = await converter();
  if (!loaded.ok) return { ok: false, skipped: true, problem: { step: 'load', reason: 'no-converter', message: loaded.why, raw: loaded.why, line: 0, column: 0 } };
  const { naga } = loaded;
  let glsl;
  try {
    glsl = toVulkanGlsl(source, stage);
  } catch (error) {
    return { ok: false, problem: problemOf('rewrite', error, source) };
  }
  let step = 'read';
  let module = null;
  let info = null;
  let again = null;
  try {
    module = naga.parseGlsl(glsl, { stage });
    step = 'validate';
    info = naga.validate(module);
    step = 'write';
    const body = naga.writeWgsl(module, info);
    step = 'read-back';
    const wgsl = WGSL_HEADER + body;
    again = naga.parseWgsl(wgsl);
    naga.validate(again).free();
    const strangers = wgslStrangers(body);
    if (strangers.length > 0) {
      const message = `${strangers.join('(), ')}(): the converter wrote a call to it, and it is not a function of the WGSL specification, so browsers refuse the module`;
      return { ok: false, problem: { step: 'strict', reason: 'not-wgsl', message, raw: `not WGSL: ${strangers.join(', ')}`, line: 0, column: 0 } };
    }
    return { ok: true, wgsl };
  } catch (error) {
    // Anything but the converter's own refusal (a NagaError has a `kind`) is a fault of this tool: let it be seen.
    if (!error || typeof error !== 'object' || !('kind' in error)) throw error;
    return { ok: false, problem: problemOf(step, error, source) };
  } finally {
    again?.free();
    info?.free();
    module?.free();
  }
}

// ---------------------------------------------------------------- the programs of the core and of a shape

/** The shared programs of core/glsl.ts, for the gl2 target: every vertex program, and every fragment program per blend. */
export function sharedPrograms() {
  const out = [
    { name: 'fieldVertex', stage: 'vertex', source: fieldVertex('gl2') },
    { name: 'meshVertex', stage: 'vertex', source: meshVertex('gl2') },
    { name: 'marksVertex', stage: 'vertex', source: marksVertex('gl2') },
    { name: 'ribbonVertex', stage: 'vertex', source: ribbonVertex('gl2') },
    { name: 'quadVertex', stage: 'vertex', source: quadVertex('gl2') },
  ];
  for (const [name, make] of [['meshFragment', meshFragment], ['marksFragment', marksFragment], ['ribbonFragment', ribbonFragment], ['textFragment', textFragment]]) {
    for (const blend of BLENDS) out.push({ name: blend ? `${name} ${blend}` : name, stage: 'fragment', source: withDefine(make('gl2'), blend) });
  }
  return out;
}

/** The fragment programs a shape is drawn with: one per blend, or the one warp program (a warp is never blended). */
export function shapePrograms(def) {
  if (def.warp === true) return [{ name: `${def.name} (warp)`, stage: 'fragment', source: warpFragment(def) }];
  return BLENDS.map((blend) => ({ name: blend ? `${def.name} ${blend}` : def.name, stage: 'fragment', source: withDefine(shapeFragment('gl2', def), blend) }));
}

/** Convert the shared programs. Returns [{ name, stage, ok, wgsl?, problem? }]. */
export async function checkShared() {
  const out = [];
  for (const p of sharedPrograms()) out.push({ name: p.name, stage: p.stage, ...(await convert(p.source, p.stage)) });
  return out;
}

/**
 * Convert one shape. Returns { name, warp, ok, programs: [{ name, ok, wgsl? }], problem?, where?, text? }. `where` says
 * where the first problem is in words an author can use ("line 3 of its GLSL"), and `text` is that line.
 */
export async function checkShape(def) {
  const programs = [];
  let problem = null;
  let where = '';
  let text = '';
  let skipped = false;
  for (const p of shapePrograms(def)) {
    const r = await convert(p.source, p.stage);
    programs.push({ name: p.name, ok: r.ok, ...(r.ok ? { wgsl: r.wgsl } : {}) });
    if (r.ok || problem) continue;
    problem = r.problem;
    skipped = r.skipped === true;
    if (problem.line > 0) {
      const lines = p.source.split('\n');
      text = (lines[problem.line - 1] ?? '').trim();
      // The shape's own GLSL sits whole inside the program, so its first line there gives every other line's place.
      const start = p.source.indexOf(def.glsl);
      const first = start < 0 ? 0 : p.source.slice(0, start).split('\n').length;
      const own = problem.line - first + 1;
      where = start >= 0 && own >= 1 && own <= def.glsl.split('\n').length ? `line ${own} of its GLSL` : 'in the shared shader code around it (core/glsl.ts)';
    }
  }
  return { name: def.name, warp: def.warp === true, ok: problem === null, ...(skipped ? { skipped } : {}), programs, ...(problem ? { problem, where, text } : {}) };
}

const isShape = (v) => typeof v === 'object' && v !== null && typeof v.name === 'string' && typeof v.glsl === 'string' && typeof v.params === 'object' && v.params !== null;

/**
 * Every shape a module file exports, converted: { file, ok, shapes: [checkShape result + { export }], problem? }.
 * `path` is the file to import; `file` is the name to report it by (default: the path). A file that cannot be
 * imported is reported, not thrown.
 */
export async function checkShapeModule(path, file = path) {
  let exported;
  try {
    exported = await import(pathToFileURL(path).href);
  } catch (error) {
    return { file, ok: false, shapes: [], problem: `could not be imported: ${firstLine(error instanceof Error ? error.message : error)}` };
  }
  const shapes = [];
  for (const [name, value] of Object.entries(exported)) if (isShape(value)) shapes.push({ export: name, ...(await checkShape(value)) });
  return { file, ok: shapes.every((s) => s.ok), shapes };
}

/** As checkShapeModule, for a shape file of this repository: `file` is relative to its root, such as shapes/basic.ts. */
export const checkShapeFile = (file) => checkShapeModule(join(ROOT, file), file);

/** One failed shape in a sentence: which, where, the line, and why. */
export function sayProblem(shape, file) {
  const at = shape.where ? ` (${shape.where}${shape.text ? `: ${shape.text.length > 90 ? `${shape.text.slice(0, 87)}...` : shape.text}` : ''})` : '';
  return `${shape.name} in ${file}${at}: ${shape.problem.message}`;
}

/**
 * The gate's check: do the shape files an effect uses (the list tools/lib/scan.mjs gives) convert to WGSL? One check
 * object, as tools/check.mjs holds them. A shape that does not convert is reported at SHAPE_PORTABLE_LEVEL.
 */
export async function shapePortable(files) {
  const id = 'shape-portable';
  if (files.length === 0) return { id, ok: true, level: 'pass', detail: 'it draws with no shape files, so there is no GLSL of its own to write as WGSL, the shader language of WebGPU' };
  const results = [];
  for (const file of files) results.push(await checkShapeFile(file));
  const shapes = results.flatMap((r) => r.shapes.map((s) => ({ ...s, file: r.file })));
  const unread = results.filter((r) => r.problem);
  if (shapes.some((s) => s.skipped)) {
    return { id, ok: false, level: 'note', detail: `not checked: ${shapes.find((s) => s.skipped).problem.message}` };
  }
  const bad = shapes.filter((s) => !s.ok);
  const programs = shapes.reduce((n, s) => n + s.programs.length, 0);
  if (bad.length === 0 && unread.length === 0) {
    return { id, ok: true, level: 'pass', detail: `every shape in ${files.join(', ')} converts to valid WGSL, the shader language of WebGPU (${shapes.length} shape(s), ${programs} program(s) with their blends)` };
  }
  const said = [...unread.map((r) => `${r.file} ${r.problem}`), ...bad.slice(0, 4).map((s) => sayProblem(s, s.file))];
  const more = bad.length > 4 ? `; and ${bad.length - 4} more` : '';
  const effect = SHAPE_PORTABLE_LEVEL === 'fail' ? '' : ' This does not fail the gate yet.';
  return {
    id, ok: false, level: SHAPE_PORTABLE_LEVEL,
    detail: `${bad.length + unread.length} of ${shapes.length + unread.length} shape(s) cannot be written as WGSL, the shader language of WebGPU, so a WebGPU renderer could not draw them: ${said.join('; ')}${more}.${effect} See docs/PORTABILITY.md, and run node tools/portable.mjs on the effect for every one`,
  };
}

// ---------------------------------------------------------------- a survey of branches, read through git

/** Run git in `cwd` and return its output as bytes. Throws with git's own words when it fails. */
function git(cwd, args, input) {
  const r = spawnSync('git', args, { cwd, input, maxBuffer: 1 << 28, windowsHide: true });
  if (r.error) throw new Error(`git could not be run: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${firstLine(r.stderr.toString('utf8')) || `exit code ${r.status}`}`);
  return r.stdout;
}

/**
 * What `git cat-file --batch` printed, one entry per name asked for, in order: { type, body }, or null where git
 * said the name is missing (a branch with no shapes folder).
 */
export function readBatch(out) {
  const entries = [];
  let at = 0;
  while (at < out.length) {
    const end = out.indexOf(10, at);
    if (end < 0) break;
    const head = out.subarray(at, end).toString('utf8');
    at = end + 1;
    const m = /^[0-9a-f]+ (\w+) (\d+)$/.exec(head);
    if (!m) {
      entries.push(null);
      continue;
    }
    const size = Number(m[2]);
    entries.push({ type: m[1], body: out.subarray(at, at + size) });
    at += size + 1;
  }
  return entries;
}

/** The entries of a tree object as git stores it: [{ mode, name, sha }]. `bytes` is the length of an object id. */
export function readTree(body, bytes = 20) {
  const entries = [];
  let at = 0;
  while (at < body.length) {
    const space = body.indexOf(32, at);
    const nul = body.indexOf(0, space);
    if (space < 0 || nul < 0) break;
    entries.push({ mode: body.subarray(at, space).toString('utf8'), name: body.subarray(space + 1, nul).toString('utf8'), sha: body.subarray(nul + 1, nul + 1 + bytes).toString('hex') });
    at = nul + 1 + bytes;
  }
  return entries;
}

/**
 * A survey of work in flight: for every local branch under `prefix`, the shape files it adds or changes, and whether
 * each converts. Everything is read through git, in four git calls however many branches there are; no other
 * worktree is opened. A shape file is a branch's own when its content was never in the history of `base` (so a
 * branch that merely started from an older commit shows nothing). To assemble a shape its file has to be imported,
 * so each branch's shapes folder is written to a throwaway folder under `scratch`, beside stand-ins for the core
 * files it imports, and removed afterwards.
 *
 * Returns { base, branches, withShapes, files, distinct, shapes, converted, rows, reasons }: `rows` is one entry
 * per branch that has shape files of its own, { branch, files: [checkShapeModule result + { blob }] }; `reasons`
 * counts the shapes that do not convert by reason, commonest first.
 */
export async function surveyBranches({ cwd = ROOT, prefix = 'refs/heads/effect/', base = 'HEAD', scratch = join(ROOT, '.preview', 'portable', 'branches'), core = join(ROOT, 'core') } = {}) {
  const text = (args, input) => git(cwd, args, input).toString('utf8');
  const baseSha = text(['rev-parse', base]).trim();
  const refs = text(['for-each-ref', '--format=%(refname:short) %(objectname)', prefix]).split('\n').filter(Boolean).map((line) => {
    const cut = line.lastIndexOf(' ');
    return { branch: line.slice(0, cut), sha: line.slice(cut + 1) };
  });
  // Every content a shape file ever had on the way to the base: those are the base's, whichever branch still has them.
  const known = new Set();
  for (const m of text(['log', '--format=', '--raw', '--no-abbrev', '-m', baseSha, '--', 'shapes/']).matchAll(/^:\d+ \d+ ([0-9a-f]+) ([0-9a-f]+) /gm)) {
    known.add(m[1]);
    known.add(m[2]);
  }
  const trees = refs.length === 0 ? [] : readBatch(git(cwd, ['cat-file', '--batch'], refs.map((r) => `${r.sha}:shapes\n`).join('')));
  const bytes = baseSha.length / 2;
  const wanted = [];
  for (const [i, ref] of refs.entries()) {
    const tree = trees[i];
    ref.entries = tree && tree.type === 'tree' ? readTree(tree.body, bytes).filter((e) => e.mode.startsWith('100') && e.name.endsWith('.ts') && !e.name.endsWith('.test.ts')) : [];
    ref.own = ref.entries.filter((e) => !known.has(e.sha));
    if (ref.own.length > 0) wanted.push(...ref.entries.map((e) => e.sha));
  }
  const shas = [...new Set(wanted)];
  const blobs = new Map();
  if (shas.length > 0) {
    const got = readBatch(git(cwd, ['cat-file', '--batch'], shas.map((s) => `${s}\n`).join('')));
    shas.forEach((sha, i) => blobs.set(sha, got[i] ? got[i].body : Buffer.alloc(0)));
  }
  rmSync(scratch, { recursive: true, force: true });
  const rows = [];
  const seen = new Map();
  const reasons = new Map();
  const distinct = new Set();
  let files = 0;
  let shapes = 0;
  let converted = 0;
  try {
    for (const ref of refs) {
      if (ref.own.length === 0) continue;
      // One folder per set of shape files: branches that hold the same files are imported once.
      const key = createHash('sha256').update(ref.entries.map((e) => `${e.name} ${e.sha}\n`).join('')).digest('hex').slice(0, 16);
      const dir = join(scratch, key);
      if (!existsSync(dir)) {
        mkdirSync(join(dir, 'shapes'), { recursive: true });
        mkdirSync(join(dir, 'core'), { recursive: true });
        const cores = new Set();
        for (const e of ref.entries) {
          const body = blobs.get(e.sha) ?? Buffer.alloc(0);
          writeFileSync(join(dir, 'shapes', e.name), body);
          for (const m of body.toString('utf8').matchAll(/from\s+['"]\.\.\/core\/([a-z]+\.ts)['"]/g)) cores.add(m[1]);
        }
        // The core is the base's, as it will be once the branch is merged: a stand-in passes each import on to it.
        const to = relative(join(dir, 'core'), core).replaceAll('\\', '/');
        for (const name of cores) if (existsSync(join(core, name))) writeFileSync(join(dir, 'core', name), `export * from '${to}/${name}';\n`);
      }
      const row = { branch: ref.branch, files: [] };
      for (const e of ref.own) {
        const file = `shapes/${e.name}`;
        const id = `${key}/${e.name}`;
        if (!seen.has(id)) seen.set(id, await checkShapeModule(join(dir, 'shapes', e.name), file));
        const result = { ...seen.get(id), blob: e.sha };
        row.files.push(result);
        files += 1;
        distinct.add(e.sha);
        shapes += result.shapes.length;
        converted += result.shapes.filter((s) => s.ok).length;
        if (result.problem) reasons.set('not-imported', { reason: 'not-imported', count: (reasons.get('not-imported')?.count ?? 0) + 1, example: `${ref.branch} ${file} ${result.problem}` });
        for (const s of result.shapes.filter((x) => !x.ok)) {
          const r = s.problem.reason;
          reasons.set(r, { reason: r, count: (reasons.get(r)?.count ?? 0) + 1, example: reasons.get(r)?.example ?? `${ref.branch}: ${sayProblem(s, file)}` });
        }
      }
      rows.push(row);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  return {
    base: baseSha, branches: refs.length, withShapes: rows.length, files, distinct: distinct.size, shapes, converted, rows,
    reasons: [...reasons.values()].sort((a, b) => b.count - a.count || (a.reason < b.reason ? -1 : 1)),
  };
}
