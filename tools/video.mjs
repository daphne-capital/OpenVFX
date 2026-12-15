#!/usr/bin/env node
// Render a timeline of effects to a video file, frame by frame, headless.
//   node tools/video.mjs examples/video/showcase.json --out clip.webm   VP9 WebM, transparent where nothing is drawn
//   node tools/video.mjs timeline.json --out clip.mp4                   H.264 MP4 (the timeline needs a background colour)
//   node tools/video.mjs timeline.json --out clip.mov                   ProRes 4444, with transparency
//   node tools/video.mjs timeline.json --out frames                     a folder of PNG frames (needs no ffmpeg)
//   options: --samples 8 --shutter 0.5   motion blur: each frame is the average of 8 drawings spread over half of it
//            --scale 2                   draw twice as large and average down, for smoother edges (1 to 4)
//            --frames 30-89              only these frames of the clip (frame numbers, both included)
//            --background "#11131b"      draw over this colour (or transparent) in place of the timeline's background
//            --alpha straight|premultiplied   how transparency is written (default straight, which players expect)
//            --quality n                 the encoder's quality number (CRF for .mp4 and .webm: lower is better)
//            --no-sound                  leave the sound out
//            --check                     only check the timeline and say what it would write
//            --json                      print one JSON report in place of the lines below
//            --software                  software rendering, for a machine with no GPU
// A timeline is a JSON file: width, height, fps, duration, a background, a theme, and `cues`, each an effect id
// (`play`) or a game event (`cue`) with the second it starts `at`, where (x, y in pixels) and any option a game can
// give a play. schema/timeline.schema.json describes it and docs/VIDEO.md explains it.
// Every frame is a pure function of the timeline and its frame number: frame k drawn alone is the frame k of the whole
// clip, so any part of a clip can be drawn again by itself.
// Without --out the file goes to .preview/video/<timeline name>.webm (or .mp4 when the timeline has a background).
// Exit code 0 on success, 1 when drawing or encoding failed (or a video was asked for and there is no ffmpeg), 2 for a
// usage error or a timeline that cannot be played.
// The last line printed is the path written.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { encodePng } from './lib/sheet.mjs';
import {
  KINDS, NO_FFMPEG, audioEncoder, checkTimeline, cutSound, ffmpegArgs, ffmpegEncoders, filesOf, frameBytes, framePlan, installed,
  outputOf, parseFrames, probe, rgbOf, stageSpec, wavFile,
} from './lib/video.mjs';
import { parseArgs } from './render.mjs';

/** Frames asked of the page in one go: enough to save round trips, few enough that one answer stays small. */
const BATCH_BYTES = 24 * 1024 * 1024;

/** An ffmpeg process that takes raw frames on stdin. */
function encoder(args, out) {
  const p = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
  let err = '';
  let failed = null;
  p.stderr.on('data', (d) => { err += d; });
  p.stdin.on('error', (e) => { failed = e; });
  const done = new Promise((res, rej) => {
    p.on('error', rej);
    p.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code} writing ${out}: ${err.slice(-600)}`))));
  });
  // A failure is kept until end() asks for it, so it is never an unhandled rejection.
  done.catch(() => {});
  return {
    write(buf) {
      if (failed) return Promise.reject(new Error(`ffmpeg stopped taking frames (${failed.message}): ${err.slice(-600)}`));
      return new Promise((res) => (p.stdin.write(buf) ? res() : p.stdin.once('drain', res)));
    },
    async end() {
      p.stdin.end();
      await done;
    },
    kill() {
      p.kill();
    },
  };
}

/**
 * Open a checked timeline in a headless page, ready to draw any of its frames. Returns { gpu, frames, reset, sound,
 * warnings, close }. `frames(list)` takes the moments of each frame (framePlan().timesOf(k)) and gives each as a Buffer
 * of premultiplied RGBA, top row first; frames may be asked for in any order. `reset()` forgets everything played, so
 * the next frame is drawn by a new player walked from the start. Call close() when done.
 */
export async function openStage(timeline, { scale = 1, software = false } = {}) {
  if (!Number.isInteger(scale) || scale < 1 || scale > 4) throw new Error(`--scale needs a whole number from 1 to 4, got ${scale}.`);
  if (timeline.width * scale > 8192 || timeline.height * scale > 8192) throw new Error(`--scale ${scale} draws ${timeline.width * scale} x ${timeline.height * scale} pixels, more than the 8192 a side this tool draws. Use a smaller scale.`);
  // Loaded here, not at the top: checking a timeline needs neither esbuild nor a browser.
  const { bundle } = await import('./lib/bundle.mjs');
  const { openPage } = await import('./lib/browser.mjs');
  const script = await bundle('tools/stage/video-stage.ts', { only: filesOf(timeline) });
  const { page, problems, close } = await openPage({ script, software });
  const size = timeline.width * timeline.height * 4;
  const sane = () => {
    if (problems.length > 0) throw new Error(`The browser reported problems:\n${problems.join('\n')}`);
  };
  try {
    const opened = await page.evaluate((spec) => window.__video.open(spec), stageSpec(timeline, { scale }));
    sane();
    return {
      gpu: opened.gpu,
      async frames(list) {
        const drawn = await page.evaluate((l) => window.__video.frames(l), list);
        sane();
        return drawn.map((text) => {
          const px = Buffer.from(text, 'base64');
          if (px.length !== size) throw new Error(`a frame came back as ${px.length} bytes, expected ${size}`);
          return px;
        });
      },
      async reset() {
        await page.evaluate(() => window.__video.reset());
      },
      /** The clip's sound: { rate, channels, events, dropped, peak, rms, warnings, pcm }, pcm an Int16Array of interleaved samples. */
      async sound() {
        const heard = await page.evaluate(([d]) => window.__video.sound(d), [timeline.duration]);
        sane();
        const whole = Buffer.concat(heard.chunks.map((c) => Buffer.from(c, 'base64')));
        const { chunks: _chunks, ...rest } = heard;
        return { ...rest, pcm: new Int16Array(whole.buffer, whole.byteOffset, whole.byteLength / 2) };
      },
      warnings: () => page.evaluate(() => window.__video.warnings()),
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}

/**
 * Render a checked timeline (checkTimeline().timeline). Options: `out` (a video file or a folder for PNG frames),
 * `samples`, `shutter`, `scale`, `frames` ({ first, last }), `alpha` ('straight' | 'premultiplied'), `quality`,
 * `sound` (false leaves it out), `software`, and `onFrame(k, pixels)`, called with each frame's premultiplied RGBA as
 * the page drew it, before it is converted for the file. With no `out`, nothing is written: the frames only go to
 * onFrame. Returns a report: what was written, how long it took, and what the player and the synthesiser warned about.
 */
export async function renderTimeline(timeline, {
  out = null, samples = 1, shutter = 0.5, scale = 1, frames = null, alpha = 'straight', quality = null, sound = true, software = false,
  onFrame = null, onProgress = null,
} = {}) {
  if (alpha !== 'straight' && alpha !== 'premultiplied') throw new Error(`--alpha must be straight or premultiplied, got "${alpha}".`);
  const plan = framePlan({ fps: timeline.fps, duration: timeline.duration, samples, shutter, frames });
  const target = out ? outputOf(out, timeline) : { kind: null, alpha: timeline.background === 'transparent', problems: [] };
  if (target.problems.length > 0) throw new Error(target.problems.join('\n'));
  const video = target.kind !== null && target.kind !== 'png';
  let encoders = null;
  if (video) {
    encoders = ffmpegEncoders();
    if (!encoders) throw new Error(NO_FFMPEG);
    if (!encoders.has(KINDS[target.kind].video)) throw new Error(`This ffmpeg has no ${KINDS[target.kind].video} encoder, which ${KINDS[target.kind].ext} files need. Write another kind of file, or PNG frames (give --out a folder name).`);
  }
  const background = timeline.background === 'transparent' ? null : rgbOf(timeline.background);
  const notes = [];
  if (alpha === 'premultiplied' && !target.alpha) notes.push('--alpha premultiplied does nothing here: the output has no transparency.');
  const { width, height } = timeline;
  const started = Date.now();
  const stage = await openStage(timeline, { scale, software });
  const report = {
    out: null, kind: target.kind, width, height, fps: timeline.fps, frames: plan.count, firstFrame: plan.first, lastFrame: plan.last,
    seconds: plan.count / timeline.fps, alpha: target.alpha ? alpha : null, samples, shutter: samples > 1 ? shutter : null, scale,
    sound: null, gpu: stage.gpu, bytes: 0, renderSeconds: 0, notes, warnings: [],
  };
  const warn = (list) => {
    for (const w of list) if (!report.warnings.includes(w)) report.warnings.push(w);
  };
  let enc = null;
  let wav = null;
  try {
    // The sound first: a video file takes it as its second input.
    let audio = null;
    if (sound && target.kind !== null) {
      const heard = await stage.sound();
      warn(heard.warnings);
      const pcm = cutSound(heard.pcm, heard.rate, heard.channels, timeline.fps, plan.first, plan.last);
      report.sound = { events: heard.events, dropped: heard.dropped, peak: Number(heard.peak.toFixed(4)), rms: Number(heard.rms.toFixed(5)), rate: heard.rate, channels: heard.channels, encoder: null, file: null };
      if (heard.events === 0) notes.push('The effects in this timeline make no sound, so the file has none.');
      else if (target.kind === 'png') {
        mkdirSync(out, { recursive: true });
        report.sound.file = join(out, 'sound.wav');
        writeFileSync(report.sound.file, wavFile(pcm, heard.rate, heard.channels));
      } else {
        const name = audioEncoder(target.kind, encoders);
        if (!name) notes.push(`This ffmpeg has none of the sound encoders a ${KINDS[target.kind].ext} file takes (${KINDS[target.kind].audio.join(', ')}), so the file has no sound.`);
        else {
          wav = join(tmpdir(), `openvfx-video-${process.pid}-${Date.now()}-${Math.round(Math.random() * 1e9)}.wav`);
          writeFileSync(wav, wavFile(pcm, heard.rate, heard.channels));
          audio = { file: wav, encoder: name };
          report.sound.encoder = name;
        }
      }
    }

    if (target.kind === 'png') mkdirSync(out, { recursive: true });
    else if (video) {
      mkdirSync(dirname(resolve(out)), { recursive: true });
      enc = encoder(ffmpegArgs({ kind: target.kind, width, height, fps: timeline.fps, alpha: target.alpha, audio, out, quality }), out);
    }
    const digits = Math.max(5, String(plan.total - 1).length);
    const batch = Math.max(1, Math.floor(BATCH_BYTES / (width * height * 4 * 1.34)));
    for (let k = plan.first; k <= plan.last; k += batch) {
      const numbers = [];
      for (let i = k; i < k + batch && i <= plan.last; i += 1) numbers.push(i);
      const drawn = await stage.frames(numbers.map((n) => plan.timesOf(n)));
      for (let i = 0; i < numbers.length; i += 1) {
        const px = drawn[i];
        if (onFrame) onFrame(numbers[i], px);
        if (target.kind === 'png') {
          let rgba;
          if (background) {
            // Over a colour the frame is opaque: its RGB with alpha 255.
            const rgb = frameBytes(px, { background, alpha });
            rgba = Buffer.alloc(width * height * 4, 255);
            for (let p = 0, o = 0; p < rgb.length; p += 3, o += 4) { rgba[o] = rgb[p]; rgba[o + 1] = rgb[p + 1]; rgba[o + 2] = rgb[p + 2]; }
          } else rgba = frameBytes(px, { background: null, alpha });
          writeFileSync(join(out, `frame-${String(numbers[i]).padStart(digits, '0')}.png`), encodePng(width, height, rgba));
        } else if (enc) await enc.write(frameBytes(px, { background: target.alpha ? null : background, alpha }));
      }
      if (onProgress) onProgress(Math.min(plan.last, k + batch - 1) - plan.first + 1, plan.count);
    }
    warn(await stage.warnings());
    if (enc) {
      const closing = enc;
      enc = null;
      await closing.end();
    }
  } catch (error) {
    enc?.kill();
    throw error;
  } finally {
    await stage.close();
    if (wav) rmSync(wav, { force: true });
  }
  report.renderSeconds = Number(((Date.now() - started) / 1000).toFixed(2));
  if (target.kind === 'png') {
    report.out = out;
    report.pattern = `frame-${'0'.repeat(Math.max(5, String(plan.total - 1).length))}.png`;
  } else if (video) {
    report.out = out;
    report.bytes = statSync(out).size;
    // Read back what was written. A machine with ffmpeg and no ffprobe still has its file.
    try {
      report.file = probe(out);
    } catch (error) {
      report.file = null;
      notes.push(`The file was written but could not be read back for the report: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return report;
}

/**
 * Read a timeline file and check it. `change` holds top-level fields to use in place of the file's own (the command
 * line's --background). Throws an Error whose `usage` is true when it cannot be played.
 */
export async function loadTimeline(file, known = null, change = {}) {
  const fail = (message) => Object.assign(new Error(message), { usage: true });
  if (!existsSync(file)) throw fail(`No timeline file ${file}.`);
  let raw;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw fail(`${file} is not JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) raw = { ...raw, ...change };
  const checked = checkTimeline(raw, known ?? await installed());
  if (!checked.ok) throw Object.assign(fail(`${file} cannot be played:\n${checked.errors.map((e) => `  ${e}`).join('\n')}`), { errors: checked.errors });
  return checked;
}

const USAGE = [
  'Usage: node tools/video.mjs <timeline.json> [--out clip.webm | clip.mp4 | clip.mov | a folder for PNG frames]',
  '  --samples n --shutter 0.5    motion blur: each frame is the average of n drawings over that share of the frame',
  '  --scale n                    draw n times larger and average down (1 to 4)',
  '  --frames 30-89               only these frames of the clip',
  '  --background "#11131b"       draw over this colour (or transparent) in place of the timeline\'s background',
  '  --alpha straight|premultiplied   how transparency is written (default straight)',
  '  --quality n                  CRF for .mp4 (default 16) and .webm (default 20): lower is better and larger',
  '  --no-sound                   leave the sound out',
  '  --check                      only check the timeline',
  '  --json                       print one JSON report',
  '  --software                   software rendering',
  'A timeline: {"width":1280,"height":720,"fps":60,"duration":2,"background":"#11131b","theme":"neon",',
  '  "cues":[{"at":0.2,"play":"explosion.blast","x":640,"y":360},{"at":1,"cue":"hit.heavy","x":400,"y":300}]}',
  'See docs/VIDEO.md and schema/timeline.schema.json. examples/video/ holds timelines to start from.',
].join('\n');

if (import.meta.filename === process.argv[1]) {
  const args = parseArgs(process.argv.slice(2));
  // These flags take no value: a path written after one is the timeline, not the flag's value.
  for (const flag of ['check', 'json', 'software', 'no-sound', 'help']) {
    if (typeof args[flag] === 'string') {
      args._.push(args[flag]);
      args[flag] = true;
    }
  }
  const stop = (message, code = 2) => {
    console.error(message);
    process.exit(code);
  };
  const file = args._[0];
  if (!file || args.help === true) stop(USAGE);
  if (args._.length > 1) stop(`One timeline at a time: got ${args._.join(', ')}.\n${USAGE}`);
  const num = (name, fallback, ok, what) => {
    if (args[name] === undefined) return fallback;
    const n = Number(args[name]);
    if (args[name] === true || String(args[name]).trim() === '' || !Number.isFinite(n) || !ok(n)) stop(`--${name} needs ${what}, got "${args[name]}".`);
    return n;
  };
  const samples = num('samples', 1, (n) => Number.isInteger(n) && n >= 1 && n <= 64, 'a whole number from 1 to 64');
  const shutter = num('shutter', 0.5, (n) => n > 0 && n <= 1, 'a number above 0 and at most 1');
  const scale = num('scale', 1, (n) => Number.isInteger(n) && n >= 1 && n <= 4, 'a whole number from 1 to 4');
  const quality = num('quality', null, (n) => n >= 0 && n <= 63, 'a number from 0 to 63');
  const alpha = args.alpha ?? 'straight';
  if (alpha !== 'straight' && alpha !== 'premultiplied') stop(`--alpha must be straight or premultiplied, got "${alpha}".`);
  if (args.out === true) stop('--out needs a file name ending in .webm, .mp4 or .mov, or a folder name for PNG frames.');
  if (args.background === true) stop('--background needs a colour in quotes such as "#11131b", or transparent.');
  if (args.shutter !== undefined && samples === 1) stop('--shutter goes with --samples n: one drawing a frame has no blur to spread.');
  let frames = null;
  if (args.frames !== undefined) {
    try {
      frames = parseFrames(args.frames);
    } catch (error) {
      stop(error instanceof Error ? error.message : String(error));
    }
  }

  let checked;
  try {
    checked = await loadTimeline(file, null, args.background === undefined ? {} : { background: args.background });
  } catch (error) {
    stop(error instanceof Error ? error.message : String(error), error?.usage ? 2 : 1);
  }
  const timeline = checked.timeline;
  const out = args.out ?? join(ROOT, '.preview', 'video', `${basename(file, extname(file))}${timeline.background === 'transparent' ? '.webm' : '.mp4'}`);
  const target = outputOf(out, timeline);
  if (target.problems.length > 0) stop(target.problems.join('\n'));
  let plan;
  try {
    plan = framePlan({ fps: timeline.fps, duration: timeline.duration, samples, shutter, frames });
  } catch (error) {
    stop(error instanceof Error ? error.message : String(error));
  }
  const say = args.json === true ? () => {} : (line) => console.log(line);
  for (const note of checked.notes) say(`Note: ${note}`);
  say(`${relative(process.cwd(), resolve(file)) || file}: ${timeline.width} x ${timeline.height}, ${timeline.fps} frames a second, ${timeline.duration} s, ${timeline.cues.length} cue${timeline.cues.length === 1 ? '' : 's'}, theme ${timeline.theme}, background ${timeline.background}.`);
  say(`Writing ${KINDS[target.kind].about}: frame${plan.count === 1 ? '' : 's'} ${plan.first} to ${plan.last} of ${plan.total}${samples > 1 ? `, ${samples} drawings a frame over a ${shutter} shutter` : ''}${scale > 1 ? `, drawn ${scale} times larger` : ''}.`);
  if (args.check === true) {
    if (args.json === true) console.log(JSON.stringify({ ok: true, out, kind: target.kind, frames: plan.count, notes: checked.notes }, null, 2));
    else say('The timeline can be played. Nothing was written (--check).');
    process.exit(0);
  }
  if (target.kind !== 'png' && !ffmpegEncoders()) stop(NO_FFMPEG, 1);
  try {
    const tty = process.stderr.isTTY === true && args.json !== true;
    const report = await renderTimeline(timeline, {
      out, samples, shutter, scale, frames, alpha, quality, sound: args['no-sound'] !== true, software: args.software === true,
      onProgress: tty ? (done, total) => process.stderr.write(`\r  frame ${done} of ${total}`) : null,
    });
    if (tty) process.stderr.write('\n');
    report.notes = [...checked.notes, ...report.notes];
    if (args.json === true) console.log(JSON.stringify(report, null, 2));
    else {
      for (const note of report.notes.slice(checked.notes.length)) say(`Note: ${note}`);
      for (const w of report.warnings) say(`Warning: ${w}`);
      say(`Drawn by ${report.gpu} in ${report.renderSeconds} s.`);
      if (report.file) {
        const f = report.file;
        say(`${f.codec} ${f.pixFmt}${/^yuva|^rgba|^gbra/.test(f.pixFmt) || f.alphaMode ? ' (with an alpha plane)' : ''}, ${f.width} x ${f.height}, ${f.frames} frames, ${f.duration.toFixed(3)} s, ${report.bytes} bytes${f.audio ? `, sound ${f.audio.codec} ${f.audio.rate} Hz` : ', no sound'}.`);
      } else if (report.kind === 'png') {
        say(`${report.frames} PNG frame${report.frames === 1 ? '' : 's'}${report.alpha ? ` with ${report.alpha} alpha` : ''}${report.sound?.file ? ', and sound.wav' : ''}.`);
      } else say(`${report.frames} frames, ${report.bytes} bytes.`);
      console.log(report.out);
    }
  } catch (error) {
    stop(error instanceof Error ? error.message : String(error), 1);
  }
}
