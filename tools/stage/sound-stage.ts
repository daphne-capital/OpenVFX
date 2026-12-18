// Runs inside headless Chrome for tools/sound-check.mjs: renders the built-in synth through OfflineAudioContexts
// and hands the samples back as base64 Float32 so the tool can measure them. The asset* functions play the game's own
// audio (SoundEvent.asset) through the synth: a buffer, a file by URL (served by the tool from a local file), a looping
// one ended through the core's soundStop, and files that cannot be loaded.
import { createVfx } from '../../core/player.ts';
import { SOUND_NAMES } from '../../core/types.ts';
import type { SoundEvent, SoundName } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { createSynth, describeSound } from '../../hosts/sound.ts';
import type { SoundInput, Synth, SynthOptions } from '../../hosts/sound.ts';
import { THEMES } from '../../themes/index.ts';

const RATE = 48000;

interface Rendered {
  pcm: string;
  /** Voices counted right after the plays, and after rendering finished. */
  playingBefore: number;
  playingAfter: number;
}

function encode(data: Float32Array): string {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function render(
  seconds: number,
  opts: SynthOptions,
  act: (s: Synth) => void,
  extra: { stopAt?: number; stopId?: number } = {},
): Promise<Rendered> {
  const ctx = new OfflineAudioContext(1, Math.round(seconds * RATE), RATE);
  const synth = createSynth({ ...opts, context: ctx });
  act(synth);
  const playingBefore = synth.playing;
  if (extra.stopAt !== undefined) {
    const id = extra.stopId ?? 1;
    void ctx.suspend(extra.stopAt).then(() => {
      synth.stop(id);
      return ctx.resume();
    });
  }
  const buf = await ctx.startRendering();
  // 'ended' events are delivered after rendering; give them a moment before counting voices.
  await new Promise((r) => setTimeout(r, 100));
  const out = { pcm: encode(buf.getChannelData(0)), playingBefore, playingAfter: synth.playing };
  synth.dispose();
  return out;
}

let rt: Synth | null = null;

/**
 * A stand-in for the game's own audio. `shaped`: a tone in a Hann window, for one-shots. Otherwise a steady sine with a
 * whole number of cycles, so it loops without a seam.
 */
function toneBuffer(ctx: BaseAudioContext, seconds: number, hz: number, peak: number, shaped: boolean): AudioBuffer {
  const n = Math.round(seconds * ctx.sampleRate);
  const b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i += 1) {
    const w = shaped ? 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)) : 1;
    d[i] = peak * w * Math.sin((2 * Math.PI * hz * i) / ctx.sampleRate);
  }
  return b;
}

/** A full sound event, as the core sends it, for `name` with the game's own audio. */
const assetEvent = (name: SoundName, id: number, asset: SoundEvent['asset'], more: Partial<SoundEvent> = {}): SoundEvent =>
  ({ name, pitch: 1, volume: 1, bright: 0.5, loop: false, id, x: 0, y: 0, z: 0, asset, ...more });

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const RAW: SynthOptions = { volume: 1, limiter: false };

/** Render `seconds` with a synth on a new offline context; `act` may be async (it runs before rendering starts). */
async function renderWith(seconds: number, opts: SynthOptions, act: (s: Synth, ctx: OfflineAudioContext) => void | Promise<void>): Promise<Rendered> {
  const ctx = new OfflineAudioContext(1, Math.round(seconds * RATE), RATE);
  const synth = createSynth({ ...opts, context: ctx });
  await act(synth, ctx);
  const playingBefore = synth.playing;
  const buf = await ctx.startRendering();
  await wait(100);
  const out = { pcm: encode(buf.getChannelData(0)), playingBefore, playingAfter: synth.playing };
  synth.dispose();
  return out;
}

const api = {
  names: (): readonly SoundName[] => SOUND_NAMES,
  describe: (name: SoundName) => describeSound(name),
  rate: RATE,

  /** Count actual graph allocations after warming the shared bus, including modulation sources. */
  async nodeCounts(loop = false, busy = false): Promise<Record<string, number>> {
    const ctx = new OfflineAudioContext(1, RATE, RATE);
    let count = 0;
    for (const key of Object.getOwnPropertyNames(BaseAudioContext.prototype)) {
      if (!key.startsWith('create') || key === 'createBuffer') continue;
      const factory = Reflect.get(ctx, key);
      if (typeof factory !== 'function') continue;
      Object.defineProperty(ctx, key, { value: (...args: unknown[]) => {
        count++;
        return Reflect.apply(factory, ctx, args);
      } });
    }
    const result: Record<string, number> = {};
    for (const name of SOUND_NAMES) {
      const synth = createSynth({ context: ctx, rateLimit: 0 });
      await synth.resume();
      if (busy) for (let i = 0; i < 8; i++) synth.play({ name: 'pop', id: 10 + i });
      count = 0;
      synth.play({ name, loop });
      result[name] = count;
      synth.dispose();
    }
    return result;
  },

  /** Paired dry renders let the meter subtract the impact and measure just the loop bus. */
  async duck(loop: boolean, impact: boolean): Promise<string> {
    const ctx = new OfflineAudioContext(1, RATE, RATE);
    const synth = createSynth({ ...RAW, room: 0, context: ctx });
    try {
      if (loop) synth.play({ name: 'rain', id: 1, loop: true });
      void ctx.suspend(0.4).then(() => {
        if (impact) synth.play({ name: 'heavy', id: 2 });
        return ctx.resume();
      });
      return encode((await ctx.startRendering()).getChannelData(0));
    } finally {
      synth.dispose();
    }
  },

  async expressive(e: SoundInput, room: number): Promise<string> {
    return (await render(0.8, { ...RAW, room }, (s) => s.play(e))).pcm;
  },

  /** Replay the player's actual event directly to check the handle-to-motion bridge. */
  async followed(): Promise<{ actual: string; direct: string }> {
    const motion = { seed: 7.5, scale: 1.8, intensity: 1.6 };
    const events: SoundEvent[] = [];
    const actual = await render(0.8, RAW, (s) => {
      const theme = THEMES[0];
      if (!theme) throw new Error('no theme');
      const vfx = createVfx({ theme, effects: EFFECTS, on: {
        sound(e) { events.push(e); s.callbacks.sound(e); }, soundStop: s.callbacks.soundStop,
      } });
      s.follow(vfx.play('impact.hit-spark', motion), motion);
      vfx.update(1 / 60);
    });
    if (!events.length) throw new Error('no player event');
    const direct = await render(0.8, RAW, (s) => {
      for (const e of events) s.play({ ...e, ...motion });
    });
    return { actual: actual.pcm, direct: direct.pcm };
  },

  /** One sound at pitch 1, volume 1: raw (master 1, no limiter) and as heard (default settings). */
  async oneShot(name: SoundName): Promise<{ pre: Rendered; post: Rendered; master: number }> {
    const e = { name, pitch: 1, volume: 1, loop: false, id: 1, x: 0, y: 0, z: 0 };
    const pre = await render(2.2, { volume: 1, limiter: false }, (s) => s.play(e));
    let master = 0;
    const post = await render(2.2, {}, (s) => {
      master = s.volume;
      s.play(e);
    });
    return { pre, post, master };
  },

  /**
   * Gain (dB) and delay (samples) of the synth's output stage for a quiet tone fed into its bus at master 1:
   * what "no limiting" looks like, so the tool can measure limiting from the audio.
   */
  async makeup(): Promise<{ db: number; delay: number }> {
    const ctx = new OfflineAudioContext(1, RATE, RATE);
    const synth = createSynth({ context: ctx, volume: 1 });
    synth.play({ name: 'hit', volume: 0 });
    const lim = synth.input;
    if (!lim) throw new Error('no output stage');
    const tone = ctx.createOscillator();
    tone.frequency.value = 500;
    const amp = ctx.createGain();
    amp.gain.value = 0.05;
    tone.connect(amp).connect(lim);
    tone.start();
    const x = (await ctx.startRendering()).getChannelData(0);
    let e = 0;
    for (let i = RATE / 5; i < RATE; i += 1) e += (x[i] ?? 0) ** 2;
    let delay = 0;
    while (delay < x.length && Math.abs(x[delay] ?? 0) < 1e-9) delay += 1;
    synth.dispose();
    return { db: 20 * Math.log10(Math.sqrt(e / (RATE - RATE / 5)) / (0.05 / Math.SQRT2)), delay: delay - 1 };
  },

  /** A looping sound at default settings, stopped at `stopAt` seconds, rendered for `seconds`. */
  loop(name: SoundName, stopAt: number, seconds: number): Promise<Rendered> {
    return render(seconds, {}, (s) => s.play({ name, pitch: 1, volume: 1, loop: true, id: 1 }), { stopAt, stopId: 1 });
  },

  /** One sound at another pitch, raw (master 1, no limiter). */
  pitched(name: SoundName, pitch: number): Promise<Rendered> {
    return render(2.2, { volume: 1, limiter: false }, (s) => s.play({ name, pitch, volume: 1, id: 1 }));
  },

  /** Draw spectrograms (dB rows, low to high, per column) into one labelled PNG. */
  sheet(items: { name: string; seconds: number; cols: number[][] }[]): string {
    const cellW = 380;
    const cellH = 110;
    const per = 3;
    const canvas = document.createElement('canvas');
    canvas.width = per * cellW;
    canvas.height = Math.ceil(items.length / per) * cellH;
    const g = canvas.getContext('2d');
    if (!g) throw new Error('no 2d canvas');
    g.fillStyle = '#0b0d12';
    g.fillRect(0, 0, canvas.width, canvas.height);
    items.forEach((it, n) => {
      const x0 = (n % per) * cellW + 10;
      const y0 = Math.floor(n / per) * cellH + 18;
      const h = it.cols[0]?.length ?? 0;
      it.cols.forEach((col, i) => {
        col.forEach((v, j) => {
          const t = Math.max(0, Math.min(1, (v + 70) / 70));
          g.fillStyle = `rgb(${Math.round(255 * Math.min(1, t * 1.6))},${Math.round(255 * Math.max(0, t * 1.6 - 0.6))},${Math.round(255 * Math.max(0, t * 2 - 1.4) + 60 * t)})`;
          g.fillRect(x0 + i * 2, y0 + (h - 1 - j), 2, 1);
        });
      });
      g.fillStyle = '#d8dde8';
      g.font = '12px sans-serif';
      g.fillText(`${it.name}  ${it.seconds.toFixed(2)} s  (60 Hz..16 kHz log, 10 ms columns)`, x0, y0 - 5);
    });
    return canvas.toDataURL('image/png');
  },

  /** Real-time path: make a synth with no context and ask for a one-shot and a loop before any user gesture. */
  realtimeSetup(): { context: string; state: string; playing: number } {
    rt = createSynth();
    rt.play({ name: 'hit', id: 1 });
    rt.play({ name: 'portal', loop: true, id: 5 });
    const b = document.createElement('button');
    b.id = 'go';
    b.textContent = 'go';
    b.onclick = (): void => void rt?.resume();
    document.body.append(b);
    return { context: rt.context ? rt.context.constructor.name : 'none', state: rt.context?.state ?? 'none', playing: rt.playing };
  },

  /**
   * Requests made while a context is suspended: a one-shot older than 0.3 s is dropped on resume, a fresh one and a
   * loop play. Suspends the context by hand, so it does not depend on the browser's autoplay policy.
   */
  async suspendedPath(): Promise<{ whileSuspended: number; afterResume: number; afterStop: number }> {
    const s = createSynth();
    await s.resume();
    const c = s.context;
    if (!(c instanceof AudioContext)) throw new Error('expected a real-time context');
    await c.suspend();
    s.play({ name: 'hit', id: 1 });
    s.play({ name: 'charge', loop: true, id: 2 });
    await new Promise((r) => setTimeout(r, 450));
    s.play({ name: 'coin', id: 3 });
    const whileSuspended = s.playing;
    await s.resume();
    const afterResume = s.playing;
    s.stop(2);
    await new Promise((r) => setTimeout(r, 800));
    const afterStop = s.playing;
    s.dispose();
    return { whileSuspended, afterResume, afterStop };
  },

  /** After the click: the stale one-shot should be dropped, the loop running; then stop it and dispose. */
  async realtimeCheck(): Promise<{ state: string; playing: number; afterStop: number; afterDispose: string }> {
    const s = rt;
    if (!s) throw new Error('realtimeSetup first');
    await new Promise((r) => setTimeout(r, 200));
    const state = s.context?.state ?? 'none';
    const playing = s.playing;
    s.volume = 0.3;
    s.muted = true;
    s.muted = false;
    s.stop(5);
    await new Promise((r) => setTimeout(r, 700));
    const afterStop = s.playing;
    const ctx = s.context;
    s.dispose();
    await new Promise((r) => setTimeout(r, 100));
    return { state, playing, afterStop, afterDispose: ctx?.state ?? 'none' };
  },

  /** Several sounds at once at volume 1 and a given master volume, with or without the limiter. */
  stack(names: SoundName[], master: number, limiter: boolean): Promise<Rendered> {
    return render(2.2, { volume: master, limiter }, (s) => names.forEach((name, i) => s.play({ name, volume: 1, id: i + 1 })));
  },

  /** The same name fired `times` times in one instant. */
  burst(name: SoundName, times: number): Promise<Rendered> {
    return render(1, { volume: 1, limiter: false }, (s) => {
      for (let i = 0; i < times; i += 1) s.play({ name, id: i + 1 });
    });
  },

  /** `count` plays with no rate limit, to see the voice cap and the release of finished voices. */
  crowd(name: SoundName, count: number): Promise<Rendered> {
    return render(1, { rateLimit: 0 }, (s) => {
      for (let i = 0; i < count; i += 1) s.play({ name, id: i + 1 });
    });
  },

  // ------------------------------------------------ the game's own audio

  /**
   * The game's own audio as an AudioBuffer (a 0.3 s, 660 Hz tone peaking at 0.5), sent as the core sends it, raw
   * (master 1, no limiter). Returns the render and the buffer's own samples.
   */
  async assetBuffer(pitch: number, volume: number): Promise<{ out: Rendered; source: string }> {
    let source = '';
    const out = await renderWith(1, RAW, (s, ctx) => {
      const buffer = toneBuffer(ctx, 0.3, 660, 0.5, true);
      source = encode(buffer.getChannelData(0));
      s.callbacks.sound(assetEvent('hit', 1, { buffer }, { pitch, volume }));
    });
    return { out, source };
  },

  /**
   * The same buffer through the core: impact.hit-spark with `sounds: { hit: { buffer, volume: 0.5 } }` and the synth as
   * its sound host. Returns the render and the event the core sent.
   */
  async assetViaCore(): Promise<{ out: Rendered; event: Omit<SoundEvent, 'asset'> & { asset: string } }> {
    let event: SoundEvent | null = null;
    const out = await renderWith(1, RAW, (s, ctx) => {
      const theme = THEMES.find((t) => t.id === 'neon') ?? THEMES[0];
      if (!theme) throw new Error('no theme');
      const buffer = toneBuffer(ctx, 0.3, 660, 0.5, true);
      const vfx = createVfx({ theme, effects: EFFECTS, seed: 7, on: { sound: (e) => { event = e; s.callbacks.sound(e); }, soundStop: s.callbacks.soundStop } });
      vfx.play('impact.hit-spark', { x: 0, y: 0, seed: 1, sounds: { hit: { buffer, volume: 0.5 } } });
      vfx.update(1 / 60);
    });
    const e = event as SoundEvent | null;
    if (!e) throw new Error('the core sent no sound');
    return { out, event: { ...e, asset: e.asset?.buffer instanceof AudioBuffer ? 'AudioBuffer' : String(e.asset) } };
  },

  /** The game's own audio by URL, preloaded, then played at `volume`, raw. Returns the render and what preload() said. */
  async assetUrl(url: string, volume: number): Promise<{ out: Rendered; failed: string[]; warnings: string[] }> {
    let failed: string[] = [];
    const warnings: string[] = [];
    const out = await renderWith(1, { ...RAW, warn: (m) => warnings.push(m) }, async (s) => {
      failed = await s.preload([url]);
      s.callbacks.sound(assetEvent('hit', 1, { url }, { volume }));
    });
    return { out, failed, warnings };
  },

  /**
   * A looping sound of the game's own through the core: weather.rain with `sounds: { rain: { buffer } }` (a steady
   * 660 Hz sine at 0.4, 0.25 s, seamless), stopped with handle.stop() at `stopAt`, rendered for `seconds`.
   */
  async assetLoop(stopAt: number, seconds: number): Promise<{ out: Rendered; volume: number; pitch: number; loop: boolean; asset: boolean; handle: number; stops: number[] }> {
    let sent: SoundEvent | null = null;
    const stops: number[] = [];
    let handle = 0;
    const out = await renderWith(seconds, RAW, (s, ctx) => {
      const theme = THEMES.find((t) => t.id === 'neon') ?? THEMES[0];
      if (!theme) throw new Error('no theme');
      const buffer = toneBuffer(ctx, 0.25, 660, 0.4, false);
      const vfx = createVfx({
        theme, effects: EFFECTS, seed: 7,
        on: {
          sound: (e) => { if (e.loop) sent = e; s.callbacks.sound(e); },
          soundStop: (id) => { stops.push(id); s.callbacks.soundStop(id); },
        },
      });
      const h = vfx.play('weather.rain', { x: 0, y: 0, seed: 1, sounds: { rain: { buffer } } });
      handle = h.id;
      vfx.update(1 / 60);
      void ctx.suspend(stopAt).then(() => {
        h.stop();
        vfx.update(1 / 60);
        return ctx.resume();
      });
    });
    const e = sent as SoundEvent | null;
    return { out, volume: e?.volume ?? 0, pitch: e?.pitch ?? 0, loop: e?.loop ?? false, asset: e?.asset?.buffer instanceof AudioBuffer, handle, stops };
  },

  /**
   * Files that cannot be loaded and a buffer that is not one: each is reported once through `warn`, nothing throws, and
   * the built-in sound plays in its place. `late` is asked for before anything was loaded, so it fails while waiting.
   * The render is compared by the tool with `builtIns`, the same built-in sounds played plainly.
   */
  async assetBroken(missing: string, garbage: string, late: string): Promise<{ out: Rendered; failed: string[]; warnings: string[]; threw: string | null }> {
    let failed: string[] = [];
    let threw: string | null = null;
    const warnings: string[] = [];
    const out = await renderWith(1.5, { ...RAW, warn: (m) => warnings.push(m) }, async (s) => {
      try {
        s.callbacks.sound(assetEvent('heavy', 6, { url: late }));
        failed = await s.preload([missing, garbage, late]);
        s.callbacks.sound(assetEvent('hit', 1, { url: missing }));
        s.callbacks.sound(assetEvent('hit', 2, { url: missing }));
        s.callbacks.sound(assetEvent('coin', 3, { url: garbage }));
        s.callbacks.sound(assetEvent('zap', 4, { buffer: { not: 'an AudioBuffer' } }));
        s.callbacks.sound(assetEvent('sparkle', 5, { buffer: 42 }));
      } catch (error) {
        threw = String(error);
      }
    });
    return { out, failed, warnings, threw };
  },

  /** What assetBroken should sound like: the built-in sounds it falls back to, with the same ids. */
  builtIns(): Promise<Rendered> {
    return renderWith(1.5, RAW, (s) => {
      const plain: SoundInput[] = [
        { name: 'heavy', id: 6 }, { name: 'hit', id: 1 }, { name: 'coin', id: 3 }, { name: 'zap', id: 4 }, { name: 'sparkle', id: 5 },
      ];
      for (const e of plain) s.play(e);
    });
  },

  /**
   * Real time, with files still loading. `fast` arrives at once: a one-shot asked for before it was loaded plays when it
   * lands. `slow` and `slower` take 0.7 s: a one-shot asked for then is dropped as stale, a loop starts when its file
   * lands, and a loop stopped before its file lands never starts.
   */
  async assetLoading(fast: string, slow: string, slower: string): Promise<{ waitingAtOnce: number; fastPlayedAfterMs: number; mostWhileSlow: number; afterSlow: number; afterStop: number; warnings: string[] }> {
    const warnings: string[] = [];
    const s = createSynth({ volume: 0.2, warn: (m) => warnings.push(m) });
    await s.resume();
    s.play({ name: 'hit', id: 1, asset: { url: fast } });
    const waitingAtOnce = s.playing;
    const t0 = performance.now();
    let fastPlayedAfterMs = -1;
    while (performance.now() - t0 < 1000) {
      if (s.playing > 0) {
        fastPlayedAfterMs = performance.now() - t0;
        break;
      }
      await wait(5);
    }
    // Let the short fast one-shot end, so only what the slow files bring is counted.
    await wait(600);
    s.play({ name: 'coin', id: 2, asset: { url: slow } });
    s.play({ name: 'rain', id: 3, loop: true, asset: { url: slow } });
    s.play({ name: 'portal', id: 4, loop: true, asset: { url: slower } });
    s.stop(4);
    // Watched all the way: a stale one-shot played when its file lands would sound for 0.4 s and then be gone.
    let mostWhileSlow = 0;
    const t1 = performance.now();
    while (performance.now() - t1 < 1400) {
      mostWhileSlow = Math.max(mostWhileSlow, s.playing);
      await wait(5);
    }
    const afterSlow = s.playing;
    s.stop(3);
    await wait(500);
    const afterStop = s.playing;
    s.dispose();
    return { waitingAtOnce, fastPlayedAfterMs, mostWhileSlow, afterSlow, afterStop, warnings };
  },
};

declare global {
  interface Window { __sound: typeof api }
}
window.__sound = api;
