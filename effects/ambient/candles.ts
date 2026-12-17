import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { candleFlame, candleWax } from '../../shapes/ambient-candles.ts';

type Params =
  | 'height' | 'width' | 'lean' | 'draftSpeed' | 'gust' | 'recovery' | 'flicker' | 'flickerRate'
  | 'halo' | 'smoke' | 'flecks' | 'air' | 'candle';

// One cycle of the cue: the door opens, the flame is bent over, the door shuts, the flame stands up and wobbles.
// A multiple of 1/3 s so the stepped themes close the loop exactly.
const PERIOD = 3;
// Seconds into the cycle when the door opens.
const OPENS = 0.35;
// The flame's quad is this many times the flame height, so a flame bent a long way over stays inside it.
const ROOM = 1.2;
// Where the flame stands in its quad (base) and how tall it is in it, as fractions of the quad's half-size.
const BASE = -0.7;
const LEN = 1 / ROOM;
// The wick's top in world units: the flame starts here.
const WICK = 0.1;
// Top of the wax in its quad.
const TOP = 0.84;

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Both versions share one builder; `calm` is the reduced-motion one: the flame leans slowly and never shivers. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { height: H, width: Wd, lean: leanDeg, draftSpeed: ds, gust, recovery, halo: haloK, candle } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flicker = calm ? 0 : fx.p.flicker;
  const flat = fx.look.solid > 0;
  const Q = ROOM * H;
  const lenUv = LEN;
  // The tip leans over by this much of the flame's own length at full draft.
  const tipUv = lenUv * 0.78 * Math.sin((leanDeg * Math.PI) / 180);
  // Flicker rate in whole cycles per period, so the loop closes.
  const n1 = Math.max(1, Math.round(fx.p.flickerRate * PERIOD));
  const n2 = Math.max(2, Math.round(n1 * 1.7));
  const tau = Math.PI * 2;

  // How far the flame is bent at time t into the cycle: 0 upright, 1 fully bent, a little past either way while it
  // settles. The game can drive it live (handle.set('draft', 0..1)); without that the door opens by itself.
  const auto = (t: number): number => {
    const x = t - OPENS;
    if (x < 0) return 0;
    const held = (s: number): number =>
      1 - Math.exp(-s * 11 * ds) + (calm ? 0 : 0.12 * Math.sin(tau * 3 * ds * s) * Math.exp(-s * 6) + 0.05 * Math.sin(tau * 3.7 * s) * Math.min(1, s * 4));
    if (x < gust) return held(x);
    const y = x - gust;
    const swing = calm ? 0 : recovery * 0.32 * Math.sin(tau * 2.4 * ds * y) * Math.exp(-y * 2.8 * ds);
    return held(gust) * Math.exp(-y * 7 * ds) - swing;
  };
  const draftAt = (t: number): number => {
    const live = fx.input('draft', -1);
    return live >= 0 ? clamp(live, 0, 1.2) : auto(t);
  };

  // Everything the flame, the glow and the smoke need at time t into the cycle.
  const state = (u: number): { d: number; len: number; off: number; wag: number; wid: number; tipX: number; tipY: number; live: number } => {
    const t = u * PERIOD;
    const d = draftAt(t);
    const dc = clamp(d, 0, 1);
    const jig = Math.sin(tau * n1 * u + 1.3) * 0.6 + Math.sin(tau * n2 * u + 0.4) * 0.4;
    const jig2 = Math.sin(tau * n2 * u + 2.1) * 0.55 + Math.sin(tau * (n1 + 1) * u) * 0.45;
    // A blown flame is lower, thinner, and shivers more.
    const len = lenUv * (1 - 0.3 * clamp(d, 0, 1.2)) * (1 + flicker * 0.055 * jig2);
    const off = d * tipUv;
    const wag = flicker * 0.06 * jig * (1 + 1.6 * dc);
    const wid = 0.24 * Wd * (1 - 0.05 * dc) * (1 + flicker * 0.04 * jig);
    return { d, len, off, wag, wid, tipX: (off + wag) * Q, tipY: WICK + len * Q, live: dc };
  };

  // ---- the wax: a stick standing on the origin line, wick at its top. A reduced stick is just shorter.
  const wax = 0.9 * candle;
  const Hq = wax / (0.94 + TOP);
  fx.shape(candleWax, {
    name: 'wax', size: [0.5, Hq], pos: [0, -TOP * Hq], color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
    p: { top: TOP, w: 0.5, drip: 0.35 }, close: { size: keys([0, 1], [0.55, 1], [0.85, 0]) },
  });

  // ---- the glow the flame throws: a soft pool of light that breathes with the flame and dims when it is bent flat.
  const R = 1.25 * haloK;
  const breathe = (u: number): number => {
    const s = state(u);
    return clamp(0.8 - 0.3 * s.live + (s.len / lenUv - 1) * 1.2, 0.3, 1.1);
  };
  if (flat) {
    // No see-through light in a flat style: a solid pool of the deep colour, drawn behind the flame.
    fx.shape(disc, {
      name: 'halo', size: R, pos: [0, WICK + 0.45 * H], color: 'secondary', color2: 'secondary', alpha: 0.28, glow: 0,
      p: { radius: (u) => 0.55 + 0.1 * (breathe(u) - 0.8), hole: 0, bloom: 0 }, close: { size: keys([0, 1], [0.5, 0]) },
    });
  } else {
    fx.shape(glow, {
      name: 'halo', size: R, pos: [0, WICK + 0.45 * H], color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => 0.55 * breathe(u), p: { power: 1.3 }, close: { alpha: keys([0, 1], [0.7, 0]) },
    });
  }
  fx.light({ name: 'halo', color: 'primary', radius: 3 * haloK, pos: [0, WICK + 0.4 * H], intensity: (u) => 0.9 * breathe(u) });

  // ---- the air: pale streaks that run across the room toward the gap while the door is open. Without a game
  // driving the draft they come in one burst each cycle; with one they run as long as the draft does.
  // Longest life of an air streak: shorter at high speed to keep the reach, and a whole share of the period.
  const maxAir = PERIOD / Math.ceil(PERIOD / (0.5 / Math.max(1, ds)));
  const air: [number, number] = [0.68 * maxAir, maxAir];
  const driven = (): boolean => fx.input('draft', -1) >= 0;
  if (!calm) {
    fx.sprites({
      name: 'air', at: OPENS, emit: gust * 0.8, sprite: 'spark', count: fx.p.air * k, life: air,
      from: { shape: 'box', w: 0.3, h: 2.2, at: [-2.1, 0.55 * H + 0.1] }, dir: 0, spread: 0.1, speed: [5 * ds, 8 * ds],
      size: [0.04, 0.06], aspect: [4, 7], sizeOver: fall(0.4), alphaOver: fade(0.2, 0.5), color: ['secondary', 'accent'], glow: 0.5,
      each: (p) => { if (driven()) p.size = 0; },
    });
    fx.sprites({
      name: 'air', sprite: 'spark', rate: fx.p.air * 2.2 * k, life: air, from: { shape: 'box', w: 0.3, h: 2.2, at: [-2.1, 0.55 * H + 0.1] },
      dir: 0, spread: 0.1, speed: [5 * ds, 8 * ds], size: [0.04, 0.06], aspect: [4, 7], sizeOver: fall(0.4),
      alphaOver: fade(0.2, 0.5), color: ['secondary', 'accent'], glow: 0.5,
      each: (p) => { p.size *= clamp((fx.input('draft', -1) - 0.15) * 4, 0, 1); },
    });
  }

  // ---- the flame itself: three nested teardrops, rim, body and heart, bent over by the draft.
  const FlameClose = (): Record<string, (u: number) => number> => ({
    len: keys([0, 1], [0.7, 0]), wid: keys([0, 1], [0.55, 0]), lean: keys([0, 1], [0.5, 0]), wag: keys([0, 1], [0.3, 0]),
  });
  fx.shape(candleFlame, {
    name: 'flame', size: Q, pos: [0, WICK + -BASE * Q], color: 'secondary', color2: 'primary', color3: 'core', glow: 0.9,
    p: {
      base: BASE,
      len: (u) => state(u).len,
      wid: (u) => state(u).wid,
      lean: (u) => state(u).off,
      wag: (u) => state(u).wag,
      hot: 1,
    },
    close: { size: keys([0, 1], [0.6, 1], [0.9, 0]), p: FlameClose() },
  });

  // ---- the flecks: embers shaken loose that the draft carries toward the gap.
  if (!calm) {
    const tipAt: [number, number] = [0.3 * H, WICK + 0.8 * H];
    fx.sprites({
      name: 'flecks', at: OPENS + 0.05, emit: gust * 0.7, sprite: 'mote', count: fx.p.flecks * k, life: [0.5, 0.9],
      from: { shape: 'box', w: 0.25, h: 0.35, at: tipAt }, dir: Math.PI / 2, spread: 1.4, speed: [0.3, 1.1], gravity: [5, 1.4], drag: 0.6,
      size: [0.035, 0.07], sizeOver: fall(0.3), alphaOver: fade(0.1, 0.5), color: ['core', 'primary', 'accent'], glow: 1,
      each: (p) => { if (driven()) p.size = 0; },
    });
    fx.sprites({
      name: 'flecks', sprite: 'mote', rate: fx.p.flecks * 2 * k, life: [0.5, 1], from: { shape: 'box', w: 0.25, h: 0.35, at: tipAt },
      dir: Math.PI / 2, spread: 1.4, speed: [0.3, 1.1], gravity: [5, 1.4], drag: 0.6, size: [0.035, 0.07], sizeOver: fall(0.3),
      alphaOver: fade(0.1, 0.5), color: ['core', 'primary', 'accent'], glow: 1,
      each: (p) => { p.size *= clamp((fx.input('draft', -1) - 0.3) * 3, 0, 1); },
    });
  }

  // ---- the smoke: a thin wisp that leaves the tip and is laid over toward the gap while the flame is bent.
  const wisp = (phase: number): void => {
    const sm = fx.p.smoke;
    const w = (u: number): number => (u * 2 + phase) % 1;
    fx.ribbon({
      name: 'smoke', dur: PERIOD, color: 'accent', glow: 0.4, segments: 14,
      path: (s, u) => {
        const st = state(u);
        const drift = st.live * s * s * 1.5 + 0.1 * s * Math.sin(u * tau * 4 + s * 6 + phase * 5);
        return [st.tipX + drift, st.tipY + 0.05 + s * (0.95 - 0.3 * st.live)];
      },
      head: (u) => clamp(w(u) * 1.7, 0, 1),
      tail: (u) => clamp(w(u) * 1.7 - 0.7, 0, 1),
      width: (u) => 0.075 * sm * (0.7 + 0.7 * state(u).live) * (flat ? 1.2 : 1),
      taper: (s) => Math.sin(Math.PI * s) ** 0.8,
    });
  };
  wisp(0);
  wisp(0.5);
  // When it is put out: one last wisp rises from the wick.
  fx.ribbon({
    name: 'smoke', when: 'stop', dur: 0.7, color: 'accent', glow: 0.4, segments: 14,
    path: (s, u) => [0.1 * s + 0.2 * s * Math.sin(s * 7 + u * 6), WICK + 0.1 + s * (0.5 + 0.7 * u)],
    head: ramp(0, 1, ease.out), tail: (u) => clamp((u - 0.15) / 0.65, 0, 1), width: ramp(0.06 * fx.p.smoke, 0.03 * fx.p.smoke),
    taper: (s) => Math.sin(Math.PI * s) ** 0.8,
  });

  fx.sound('whoosh', { at: OPENS, volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.candles',
  title: 'Candles, Lanterns and Small Flames',
  category: 'ambient',
  kind: 'flame',
  objects: ['wax'],
  use: 'A candle flame stands in a room and a door draft bends it sharply toward the gap, then it stands upright again with a small wobble; the game can drive the draft live.',
  find: {
    en: ['candle', 'candle flame', 'door draft', 'flame bends', 'lantern flame', 'small flame', 'flickering candle', 'draught', 'wind candle'],
    zh: ['蜡烛', '烛火', '穿堂风', '火苗摇曳', '灯笼', '小火苗'],
  },
  events: ['fire.burn'],
  timing: 'reactive',
  duration: PERIOD,
  release: 0.8,
  extent: 2.2,
  extentMax: 3.4,
  elemental: true,
  params: {
    height: { default: 1, min: 0.6, max: 1.7, about: 'Height of the flame in units: 0.6 is a tea light, 1.7 a torch-sized flame.' },
    width: { default: 1, min: 0.6, max: 1.8, about: 'How fat the flame is: 0.6 a thin needle, 1.8 a broad lick.' },
    lean: { default: 62, min: 20, max: 85, about: 'How far over the draft bends the tip, in degrees from upright.' },
    draftSpeed: { default: 1, min: 0.6, max: 2.5, about: 'How quickly the air arrives and the flame snaps over and settles: 0.6 lazy, 2.5 a violent slam.' },
    gust: { default: 1, min: 0.4, max: 1.3, about: 'Seconds the door stays open, holding the flame bent, in each 3 s cycle.' },
    recovery: { default: 1, min: 0, max: 2, about: 'How much the flame wobbles past upright and back after the door shuts: 0 for none, 2 a long swing.' },
    flicker: { default: 1, min: 0, max: 2, about: 'How much the tip shivers and the flame breathes: 0 for a steady flame, 2 for a guttering one.' },
    flickerRate: { default: 5, min: 1, max: 12, about: 'How fast it shivers, in beats a second (kept to whole beats in each 3 s cycle).' },
    halo: { default: 1, min: 0.5, max: 2, about: 'Size of the pool of light round the flame, and of the light it throws.' },
    smoke: { default: 0.8, min: 0, max: 1.5, about: 'Thickness of the wisps of smoke that stream off the tip and rise when it is put out: 0 for none.' },
    flecks: { default: 6, min: 0, max: 16, about: 'Embers the draft shakes loose and blows toward the gap each time it opens: 0 for none.' },
    air: { default: 8, min: 0, max: 20, about: 'Pale streaks of moving air that run toward the gap while the door is open: 0 for none.' },
    candle: { default: 1, min: 0.4, max: 2, about: 'Length of the stick of wax under the flame: 0.4 a stub, 2 a tall taper.' },
  },
  variants: {
    gale: {
      about: 'A violent slam of air: the flame is laid nearly flat, thrashes, and sheds a spray of embers.',
      params: { lean: 85, draftSpeed: 2.4, gust: 1.2, flicker: 1.8, flecks: 14, air: 18, recovery: 1.8 },
    },
    steady: {
      about: 'A still, sheltered flame that only leans a little: no air, no embers, no thrash.',
      params: { lean: 25, flicker: 0.3, recovery: 0.3, flecks: 0, air: 0, smoke: 0.4 }, speed: 0.8,
    },
    teaLight: {
      about: 'A small tea light: a short, round flame on a stub of wax with a tight pool of light.',
      params: { height: 0.65, width: 1.4, candle: 0.4, halo: 0.7, flecks: 3 },
    },
    ghost: {
      about: 'A cold blue spirit flame with drifting smoke and a wide halo, for haunted rooms.',
      colors: ['#7fd8ff', '#3a6bff', '#e8fbff'], params: { smoke: 1.3, halo: 1.6, flicker: 1.5, flickerRate: 3, recovery: 1.6 },
    },
    torch: {
      about: 'A tall, wild flame for a wall torch or a bonfire stub, with a big halo and no wax to speak of.',
      params: { height: 1.6, width: 1.5, candle: 0.4, halo: 1.8, flicker: 1.6, flecks: 14 },
    },
    redWax: {
      about: 'A pillar of red wax warming gently under a rich, wide amber glow.',
      colors: ['#ffaa10', '#b81a14', '#e01e1e'],
      glow: 1.5,
      intensity: 1.2,
      speed: 0.7,
      params: { candle: 1.45, height: 0.65, width: 1.15, lean: 20, flicker: 0.4, flickerRate: 3, recovery: 0.2, halo: 2, smoke: 0, flecks: 0, air: 0 },
      parts: { wax: { stretch: [1.35, 1] }, halo: { offset: [0, -0.35] } },
    },
    windFire: {
      about: 'A tall, waxless fire leaning hard in a sustained wind, streaming embers and smoke.',
      colors: ['#ff881a', '#e03004', '#ffd066'],
      glow: 1.15,
      params: { height: 1.65, width: 1.05, lean: 74, draftSpeed: 1.4, gust: 1.3, recovery: 1.4, flicker: 1.5, flickerRate: 6, halo: 1.5, smoke: 1, flecks: 15, air: 12 },
      parts: { wax: { off: true } },
    },
    emberGust: {
      about: 'A fiery flame bending sharply in a gust and throwing a bright spray of hot embers.',
      colors: ['#ffaa22', '#f24405', '#ffec80'],
      glow: 1.3,
      density: 2.8,
      intensity: 1.25,
      params: { height: 1.2, width: 0.95, lean: 85, draftSpeed: 1.8, gust: 1.3, recovery: 1.3, flicker: 1.7, flickerRate: 7, halo: 1, smoke: 0.25, flecks: 16, air: 0 },
      parts: { wax: { off: true }, flecks: { size: 1.85, offset: [0.15, -0.08], colors: ['#ffe875', '#ff8c14', '#e83a00'] } },
    },
    oilLantern: {
      about: 'A waxless oil-lantern flame sloshing side to side with a broad, wobbling pool of warm golden light.',
      colors: ['#ffb82e', '#d65208', '#fff0b3'],
      glow: 1.65,
      intensity: 1.2,
      speed: 1.25,
      params: { height: 1, width: 1.55, lean: 58, draftSpeed: 0.8, gust: 0.55, recovery: 2, flicker: 2, flickerRate: 1.7, halo: 2, smoke: 0, flecks: 0, air: 0 },
      parts: {
        wax: { off: true },
        smoke: { off: true },
        halo: { colors: ['#ffaa18', '#fff0b3'], brightness: 1.25, saturation: 1.2, stretch: [1.18, 0.96], offset: [0, -0.05] },
      },
    },
  },
  source: 'candles/door-draft-lean',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
