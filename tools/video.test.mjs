// Tests for the video exporter. The pure parts (tools/lib/video.mjs): checking a timeline and what it says when one is
// wrong, the order of plays and stops, the moments of each frame, the pixel conversions, the WAV file and the ffmpeg
// command of each kind of output. Then, in headless Chrome, what the tool promises: frame k drawn alone is frame k of
// the whole clip, the same timeline draws the same frames twice, a blurred frame is the average of its drawings, and
// each kind of file holds the frames that were drawn, with its transparency and its sound. The browser tests are
// skipped, with the reason, when OPENVFX_NO_BROWSER=1 or no Chrome or Edge is installed; those that write a video
// file are skipped when there is no ffmpeg on PATH.
//   node --test tools/video.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { ROOT } from './lib/effects.mjs';
import { decodePng, validate } from './lib/sheet.mjs';
import { browserStatus } from './lib/test-kit.mjs';
import {
  DEFAULTS, KINDS, SCHEMA, audioEncoder, checkTimeline, cutSound, decodeFrame, difference, ffmpegArgs, ffmpegEncoders, filesOf, frameBytes,
  framePlan, hashOf, installed, outputOf, overBackground, parseFrames, probe, rgbOf, scheduleOf, stageSpec, straightAlpha, straightOver, wavFile,
} from './lib/video.mjs';
import { loadTimeline, openStage, renderTimeline } from './video.mjs';

/** A small made-up installation, so the checks are tested without loading an effect. */
function known() {
  const effect = (id, timing, duration, extra = {}) => ({ id, file: `effects/${id.replace('.', '/')}.ts`, timing, duration, release: null, params: {}, variants: [], events: [], ...extra });
  const list = [
    effect('boom.big', 'once', 1, { params: { radius: { min: 1, max: 4, default: 2 } }, variants: ['toxic', 'mini'], events: ['explode.large'] }),
    effect('rain.soft', 'loop', 1, { release: 0.5, events: ['weather.rain'] }),
    effect('aura.heal', 'sustained', 2, { release: 0.4, events: ['heal'] }),
    effect('spark.hit', 'once', 0.5, { events: ['hit.light', 'hit.heavy'] }),
    effect('orb.live', 'reactive', 2, { release: 0.3, events: ['charge'] }),
  ];
  return {
    effects: new Map(list.map((e) => [e.id, e])), broken: new Map([['effects/half/done.ts', 'Unexpected token']]),
    bindings: { 'hit.heavy': { effect: 'spark.hit', scale: 1.4 }, 'shield.on': { effect: 'aura.heal', hold: 3 }, 'ghost.event': { effect: 'not.installed' } },
    themes: [{ id: 'neon', fps: 0, events: {} }, { id: 'pixel', fps: 12, events: { 'hit.heavy': { effect: 'boom.big' } } }],
    elements: ['fire', 'ice'],
  };
}
const base = (cues, extra = {}) => ({ width: 320, height: 180, fps: 30, duration: 4, cues, ...extra });
const errorsOf = (raw) => checkTimeline(raw, known()).errors;

// The tests that write a video file need ffmpeg; without it they are skipped, and the rest still run.
const encoders = ffmpegEncoders();
const noFfmpeg = encoders ? false : 'no ffmpeg on PATH: the tests that write a video file are skipped';

describe('checking a timeline', () => {
  test('a good timeline gets its defaults, and each cue its effect and its place', () => {
    const r = checkTimeline(base([{ at: 0.5, play: 'boom.big' }, { at: 1, cue: 'hit.heavy', x: 10, y: 20, scale: 2 }]), known());
    assert.deepEqual(r.errors, []);
    assert.equal(r.ok, true);
    for (const [key, value] of Object.entries(DEFAULTS)) assert.deepEqual(r.timeline[key], value, key);
    assert.deepEqual([r.timeline.cues[0].x, r.timeline.cues[0].y, r.timeline.cues[0].effect, r.timeline.cues[0].cyclic], [160, 90, 'boom.big', false]);
    assert.deepEqual([r.timeline.cues[1].x, r.timeline.cues[1].y, r.timeline.cues[1].effect], [10, 20, 'spark.hit']);
  });

  test('the schema is itself well formed for the repository validator, and refuses what it should', () => {
    assert.deepEqual(validate(SCHEMA, base([{ at: 0, play: 'boom.big' }])), []);
    assert.match(errorsOf({ height: 180, fps: 30, duration: 4, cues: [{ at: 0, play: 'boom.big' }] }).join('\n'), /the timeline: missing "width"/);
    assert.match(errorsOf(base([{ at: -1, play: 'boom.big' }])).join('\n'), /cues\[0\]\.at: below 0/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big' }], { width: 320.5 })).join('\n'), /width: expected integer/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big' }], { background: 'red' })).join('\n'), /background: "red" is neither "transparent" nor a colour written like "#11131b"/);
    assert.match(errorsOf(base([{ at: 0, play: 'Boom Big' }])).join('\n'), /cues\[0\]\.play: an effect id is a category, a dot and a name in lower case/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big' }], { colour: 1 })).join('\n'), /unexpected "colour"/);
    assert.match(errorsOf(base([])).join('\n'), /cues: fewer than 1 items/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big' }], { version: 2 })).join('\n'), /version: must be 1/);
    assert.match(errorsOf('nope').join('\n'), /must be a JSON object/);
  });

  test('a wrong effect, event, theme or element is named with what was probably meant', () => {
    assert.match(errorsOf(base([{ at: 0, play: 'boom.bog' }])).join('\n'), /cues\[0\]\.play: no effect "boom\.bog"\. Did you mean boom\.big\?/);
    assert.match(errorsOf(base([{ at: 0, cue: 'hit.hevy' }])).join('\n'), /no installed effect answers the event "hit\.hevy"\. Did you mean hit\.heavy/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big' }], { theme: 'neom' })).join('\n'), /theme: no theme "neom"\. Did you mean neon\?/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big', element: 'lava' }])).join('\n'), /cues\[0\]\.element: no element "lava"/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big', theme: 'toon' }])).join('\n'), /cues\[0\]\.theme: no theme "toon"/);
    assert.match(errorsOf(base([{ at: 0, play: 'half.done' }])).join('\n'), /effects\/half\/done\.ts could not be loaded \(Unexpected token\)/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big' }], { styles: { 'boom.bigg': { scale: 2 } } })).join('\n'), /styles: no effect "boom\.bigg"/);
  });

  test('play and cue: exactly one of them', () => {
    assert.match(errorsOf(base([{ at: 0 }])).join('\n'), /cues\[0\]: give exactly one of "play"/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big', cue: 'hit.heavy' }])).join('\n'), /not both/);
  });

  test('an event is answered as the player answers it: the theme, the bindings, then the first effect that lists it', () => {
    const effectOf = (cue, extra) => checkTimeline(base([{ at: 0, cue }], extra), known()).timeline.cues[0].effect;
    assert.equal(effectOf('hit.heavy'), 'spark.hit');
    assert.equal(effectOf('hit.heavy', { theme: 'pixel' }), 'boom.big');
    assert.equal(effectOf('hit.light'), 'spark.hit');
    assert.equal(effectOf('weather.rain'), 'rain.soft');
    // A binding that names an effect that is not installed does not answer.
    assert.match(errorsOf(base([{ at: 0, cue: 'ghost.event' }])).join('\n'), /no installed effect answers the event "ghost\.event"/);
  });

  test('parameters and variants are checked against the effect, with its ranges and names', () => {
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big', params: { radius: 9 } }])).join('\n'), /params\.radius: 9 is outside 1 to 4\. The player would clamp it/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big', params: { size: 2 } }])).join('\n'), /boom\.big has no parameter "size"\. Its parameters: radius \(1 to 4\)/);
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big', variant: ['toxic', 'huge'] }])).join('\n'), /boom\.big has no variant "huge"\. Its variants: toxic, mini/);
    assert.deepEqual(errorsOf(base([{ at: 0, play: 'boom.big', params: { radius: 4 }, variant: ['toxic', 'mini'] }])), []);
  });

  test('what JSON cannot hold, and stops that make no sense, are errors that say what to do', () => {
    assert.match(errorsOf(base([{ at: 0, play: 'boom.big', onEnd: 'x' }])).join('\n'), /cues\[0\]\.onEnd: a callback, which a timeline file cannot hold/);
    assert.match(errorsOf(base([{ at: 1, play: 'rain.soft', hold: 1, stopAt: 2 }])).join('\n'), /give "hold" \(seconds after it starts\) or "stopAt"/);
    assert.match(errorsOf(base([{ at: 1, play: 'rain.soft', stopAt: 1 }])).join('\n'), /stopAt: 1 is not after its start at 1/);
  });

  test('notes say what the author may not expect, and stop nothing', () => {
    const notesOf = (cues, extra) => {
      const r = checkTimeline(base(cues, extra), known());
      assert.equal(r.ok, true, r.errors.join('\n'));
      return r.notes.join('\n');
    };
    assert.match(notesOf([{ at: 0, play: 'rain.soft' }]), /rain\.soft runs until it is stopped and has no "stopAt" or "hold"/);
    assert.equal(notesOf([{ at: 0, play: 'rain.soft', stopAt: 2 }]), '');
    // A bound event holds a state by itself; an event with no binding holds a loop for one period.
    assert.equal(notesOf([{ at: 0, cue: 'shield.on' }]), '');
    assert.equal(notesOf([{ at: 0, cue: 'weather.rain' }]), '');
    // A reactive effect cued with no binding is not held by the player, so the note stands.
    assert.match(notesOf([{ at: 0, cue: 'charge' }]), /orb\.live runs until it is stopped/);
    assert.match(notesOf([{ at: 0, play: 'boom.big', stopAt: 2 }]), /boom\.big ends by itself after 1 s, so its "stopAt" does nothing/);
    assert.match(notesOf([{ at: 5, play: 'boom.big' }]), /starts at 5 s, at or after the end of the 4 s clip/);
    assert.match(notesOf([{ at: 3.5, play: 'boom.big' }]), /past the end of the 4 s clip, so its end is cut off/);
    assert.match(notesOf([{ at: 0, play: 'boom.big' }], { theme: 'pixel', fps: 10 }), /redraws 12 times a second and the clip has 10 frames a second/);
  });

  test('the example timelines are playable with the effects in this checkout', async () => {
    const real = await installed();
    for (const name of readdirSync(join(ROOT, 'examples', 'video')).filter((f) => f.endsWith('.json'))) {
      const r = checkTimeline(JSON.parse(readFileSync(join(ROOT, 'examples', 'video', name), 'utf8')), real);
      assert.deepEqual(r.errors, [], name);
      assert.deepEqual(r.notes, [], name);
    }
    // The show-piece uses many effects: the tool is proved on more than one or two.
    const show = checkTimeline(JSON.parse(readFileSync(join(ROOT, 'examples', 'video', 'showcase.json'), 'utf8')), real).timeline;
    assert.ok(new Set(show.cues.map((c) => c.effect)).size >= 8);
    assert.deepEqual(filesOf(show), [...new Set(show.cues.map((c) => c.file))].sort());
  });
});

describe('the order of plays and stops', () => {
  const timeline = checkTimeline(base([
    { at: 2, play: 'boom.big', label: 'late' },
    { at: 0.5, play: 'rain.soft', stopAt: 2 },
    { at: 0.5, play: 'spark.hit', x: 7, colors: '#ff0000', scale: 2 },
    { at: 0, play: 'boom.big', stopAt: 1 },
    { at: 2, play: 'aura.heal', hold: 1 },
  ]), known()).timeline;

  test('by time, a stop before a play at the same moment, then by place in the file', () => {
    assert.deepEqual(scheduleOf(timeline).map((e) => `${e.t} ${e.kind} ${e.cue}`), ['0 play 3', '0.5 play 1', '0.5 play 2', '2 stop 1', '2 play 0', '2 play 4']);
  });

  test('only an effect that runs until stopped gets a stop; a hold is left to the player', () => {
    const stops = scheduleOf(timeline).filter((e) => e.kind === 'stop');
    assert.deepEqual(stops, [{ t: 2, kind: 'stop', cue: 1 }]);
    assert.equal(stageSpec(timeline).cues[4].options.hold, 1);
  });

  test('the page gets the play options and nothing of the timeline', () => {
    const spec = stageSpec(timeline, { scale: 2 });
    assert.equal(spec.scale, 2);
    assert.deepEqual(spec.cues[2], { play: 'spark.hit', options: { x: 7, y: 90, colors: '#ff0000', scale: 2 } });
    assert.deepEqual(spec.cues[0], { play: 'boom.big', options: { x: 160, y: 90 } });
    assert.deepEqual(spec.events, scheduleOf(timeline));
    assert.deepEqual([spec.theme, spec.seed, spec.unit, spec.flashSafe, spec.styles, spec.background], ['neon', 1, 48, true, null, null]);
    assert.deepEqual(stageSpec({ ...timeline, background: '#11131b' }).background, [17, 19, 27]);
  });
});

describe('the frame plan', () => {
  test('frame k is drawn at k / fps, and the clip has duration x fps frames', () => {
    const p = framePlan({ fps: 30, duration: 2 });
    assert.deepEqual([p.total, p.first, p.last, p.count], [60, 0, 59, 60]);
    assert.deepEqual(p.timesOf(0), [0]);
    assert.deepEqual(p.timesOf(45), [1.5]);
    assert.equal(framePlan({ fps: 29.97, duration: 10 }).total, 300);
  });

  test('a blurred frame is drawn at moments spread over its shutter, which opens on the frame', () => {
    const p = framePlan({ fps: 50, duration: 1, samples: 4, shutter: 0.5 });
    const times = p.timesOf(10);
    assert.equal(times.length, 4);
    assert.equal(times[0], 10 / 50);
    for (let j = 0; j < 4; j += 1) assert.ok(Math.abs(times[j] - (0.2 + j * 0.0025)) < 1e-12);
    // The last moment is before the shutter closes, and long before the next frame.
    assert.ok(times[3] < 0.2 + 0.5 / 50);
  });

  test('a part of the clip keeps each frame its own moments', () => {
    const whole = framePlan({ fps: 24, duration: 5, samples: 3 });
    const part = framePlan({ fps: 24, duration: 5, samples: 3, frames: { first: 40, last: 47 } });
    assert.deepEqual([part.first, part.last, part.count, part.total], [40, 47, 8, 120]);
    assert.deepEqual(part.timesOf(43), whole.timesOf(43));
  });

  test('what cannot be drawn is refused in words', () => {
    assert.throws(() => framePlan({ fps: 30, duration: 2, frames: { first: 50, last: 60 } }), /frames 0 to 59: cannot draw 50 to 60/);
    assert.throws(() => framePlan({ fps: 30, duration: 2, samples: 0 }), /--samples needs a whole number from 1 to 64/);
    assert.throws(() => framePlan({ fps: 30, duration: 2, samples: 2, shutter: 1.5 }), /--shutter needs a number above 0 and at most 1/);
    assert.deepEqual(parseFrames('12-40'), { first: 12, last: 40 });
    assert.deepEqual(parseFrames('7'), { first: 7, last: 7 });
    assert.throws(() => parseFrames('a-b'), /--frames needs a frame number or a range/);
  });
});

describe('pixels', () => {
  // Premultiplied as the renderer makes it: paint (colour up to alpha), light (colour above alpha), and nothing.
  const px = Buffer.from([100, 50, 0, 200, 240, 200, 120, 40, 0, 0, 0, 0, 255, 255, 255, 255, 30, 0, 0, 0]);

  test('over a background: colour + (1 - alpha) x background, held at white', () => {
    const out = overBackground(px, [200, 100, 50]);
    assert.deepEqual([...out.subarray(0, 3)], [100 + Math.round((55 * 200) / 255), 50 + Math.round((55 * 100) / 255), Math.round((55 * 50) / 255)]);
    assert.deepEqual([...out.subarray(3, 6)], [255, 255, 120 + Math.round((215 * 50) / 255)]);
    assert.deepEqual([...out.subarray(6, 9)], [200, 100, 50]);
    assert.deepEqual([...out.subarray(9, 12)], [255, 255, 255]);
    assert.equal(out.length, 15);
  });

  test('straight alpha keeps every pixel over black, light included, to within one level', () => {
    const straight = straightAlpha(px);
    const black = straightOver(straight, [0, 0, 0]);
    const wanted = overBackground(px, [0, 0, 0]);
    assert.ok(difference(black, wanted).max <= 1, JSON.stringify(difference(black, wanted)));
    // Light with almost no alpha is given the alpha its brightest colour needs, and nothing drawn stays nothing.
    assert.deepEqual([...straight.subarray(4, 8)], [255, Math.round((200 * 255) / 240), Math.round((120 * 255) / 240), 240]);
    assert.deepEqual([...straight.subarray(8, 12)], [0, 0, 0, 0]);
    assert.deepEqual([...straight.subarray(16, 20)], [255, 0, 0, 30]);
  });

  test('the bytes written: RGB over a colour, or RGBA straight or as drawn', () => {
    assert.deepEqual(frameBytes(px, { background: [1, 2, 3], alpha: 'straight' }), overBackground(px, [1, 2, 3]));
    assert.deepEqual(frameBytes(px, { background: null, alpha: 'straight' }), straightAlpha(px));
    assert.deepEqual([...frameBytes(px, { background: null, alpha: 'premultiplied' })], [...px]);
    assert.deepEqual(rgbOf('#11131b'), [17, 19, 27]);
    assert.throws(() => rgbOf('blue'), /not a colour like #11131b/);
  });
});

describe('sound files', () => {
  test('a WAV file: 16-bit PCM with the right sizes in its header', () => {
    const pcm = new Int16Array([0, 0, 1000, -1000, 32767, -32768]);
    const wav = wavFile(pcm, 48000, 2);
    assert.equal(wav.length, 44 + 12);
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ');
    assert.deepEqual([wav.readUInt32LE(4), wav.readUInt16LE(20), wav.readUInt16LE(22), wav.readUInt32LE(24), wav.readUInt32LE(28), wav.readUInt16LE(32), wav.readUInt16LE(34), wav.readUInt32LE(40)],
      [48, 1, 2, 48000, 192000, 4, 16, 12]);
    assert.deepEqual([wav.readInt16LE(48), wav.readInt16LE(50), wav.readInt16LE(52), wav.readInt16LE(54)], [1000, -1000, 32767, -32768]);
  });

  test('part of a clip takes the samples of its own frames', () => {
    const pcm = new Int16Array(48000 * 2).map((_, i) => i % 1000);
    const cut = cutSound(pcm, 48000, 2, 30, 15, 29);
    assert.equal(cut.length, 24000 * 2);
    assert.equal(cut[0], pcm[24000 * 2]);
    assert.equal(cutSound(pcm, 48000, 2, 30, 0, 29).length, pcm.length);
    // Asked for more than there is, it gives what there is.
    assert.equal(cutSound(pcm, 48000, 2, 30, 20, 59).length, (48000 - 32000) * 2);
  });
});

describe('output files', () => {
  const clear = { width: 320, height: 180, background: 'transparent' };
  const dark = { width: 320, height: 180, background: '#11131b' };

  test('the kind of file comes from what the path ends in', () => {
    assert.deepEqual(outputOf('a/clip.webm', clear), { kind: 'webm', alpha: true, problems: [] });
    assert.deepEqual(outputOf('clip.WEBM', dark), { kind: 'webm', alpha: false, problems: [] });
    assert.deepEqual(outputOf('clip.mov', clear), { kind: 'mov', alpha: true, problems: [] });
    assert.deepEqual(outputOf('clip.mp4', dark), { kind: 'mp4', alpha: false, problems: [] });
    assert.deepEqual(outputOf('out/frames', clear), { kind: 'png', alpha: true, problems: [] });
    assert.deepEqual(outputOf('out/frames.v2/', dark), { kind: 'png', alpha: false, problems: [] });
  });

  test('what a kind cannot hold is refused with what to do instead', () => {
    assert.match(outputOf('clip.mp4', clear).problems.join('\n'), /An \.mp4 cannot hold transparency\. Give the timeline a "background" colour/);
    assert.match(outputOf('clip.gif', dark).problems.join('\n'), /cannot write "\.gif" files\. Give a path ending in \.webm, \.mp4 or \.mov, or a folder name/);
    assert.match(outputOf('clip.webm', { ...dark, width: 321 }).problems.join('\n'), /needs an even width and height: 321 x 180 is not\. Use 322 x 180/);
    assert.deepEqual(outputOf('frames', { ...clear, width: 321, height: 179 }).problems, []);
  });

  test('ffmpeg reads raw frames on stdin and writes each kind with its codec, pixel format and BT.709 tags', () => {
    const opt = { width: 320, height: 180, fps: 30, out: 'x' };
    const mp4 = ffmpegArgs({ ...opt, kind: 'mp4', alpha: false });
    assert.deepEqual(mp4.slice(0, 13), ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '320x180', '-framerate', '30', '-i', 'pipe:0']);
    const has = (args, ...run) => args.some((_, i) => run.every((v, j) => args[i + j] === v));
    assert.ok(has(mp4, '-c:v', 'libx264') && has(mp4, '-pix_fmt', 'yuv420p') && has(mp4, '-crf', '16') && has(mp4, '-colorspace', 'bt709') && has(mp4, '-color_range', 'tv'));
    assert.ok(!mp4.includes('-c:a') && mp4.at(-1) === 'x');

    const webm = ffmpegArgs({ ...opt, kind: 'webm', alpha: true, quality: 30, audio: { file: 's.wav', encoder: 'libopus' } });
    assert.ok(has(webm, '-pix_fmt', 'rgba') && has(webm, '-c:v', 'libvpx-vp9') && has(webm, '-pix_fmt', 'yuva420p') && has(webm, '-crf', '30'));
    assert.ok(has(webm, '-auto-alt-ref', '0') && has(webm, '-metadata:s:v:0', 'alpha_mode=1'), 'the alpha plane survives only without alternate reference frames');
    assert.ok(has(webm, '-i', 's.wav') && has(webm, '-map', '1:a:0') && has(webm, '-c:a', 'libopus'));
    const opaque = ffmpegArgs({ ...opt, kind: 'webm', alpha: false });
    assert.ok(has(opaque, '-pix_fmt', 'yuv420p') && !opaque.includes('-auto-alt-ref') && !opaque.includes('alpha_mode=1'));

    const mov = ffmpegArgs({ ...opt, kind: 'mov', alpha: true, audio: { file: 's.wav', encoder: 'pcm_s16le' } });
    assert.ok(has(mov, '-c:v', 'prores_ks') && has(mov, '-profile:v', '4444') && has(mov, '-pix_fmt', 'yuva444p10le') && has(mov, '-c:a', 'pcm_s16le'));
    assert.throws(() => ffmpegArgs({ ...opt, kind: 'png', alpha: true }), /no ffmpeg arguments/);
  });

  test('the sound encoder is the first one this ffmpeg has for the kind, or none', () => {
    assert.equal(audioEncoder('webm', new Set(['libvorbis', 'aac'])), 'libvorbis');
    assert.equal(audioEncoder('webm', new Set(['libvorbis', 'libopus'])), 'libopus');
    assert.equal(audioEncoder('mp4', new Set(['libopus'])), null);
    assert.equal(audioEncoder('mov', new Set(['pcm_s16le'])), 'pcm_s16le');
  });

  test('flat colours come back from each kind of file to within one level, and the file names BT.709', { skip: noFfmpeg }, (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'openvfx-video-colour-'));
    try {
      // Twelve blocks of 48 x 36: the primaries, white, black, grey, a dark background and colours effects use.
      const W = 192;
      const H = 108;
      const colours = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 160, 20], [17, 19, 27], [128, 128, 128], [255, 255, 255], [0, 0, 0], [40, 200, 230], [200, 40, 160], [250, 220, 90], [90, 30, 10]];
      const rgb = Buffer.alloc(W * H * 3);
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) rgb.set(colours[Math.floor(x / 48) + 4 * Math.floor(y / 36)], (y * W + x) * 3);
      for (const kind of ['mp4', 'webm', 'mov']) {
        if (!encoders.has(KINDS[kind].video)) {
          t.diagnostic(`this ffmpeg has no ${KINDS[kind].video}: ${kind} not checked`);
          continue;
        }
        const out = join(dir, `flat.${kind}`);
        const r = spawnSync('ffmpeg', ffmpegArgs({ kind, width: W, height: H, fps: 30, alpha: false, out }), { input: Buffer.concat([rgb, rgb, rgb]), windowsHide: true });
        assert.equal(r.status, 0, String(r.stderr));
        const file = probe(out);
        assert.deepEqual([file.frames, file.colourSpace, file.colourRange, file.colourPrimaries, file.colourTransfer], [3, 'bt709', 'tv', 'bt709', 'bt709'], kind);
        const decoded = decodeFrame(out, 1, W, H);
        colours.forEach((c, i) => {
          // The middle of each block, away from the edges where neighbouring colours share chroma samples.
          const o = ((Math.floor(i / 4) * 36 + 18) * W + (i % 4) * 48 + 24) * 4;
          const got = [decoded[o], decoded[o + 1], decoded[o + 2]];
          assert.ok(got.every((v, j) => Math.abs(v - c[j]) <= 1), `${kind}: ${c.join(', ')} came back as ${got.join(', ')}`);
        });
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('the command line', () => {
  const run = (...args) => spawnSync(process.execPath, [join(ROOT, 'tools', 'video.mjs'), ...args], { encoding: 'utf8', windowsHide: true });
  let dir;
  before(() => { dir = mkdtempSync(join(tmpdir(), 'openvfx-video-cli-')); });
  after(() => rmSync(dir, { recursive: true, force: true }));

  test('a timeline that cannot be played exits 2 and says what to fix; --check writes nothing; no ffmpeg is said plainly', () => {
    const bad = join(dir, 'bad.json');
    writeFileSync(bad, JSON.stringify({ width: 320, height: 180, fps: 30, duration: 1, cues: [{ at: 0, play: 'explosion.blst' }] }));
    const r = run(bad, '--out', join(dir, 'bad.webm'));
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /cannot be played:\s+cues\[0\]\.play: no effect "explosion\.blst"\. Did you mean explosion\.blast[,?]/);
    assert.equal(existsSync(join(dir, 'bad.webm')), false);

    const good = join(dir, 'good.json');
    writeFileSync(good, JSON.stringify({ width: 320, height: 180, fps: 30, duration: 2, cues: [{ at: 0, play: 'explosion.blast' }] }));
    const mp4 = run('--check', good, '--out', join(dir, 'good.mp4'));
    assert.equal(mp4.status, 2, mp4.stderr);
    assert.match(mp4.stderr, /An \.mp4 cannot hold transparency/);
    const ok = run(good, '--out', join(dir, 'good.webm'), '--check', '--json');
    assert.equal(ok.status, 0, ok.stderr);
    assert.deepEqual(JSON.parse(ok.stdout), { ok: true, out: join(dir, 'good.webm'), kind: 'webm', frames: 60, notes: [] });
    assert.equal(existsSync(join(dir, 'good.webm')), false);
    // --background gives the clip a colour to be drawn over, and then an .mp4 can hold it.
    const over = run(good, '--background', '#11131b', '--frames', '10-19', '--out', join(dir, 'good.mp4'), '--check', '--json');
    assert.equal(over.status, 0, over.stderr);
    assert.deepEqual(JSON.parse(over.stdout), { ok: true, out: join(dir, 'good.mp4'), kind: 'mp4', frames: 10, notes: [] });

    // With no ffmpeg to be found, a video is refused in plain words that offer what needs none.
    const env = { ...process.env };
    for (const key of Object.keys(env)) if (key.toLowerCase() === 'path') env[key] = dir;
    const none = spawnSync(process.execPath, [join(ROOT, 'tools', 'video.mjs'), good, '--out', join(dir, 'good.webm')], { encoding: 'utf8', windowsHide: true, env });
    assert.equal(none.status, 1, none.stderr);
    assert.match(none.stderr, /ffmpeg was not found on PATH.*write PNG frames, which need none: give --out a folder name/s);
    assert.equal(existsSync(join(dir, 'good.webm')), false);
  });

  test('loadTimeline reads a file, and a file that is wrong throws what to fix', async () => {
    const real = await installed();
    const file = join(dir, 't.json');
    const timeline = { width: 320, height: 180, fps: 30, duration: 2, cues: [{ at: 0, play: 'explosion.blast' }] };
    writeFileSync(file, JSON.stringify(timeline));
    const checked = await loadTimeline(file, real);
    assert.deepEqual([checked.ok, checked.timeline.cues[0].file], [true, 'effects/explosion/blast.ts']);
    writeFileSync(file, JSON.stringify({ ...timeline, cues: [{ at: 0, play: 'explosion.blast', params: { nope: 1 } }] }));
    await assert.rejects(() => loadTimeline(file, real), (error) => error.usage === true && /explosion\.blast has no parameter "nope"/.test(error.message));
    writeFileSync(file, '{ not json');
    await assert.rejects(() => loadTimeline(file, real), /is not JSON/);
    await assert.rejects(() => loadTimeline(join(dir, 'missing.json'), real), /No timeline file/);
  });
});

// ---------------------------------------------------------------- in the browser

const status = await browserStatus();
const skip = status.ok ? false : status.reason;
const noVideo = skip || noFfmpeg;

/** Small and busy: a loop, a sim, five lightning flashes inside one second (the limiter lets three through), a shot. */
const BUSY = {
  width: 160, height: 90, fps: 30, duration: 3, background: 'transparent', theme: 'neon', seed: 5, unit: 12,
  cues: [
    { at: 0, play: 'weather.rain', x: 80, y: 40, stopAt: 2.2 },
    { at: 0.1, play: 'signature.gravity-of-sparks', x: 45, y: 50, stopAt: 2 },
    { at: 0.3, play: 'portal.swirl', x: 120, y: 50, hold: 1.5 },
    { at: 0.5, play: 'lightning.strike', x: 30, y: 60 },
    { at: 0.6, play: 'lightning.strike', x: 60, y: 60 },
    { at: 0.7, play: 'lightning.strike', x: 90, y: 60 },
    { at: 0.8, play: 'lightning.strike', x: 120, y: 60 },
    { at: 0.9, play: 'lightning.strike', x: 140, y: 60 },
    { at: 1.2, play: 'projectile.bolt', x: 20, y: 30, target: [140, 40] },
    { at: 1.62, cue: 'hit.heavy', x: 140, y: 40 },
    { at: 2, play: 'pickup.coin', x: 80, y: 45, text: '+5' },
  ],
};

describe('every frame is a pure function of the timeline and its number', () => {
  let stage;
  let plan;
  let whole;
  before(async () => {
    if (skip) return;
    const { timeline } = checkTimeline(BUSY, await installed());
    plan = framePlan({ fps: timeline.fps, duration: timeline.duration });
    stage = await openStage(timeline);
    const all = Array.from({ length: plan.count }, (_, k) => plan.timesOf(k));
    whole = await stage.frames(all);
  });
  after(async () => { await stage?.close(); });

  test('the clip draws: most frames hold something, and they differ', { skip }, () => {
    const drawn = whole.filter((px) => px.some((v) => v > 8)).length;
    assert.ok(drawn >= plan.count * 0.9, `${drawn} of ${plan.count} frames hold something`);
    assert.ok(new Set(whole.map(hashOf)).size >= plan.count * 0.9);
  });

  test('frame k drawn alone, by a new player, is frame k of the whole clip', { skip }, async () => {
    for (const k of [0, 1, 17, 26, 44, 61, 89]) {
      await stage.reset();
      const [alone] = await stage.frames([plan.timesOf(k)]);
      assert.equal(hashOf(alone), hashOf(whole[k]), `frame ${k} alone differs from frame ${k} in order (${JSON.stringify(difference(alone, whole[k]))})`);
    }
  });

  test('frames asked for out of order are the same frames', { skip }, async () => {
    const order = [70, 12, 55, 13, 3];
    const drawn = await stage.frames(order.map((k) => plan.timesOf(k)));
    order.forEach((k, i) => assert.equal(hashOf(drawn[i]), hashOf(whole[k]), `frame ${k} asked for after frame ${order[i - 1] ?? 'none'}`));
  });

  test('the same timeline draws the same frames a second time', { skip }, async () => {
    await stage.reset();
    const again = await stage.frames(Array.from({ length: plan.count }, (_, k) => plan.timesOf(k)));
    assert.deepEqual(again.map(hashOf), whole.map(hashOf));
  });

  test('a blurred frame is the rounded average of its drawings, and is itself the same alone or in order', { skip }, async () => {
    const blurred = framePlan({ fps: BUSY.fps, duration: BUSY.duration, samples: 4, shutter: 0.5 });
    const k = 40;
    const times = blurred.timesOf(k);
    const parts = await stage.frames(times.map((t) => [t]));
    const [frame] = await stage.frames([times]);
    const wanted = Buffer.alloc(frame.length);
    for (let i = 0; i < wanted.length; i += 1) wanted[i] = Math.floor((parts[0][i] + parts[1][i] + parts[2][i] + parts[3][i] + 2) / 4);
    assert.equal(hashOf(frame), hashOf(wanted));
    // The bolt is in flight at this moment, so the blur is not a still picture four times over.
    assert.notEqual(hashOf(frame), hashOf(parts[0]));
    await stage.reset();
    const inOrder = await stage.frames([38, 39, 40].map((n) => blurred.timesOf(n)));
    assert.equal(hashOf(inOrder[2]), hashOf(frame));
  });

  test('the flash limit is on by default and holds back the fourth flash in a second', { skip }, async () => {
    const { timeline } = checkTimeline({ ...BUSY, flashSafe: false }, await installed());
    const free = await openStage(timeline);
    try {
      const frames = [24, 25, 26, 27, 28, 29];
      const drawn = await free.frames(frames.map((k) => plan.timesOf(k)));
      const changed = frames.filter((k, i) => hashOf(drawn[i]) !== hashOf(whole[k]));
      assert.ok(changed.length > 0, 'with the limit off, the frames after the fourth strike (0.8 s) should hold a flash the limited clip does not');
      // Before the fourth strike the two clips are the same clip.
      const [early] = await free.frames([plan.timesOf(20)]);
      assert.equal(hashOf(early), hashOf(whole[20]));
    } finally {
      await free.close();
    }
  });

  test('--scale draws larger and averages down to the same picture size', { skip }, async () => {
    const { timeline } = checkTimeline(BUSY, await installed());
    const big = await openStage(timeline, { scale: 2 });
    try {
      const [frame] = await big.frames([plan.timesOf(44)]);
      assert.equal(frame.length, BUSY.width * BUSY.height * 4);
      const d = difference(frame, whole[44]);
      assert.ok(d.mean > 0 && d.mean < 6, `the same picture, smoother: mean difference ${d.mean.toFixed(3)} of 255`);
    } finally {
      await big.close();
    }
    await assert.rejects(() => openStage(timeline, { scale: 5 }), /--scale needs a whole number from 1 to 4/);
  });
});

describe('the sound of a clip', () => {
  test('each sound is heard at its moment, a stopped loop falls silent, and the same clip sounds the same twice', { skip }, async () => {
    const { timeline } = checkTimeline({
      width: 192, height: 108, fps: 30, duration: 1.5, unit: 16,
      cues: [{ at: 0, play: 'impact.hit-spark', x: 60, y: 54 }, { at: 0.5, play: 'weather.rain', x: 96, y: 54, stopAt: 0.9 }],
    }, await installed());
    const stage = await openStage(timeline);
    try {
      const heard = await stage.sound();
      assert.deepEqual([heard.rate, heard.channels, heard.events, heard.dropped, heard.warnings], [48000, 2, 2, 0, []]);
      assert.equal(heard.pcm.length, 1.5 * 48000 * 2);
      /** The loudest sample (of 32767) between two moments, and the first moment anything is heard after `from`. */
      const loudest = (from, to) => {
        let max = 0;
        for (let i = Math.round(from * 48000) * 2; i < Math.round(to * 48000) * 2; i += 1) max = Math.max(max, Math.abs(heard.pcm[i]));
        return max;
      };
      const firstAfter = (from) => {
        for (let i = Math.round(from * 48000) * 2; i < heard.pcm.length; i += 1) if (Math.abs(heard.pcm[i]) > 2) return i / 2 / 48000;
        return Infinity;
      };
      // The hit at the very start: heard within 20 ms (5 ms of it is the synthesiser's limiter), and over by 0.3 s.
      assert.ok(firstAfter(0) < 0.02, `the hit at 0 s is first heard at ${firstAfter(0).toFixed(4)} s`);
      assert.ok(loudest(0, 0.1) > 3000, `the hit peaks at ${loudest(0, 0.1)} of 32767`);
      assert.ok(loudest(0.3, 0.5) <= 2, `silence between the hit and the rain, not ${loudest(0.3, 0.5)}`);
      // The rain: not before its cue, within 20 ms of it, sounding while it runs, and silent once its stop has faded.
      const rain = firstAfter(0.3);
      assert.ok(rain >= 0.5 && rain < 0.52, `the rain cued at 0.5 s is first heard at ${rain.toFixed(4)} s`);
      assert.ok(loudest(0.6, 0.9) > 1000, `the rain peaks at ${loudest(0.6, 0.9)} of 32767`);
      assert.ok(loudest(1.3, 1.5) <= 2, `the rain stopped at 0.9 s still sounds at 1.3 s (${loudest(1.3, 1.5)})`);
      const again = await stage.sound();
      assert.equal(hashOf(Buffer.from(again.pcm.buffer, again.pcm.byteOffset, again.pcm.byteLength)), hashOf(Buffer.from(heard.pcm.buffer, heard.pcm.byteOffset, heard.pcm.byteLength)));
    } finally {
      await stage.close();
    }
  });
});

/** A short clip with paint, glow, a ribbon and text, for the files. */
const SHORT = {
  width: 192, height: 108, fps: 30, duration: 1.5, theme: 'neon', seed: 2, unit: 16,
  cues: [
    { at: 0.1, play: 'explosion.blast', x: 60, y: 54 },
    { at: 0.5, play: 'slash.arc', x: 130, y: 60, rotation: -0.4 },
    { at: 0.8, play: 'pickup.coin', x: 140, y: 40, text: '+9' },
  ],
};
const GREY = [128, 128, 128];
const BLACK = [0, 0, 0];

describe('each kind of file holds the frames that were drawn', () => {
  let dir;
  const made = {};
  before(async () => {
    if (noVideo) return;
    dir = mkdtempSync(join(tmpdir(), 'openvfx-video-'));
    const real = await installed();
    const clear = checkTimeline({ ...SHORT, background: 'transparent' }, real).timeline;
    const dark = checkTimeline({ ...SHORT, background: '#11131b' }, real).timeline;
    // One after another: each opens its own browser, and the machine may be busy.
    const render = async (name, timeline, options) => {
      const frames = [];
      const report = await renderTimeline(timeline, { ...options, onFrame: (k, px) => { frames[k] = Buffer.from(px); } });
      made[name] = { report, frames };
    };
    await render('webm', clear, { out: join(dir, 'clip.webm') });
    await render('mp4', dark, { out: join(dir, 'clip.mp4') });
    await render('mov', clear, { out: join(dir, 'clip.mov'), sound: false });
    await render('png', clear, { out: join(dir, 'frames'), frames: { first: 10, last: 19 } });
  });
  after(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

  /** How far a decoded frame is from the drawn one, as a player would show both: over black and over mid grey. */
  const shown = (decoded, drawnStraight) => ({
    black: difference(straightOver(decoded, BLACK), straightOver(drawnStraight, BLACK)),
    grey: difference(straightOver(decoded, GREY), straightOver(drawnStraight, GREY)),
  });

  test('WebM: VP9 with an alpha plane, every frame, Opus sound, and the picture and its transparency decode back', { skip: noVideo }, (t) => {
    const { report, frames } = made.webm;
    assert.deepEqual([report.file.codec, report.file.pixFmt, report.file.width, report.file.height, report.file.frames, report.file.alphaMode], ['vp9', 'yuva420p', 192, 108, 45, true]);
    assert.ok(Math.abs(report.file.duration - 1.5) < 0.05, `duration ${report.file.duration}`);
    assert.equal(report.file.colourSpace, 'bt709');
    assert.ok(report.file.audio && ['opus', 'vorbis'].includes(report.file.audio.codec), JSON.stringify(report.file.audio));
    assert.ok(report.sound.events >= 3 && report.sound.peak > 0.02, JSON.stringify(report.sound));
    assert.deepEqual(report.warnings, []);
    for (const k of [6, 18, 30]) {
      const decoded = decodeFrame(report.out, k, 192, 108);
      const drawn = straightAlpha(frames[k]);
      const d = shown(decoded, drawn);
      t.diagnostic(`webm frame ${k}: over black mean ${d.black.mean.toFixed(3)} max ${d.black.max}, over grey mean ${d.grey.mean.toFixed(3)} max ${d.grey.max}`);
      assert.ok(d.black.mean < 1.5 && d.grey.mean < 1.5, `frame ${k} decodes far from what was drawn: ${JSON.stringify(d)}`);
      // The transparency itself: where nothing was drawn the file is clear, and where the blast is it is not.
      let clear = 0;
      let solid = 0;
      for (let i = 3; i < decoded.length; i += 4) {
        if (drawn[i] === 0 && decoded[i] <= 4) clear += 1;
        if (drawn[i] >= 128 && decoded[i] >= 100) solid += 1;
      }
      const drawnClear = drawn.filter((_, i) => i % 4 === 3 && drawn[i] === 0).length;
      assert.ok(clear >= drawnClear * 0.98, `frame ${k}: ${clear} of ${drawnClear} clear pixels stayed clear`);
      if (k === 6) assert.ok(solid > 50, `frame ${k}: ${solid} solid pixels`);
    }
  });

  test('MP4: H.264 yuv420p over the background colour, every frame, AAC sound, and the colours decode back', { skip: noVideo }, (t) => {
    const { report, frames } = made.mp4;
    assert.deepEqual([report.file.codec, report.file.pixFmt, report.file.width, report.file.height, report.file.frames, report.file.alphaMode], ['h264', 'yuv420p', 192, 108, 45, false]);
    assert.deepEqual([report.file.colourSpace, report.file.colourRange], ['bt709', 'tv']);
    assert.equal(report.file.audio?.codec, 'aac');
    assert.equal(report.alpha, null);
    // The page drew over the colour itself: the frame is opaque, its empty corner is the colour, and it is the
    // transparent clip laid over that colour (to the rounding of doing it in one step or two).
    assert.deepEqual([...frames[0].subarray(0, 4)], [17, 19, 27, 255]);
    for (const k of [6, 18, 30]) {
      assert.ok(frames[k].every((v, i) => i % 4 !== 3 || v === 255), `frame ${k} is opaque`);
      const d = difference(overBackground(frames[k], [0, 0, 0]), overBackground(made.webm.frames[k], rgbOf('#11131b')));
      assert.ok(d.mean < 0.5, `frame ${k} over the colour is not the transparent frame laid over it: ${JSON.stringify(d)}`);
    }
    for (const k of [6, 18, 30]) {
      const decoded = decodeFrame(report.out, k, 192, 108);
      const rgb = Buffer.alloc(192 * 108 * 3);
      for (let i = 0, o = 0; i < decoded.length; i += 4, o += 3) decoded.copy(rgb, o, i, i + 3);
      const d = difference(rgb, overBackground(frames[k], rgbOf('#11131b')));
      t.diagnostic(`mp4 frame ${k}: mean ${d.mean.toFixed(3)} max ${d.max}`);
      assert.ok(d.mean < 1.5, `frame ${k} decodes far from what was drawn: ${JSON.stringify(d)}`);
    }
    // The background itself comes back as the colour asked for: the conversion to and from the file's colours is right.
    const corner = decodeFrame(report.out, 0, 192, 108).subarray(0, 3);
    assert.ok(difference(corner, Buffer.from([17, 19, 27])).max <= 1, `the corner of frame 0 is ${[...corner]}, wanted 17, 19, 27`);
  });

  test('MOV: ProRes 4444 with alpha, no sound when asked for none, and the picture decodes back', { skip: noVideo }, (t) => {
    const { report, frames } = made.mov;
    assert.deepEqual([report.file.codec, report.file.width, report.file.height, report.file.frames, report.file.audio], ['prores', 192, 108, 45, null]);
    assert.match(report.file.pixFmt, /^yuva444p1[02]le$/);
    assert.equal(report.sound, null);
    for (const k of [6, 30]) {
      const d = shown(decodeFrame(report.out, k, 192, 108), straightAlpha(frames[k]));
      t.diagnostic(`mov frame ${k}: over black mean ${d.black.mean.toFixed(3)} max ${d.black.max}, over grey mean ${d.grey.mean.toFixed(3)} max ${d.grey.max}`);
      assert.ok(d.black.mean < 1 && d.grey.mean < 1, `frame ${k} decodes far from what was drawn: ${JSON.stringify(d)}`);
    }
  });

  test('PNG frames: part of the clip, named by frame number, exactly the pixels drawn, with its own sound', { skip: noVideo }, () => {
    const { report, frames } = made.png;
    const names = readdirSync(report.out).sort();
    assert.deepEqual(names, [...Array.from({ length: 10 }, (_, i) => `frame-000${10 + i}.png`), 'sound.wav']);
    for (const k of [10, 15, 19]) {
      const png = decodePng(readFileSync(join(report.out, `frame-000${k}.png`)));
      assert.deepEqual([png.width, png.height], [192, 108]);
      assert.deepEqual(Buffer.from(png.data), straightAlpha(frames[k]));
      // The same frames as the whole clip drew for the WebM: a part of a clip is that part.
      assert.equal(hashOf(frames[k]), hashOf(made.webm.frames[k]));
    }
    const wav = readFileSync(join(report.out, 'sound.wav'));
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.readUInt32LE(40), Math.round((10 / 30) * 48000) * 4, 'ten frames of stereo 16-bit sound at 48 kHz');
    let loud = 0;
    for (let i = 44; i < wav.length; i += 2) loud = Math.max(loud, Math.abs(wav.readInt16LE(i)));
    assert.ok(loud > 300, `the blast is still sounding in frames 10 to 19 (peak ${loud} of 32767)`);
  });

  test('the same clip twice makes the same frames, whatever file they go to', { skip: noVideo }, () => {
    assert.deepEqual(made.mov.frames.map(hashOf), made.webm.frames.map(hashOf));
  });
});
