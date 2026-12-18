#!/usr/bin/env node
// Whether OpenVFX's shaders can be written as WGSL, the shader language of WebGPU, so a WebGPU renderer could draw
// them. It converts each shader as core/glsl.ts assembles it and says which convert, and why the others do not.
//   node tools/portable.mjs                      the shared shaders of core/glsl.ts and every shape file in shapes/
//   node tools/portable.mjs impact.hit-spark     the shape files that effect uses (several ids may be given)
//   node tools/portable.mjs shapes/bolt.ts       one shape file, by its path from the repository root
//   node tools/portable.mjs --branches           a survey of work in flight: the shape files each local branch
//                                                effect/* adds or changes, read through git; no worktree is opened
//   options: --json      print the full report as JSON
//            --out dir   also write the WGSL of every program that converts into dir, one .wgsl file each
//            --browser   a second opinion: also compile the WGSL in headless Chrome's or Edge's own WebGPU, and
//                        build a render pipeline from each fragment program and its vertex program. It needs a
//                        machine whose browser has a WebGPU adapter (a GPU); elsewhere it says it was not checked
// Exit code 0 when everything asked about converts, 1 when something does not, 2 on a usage error or when the
// converter is not installed. See docs/PORTABILITY.md. The gate runs the same conversion as its `shape-portable`
// check (tools/check.mjs), which reports and does not fail.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT, fileOfEffect } from './lib/effects.mjs';
import { checkShapeFile, checkShared, converter, sayProblem, surveyBranches } from './lib/portable.mjs';
import { parseArgs } from './render.mjs';

const USAGE = 'Usage: node tools/portable.mjs [<effect id> | <shape file>]... | --branches  [--json] [--out dir] [--browser]';

/** A report without the WGSL text, which --out writes to files instead. */
const lean = (value) => JSON.parse(JSON.stringify(value, (key, v) => (key === 'wgsl' || key === 'raw' ? undefined : v)));

/** Write the WGSL of every converted program into `dir`. Returns how many files were written. */
function writeWgsl(dir, shared, files) {
  mkdirSync(dir, { recursive: true });
  let n = 0;
  const put = (name, wgsl) => {
    writeFileSync(join(dir, `${name.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/-+$/, '')}.wgsl`), wgsl);
    n += 1;
  };
  for (const p of shared) if (p.ok) put(`shared-${p.name}`, p.wgsl);
  for (const f of files) for (const s of f.shapes) for (const p of s.programs) if (p.ok) put(`shape-${p.name}`, p.wgsl);
  return n;
}

/**
 * The second opinion: the browser's own WGSL compiler. `shared` is what checkShared returned and `programs` the
 * converted fragment programs of shapes, [{ name, wgsl }]. Every fragment program is compiled, then built into a
 * render pipeline with its vertex program, which also checks that the two agree on every varying. Headless, on a
 * page answered here (WebGPU exists only on a secure page), with no network. Returns { available: false, why } on
 * a machine with no WebGPU adapter, else { available: true, total, failed: [{ name, step, errors }] }.
 */
async function browserCheck(shared, programs) {
  const vertex = Object.fromEntries(shared.filter((p) => p.ok && p.stage === 'vertex').map((p) => [p.name, p.wgsl]));
  const jobs = [
    ...shared.filter((p) => p.ok && p.stage === 'fragment').map((p) => ({ name: p.name, wgsl: p.wgsl, vertex: p.name.startsWith('mesh') ? 'meshVertex' : p.name.startsWith('marks') ? 'marksVertex' : p.name.startsWith('ribbon') ? 'ribbonVertex' : 'quadVertex' })),
    ...programs.map((p) => ({ name: p.name, wgsl: p.wgsl, vertex: 'quadVertex' })),
  ];
  const { chromium } = await import('playwright-core');
  const { findBrowser } = await import('./lib/browser.mjs');
  const gpu = process.platform === 'win32' ? 'd3d11' : process.platform === 'darwin' ? 'metal' : 'gl';
  // OPENVFX_SOFTWARE=1 (a machine with no GPU, as CI is) keeps the browser off the GPU, as every other tool does.
  const how = process.env.OPENVFX_SOFTWARE === '1' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', `--use-angle=${gpu}`];
  const browser = await chromium.launch({ executablePath: findBrowser(), headless: true, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', ...how] });
  try {
    const page = await browser.newPage();
    await page.route('https://portable.invalid/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>WGSL</title>' }));
    await page.goto('https://portable.invalid/');
    return await page.evaluate(async ([vertexCode, list]) => {
      const adapter = navigator.gpu ? await navigator.gpu.requestAdapter() : null;
      if (!adapter) return { available: false, why: navigator.gpu ? 'this browser found no WebGPU adapter on this machine' : 'this browser has no WebGPU' };
      const device = await adapter.requestDevice();
      const compile = async (code) => {
        const module = device.createShaderModule({ code });
        const info = await module.getCompilationInfo();
        return { module, errors: info.messages.filter((m) => m.type === 'error').map((m) => `line ${m.lineNum}: ${m.message}`) };
      };
      const failed = [];
      const vertex = {};
      for (const [name, code] of Object.entries(vertexCode)) {
        const made = await compile(code);
        if (made.errors.length > 0) failed.push({ name, step: 'compile', errors: made.errors.slice(0, 3) });
        // One buffer holding every input of the entry point, each four floats, as core/glsl.ts declares them.
        const inputs = /@vertex\s*fn main\((.*?)\)\s*->/s.exec(code)?.[1] ?? '';
        const slots = [...inputs.matchAll(/@location\((\d+)\)/g)].map((m) => Number(m[1]));
        vertex[name] = { module: made.module, buffers: slots.length === 0 ? [] : [{ arrayStride: 16 * slots.length, attributes: slots.map((slot, i) => ({ shaderLocation: slot, offset: 16 * i, format: 'float32x4' })) }] };
      }
      for (const job of list) {
        const made = await compile(job.wgsl);
        if (made.errors.length > 0) {
          failed.push({ name: job.name, step: 'compile', errors: made.errors.slice(0, 3) });
          continue;
        }
        const with_ = vertex[job.vertex];
        if (!with_) continue;
        device.pushErrorScope('validation');
        device.createRenderPipeline({
          layout: 'auto', vertex: { module: with_.module, entryPoint: 'main', buffers: with_.buffers },
          fragment: { module: made.module, entryPoint: 'main', targets: [{ format: 'bgra8unorm' }] }, primitive: { topology: 'triangle-list' },
        });
        const error = await device.popErrorScope();
        if (error) failed.push({ name: job.name, step: 'pipeline', errors: [String(error.message).split('\n')[0]] });
      }
      return { available: true, total: list.length + Object.keys(vertexCode).length, failed };
    }, [vertex, jobs]);
  } finally {
    await browser.close();
  }
}

/** Print what the browser said, and return whether it found nothing wrong (true too when it could not check). */
function printBrowser(b, json) {
  if (json) return !b.available || b.failed.length === 0;
  if (!b.available) console.log(`The browser's own WebGPU: not checked, ${b.why}.`);
  else if (b.failed.length === 0) console.log(`The browser's own WebGPU: all ${b.total} programs compile, and every fragment program builds a pipeline with its vertex program.`);
  else {
    console.log(`The browser's own WebGPU refuses ${b.failed.length} of ${b.total} programs that the converter passed:`);
    for (const f of b.failed.slice(0, 20)) console.log(`  FAIL  ${f.name} (${f.step}): ${f.errors.join(' | ')}`);
    if (b.failed.length > 20) console.log(`  and ${b.failed.length - 20} more`);
  }
  return !b.available || b.failed.length === 0;
}

function printFiles(files) {
  for (const f of files) {
    console.log(f.file);
    if (f.problem) console.log(`  FAIL  ${f.problem}`);
    else if (f.shapes.length === 0) console.log('  (it exports no shape)');
    for (const s of f.shapes) console.log(s.ok ? `  ok    ${s.name}${s.warp ? ' (warp)' : ''}` : `  FAIL  ${sayProblem(s, f.file).replace(` in ${f.file}`, '')}`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const loaded = await converter();
  if (!loaded.ok) {
    console.error(loaded.why);
    return 2;
  }
  if (args.out !== undefined && typeof args.out !== 'string') {
    console.error(`--out needs a folder.\n${USAGE}`);
    return 2;
  }

  if (args.branches) {
    if (args._.length > 0 || args.branches !== true) {
      console.error(`--branches takes no effect ids or shape files.\n${USAGE}`);
      return 2;
    }
    const s = await surveyBranches();
    const seen = args.browser
      ? await browserCheck(await checkShared(), s.rows.flatMap((row) => row.files.flatMap((f) => f.shapes.flatMap((shape) => shape.programs.filter((p) => p.ok).map((p) => ({ name: `${row.branch} ${f.file} ${p.name}`, wgsl: p.wgsl }))))))
      : null;
    if (args.json) console.log(JSON.stringify({ converter: `naga ${loaded.version}`, ...lean(s), ...(seen ? { browser: seen } : {}) }, null, 2));
    else {
      for (const row of s.rows) {
        console.log(row.branch);
        for (const f of row.files) {
          if (f.problem) console.log(`  FAIL  ${f.file} ${f.problem}`);
          for (const shape of f.shapes) console.log(shape.ok ? `  ok    ${f.file} ${shape.name}${shape.warp ? ' (warp)' : ''}` : `  FAIL  ${sayProblem(shape, f.file)}`);
        }
      }
      console.log(`\n${s.branches} branch(es) effect/*, read through git against ${s.base.slice(0, 7)}: ${s.withShapes} add or change shape files.`);
      console.log(`${s.files} shape file(s) of their own (${s.distinct} distinct by content) holding ${s.shapes} shape(s): ${s.converted} convert to valid WGSL, ${s.shapes - s.converted} do not (naga ${loaded.version}).`);
      if (s.reasons.length > 0) {
        console.log('Why, commonest first:');
        for (const r of s.reasons) console.log(`  ${String(r.count).padStart(4)}  ${r.reason}   for example ${r.example}`);
      }
    }
    const agreed = seen ? printBrowser(seen, args.json === true) : true;
    return agreed && s.shapes === s.converted && !s.rows.some((row) => row.files.some((f) => f.problem)) ? 0 : 1;
  }

  // What was asked about: everything, or the shape files of the effects and the shape files named.
  const everything = args._.length === 0;
  const wanted = [];
  if (everything) {
    for (const name of readdirSync(join(ROOT, 'shapes')).sort()) if (name.endsWith('.ts') && !name.endsWith('.test.ts')) wanted.push(`shapes/${name}`);
  } else {
    for (const arg of args._) {
      if (arg.endsWith('.ts')) {
        const file = arg.replaceAll('\\', '/').replace(/^\.\//, '');
        if (!existsSync(join(ROOT, file))) {
          console.error(`No file ${file} (a shape file is named by its path from the repository root).`);
          return 2;
        }
        wanted.push(file);
        continue;
      }
      if (!/^[a-z]+\.[a-z0-9-]+$/.test(arg) || !existsSync(join(ROOT, fileOfEffect(arg)))) {
        console.error(`No effect "${arg}"${/^[a-z]+\.[a-z0-9-]+$/.test(arg) ? `: there is no file ${fileOfEffect(arg)}` : ''}.\n${USAGE}`);
        return 2;
      }
      // The same list the gate checks: the shape files the effect imports, and the shape files those import.
      const { scanEffect } = await import('./lib/scan.mjs');
      const used = scanEffect(fileOfEffect(arg)).shapes;
      if (!args.json) console.log(used.length > 0 ? `${arg} draws with ${used.join(', ')}` : `${arg} draws with no shape files.`);
      wanted.push(...used);
    }
  }
  const shared = everything || args.browser ? await checkShared() : [];
  const files = [];
  for (const file of [...new Set(wanted)]) files.push(await checkShapeFile(file));
  const shapes = files.flatMap((f) => f.shapes);
  const good = shapes.filter((s) => s.ok).length;
  const sharedGood = shared.filter((p) => p.ok).length;
  const seen = args.browser ? await browserCheck(shared, files.flatMap((f) => f.shapes.flatMap((s) => s.programs.filter((p) => p.ok).map((p) => ({ name: `${f.file} ${p.name}`, wgsl: p.wgsl }))))) : null;
  const ok = good === shapes.length && sharedGood === shared.length && files.every((f) => !f.problem) && (!seen || !seen.available || seen.failed.length === 0);
  const written = typeof args.out === 'string' ? writeWgsl(resolve(args.out), shared, files) : 0;

  if (args.json) console.log(JSON.stringify({ converter: `naga ${loaded.version}`, ok, shared: everything ? lean(shared) : [], files: lean(files), ...(seen ? { browser: seen } : {}) }, null, 2));
  else {
    if (everything) {
      console.log(`core/glsl.ts (the shared shaders): ${sharedGood} of ${shared.length} programs convert`);
      for (const p of shared.filter((x) => !x.ok)) console.log(`  FAIL  ${p.name}: ${p.problem.message}`);
    }
    printFiles(files);
    const what = `${good} of ${shapes.length} shape(s) in ${files.length} file(s)`;
    console.log(`\n${what} convert${good === 1 && shapes.length === 1 ? 's' : ''} to valid WGSL${everything ? `, and ${sharedGood} of the ${shared.length} shared programs` : ''} (naga ${loaded.version}).`);
    if (typeof args.out === 'string') console.log(`Wrote ${written} .wgsl file(s) to ${args.out}.`);
    if (seen) printBrowser(seen, false);
    if (!ok) console.log('A shape that does not convert cannot be drawn by a WebGPU renderer: docs/PORTABILITY.md says what to write instead.');
  }
  return ok ? 0 : 1;
}

if (import.meta.filename === process.argv[1]) process.exit(await main());
