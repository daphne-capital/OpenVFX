import { bump, defineEffect, ease, fall, keys } from '../../core/index.ts';

/** The whole release, in seconds: 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const T = 3;
/** Seconds over which the gates open one after another, at the widest stagger. */
const WINDOW = 0.9;
/** Seconds a gate takes to lift. */
const RISE = 0.4;
/** Where the gates start to come down again, and how long they take. */
const SHUT_AT = 2.2;
const SHUT = 0.4;
/** Height of a gate leaf, and the gap between neighbours as a share of the gate's width. */
const LEAF = 0.7;
const PITCH = 1.12;
/** The latest a particle may be born from, so that all of them are gone before the end. */
const LAST = T - 0.35;

const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));

export default defineEffect({
  id: 'ambient.infrastructure',
  title: 'Spillway gates opening',
  category: 'ambient',
  kind: 'liquid',
  objects: ['piers', 'gates'],
  use: 'A dam or sluice lets water go: steel gates lift one after another along a crest and brown water drops into a spillway under a cloud of spray. Place it on the middle of the crest, at its top edge.',
  find: {
    en: ['dam', 'spillway', 'sluice gate', 'flood gates', 'water release', 'waterfall', 'reservoir', 'weir', 'floodgate opens', 'water cascade'],
    zh: ['水闸', '泄洪', '大坝放水', '溢洪道', '开闸', '瀑布', '水坝'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: T,
  extent: 3.2,
  center: [0, -0.1],
  extentMax: 6.4,
  params: {
    gates: { default: 5, min: 2, max: 8, about: 'How many gates stand along the crest. Rounded to a whole number.' },
    stagger: { default: 1, min: 0, max: 1, about: 'How spread out the gates are in opening, from all together (0) to one after another along the whole crest (1).' },
    drop: { default: 2.5, min: 1.5, max: 4, about: 'How far the water falls to the spillway floor, in units.' },
    flow: { default: 0.92, min: 0.5, max: 1, about: 'How wide each sheet of water is, as a share of its gate: 0.5 half the gate, 1 the full gate.' },
    lift: { default: 1, min: 0.6, max: 1.6, about: 'How high each gate lifts, in units.' },
    gateWidth: { default: 1, min: 0.7, max: 1.3, about: 'Width of every gate, and so of the whole crest, in units.' },
    spray: { default: 18, min: 6, max: 40, about: 'Spray thrown up at the foot of each sheet of water, for the whole release.' },
    sprayHeight: { default: 1, min: 0.5, max: 1.6, about: 'How high the spray is thrown: 0.5 stays low, 1.6 clears the railings.' },
    foam: { default: 6, min: 0, max: 16, about: 'White foam puffs rolling out at the foot of each sheet; 0 for none.' },
    streaks: { default: 10, min: 3, max: 24, about: 'Streaks of water racing down each sheet.' },
  },
  variants: {
    silt: {
      about: 'A flood of brown silty water, thick and heavy with a wide, deep sheet.',
      colors: ['#8a5a2b', '#5b3a1a', '#c9a36a', '#fff6e8'], params: { flow: 1, foam: 10, streaks: 16 },
    },
    trickle: {
      about: 'A small sluice: two narrow gates barely lifted, a thin sheet of water and a little spray.',
      params: { gates: 2, lift: 0.6, flow: 0.55, spray: 8, sprayHeight: 0.6, foam: 2, streaks: 4 },
    },
    burst: {
      about: 'A sudden release: every gate flies open at once and throws spray high over the railings.',
      params: { stagger: 0, lift: 1.5, spray: 36, sprayHeight: 1.5, foam: 14 }, intensity: 1.2,
    },
    floodRush: {
      about: 'A muddy brown flood rushing out of a wide row of fully open gates, fast and streaked with churning foam.',
      colors: ['#7a4e24', '#4a2f15', '#b8935c', '#f3e6cf'],
      params: { gates: 8, stagger: 0.25, drop: 1.8, flow: 1, lift: 1.6, gateWidth: 0.8, spray: 28, sprayHeight: 0.8, foam: 16, streaks: 24 }, intensity: 1.15,
    },
    glacial: {
      about: 'Meltwater through ice-blue gates: a cold, pale sheet with no foam.',
      colors: ['#7fd8ff', '#2e8fd6', '#d8f6ff', '#ffffff'], params: { gates: 4, drop: 3.5, spray: 24 }, parts: { foam: { off: true } },
    },
    roofCurtain: {
      about: 'A wide curtain of clear rainwater pouring straight down from a roof edge with fine mist at the bottom.',
      colors: ['#8cd3f5', '#4a9ad4', '#dcf4ff', '#ffffff'],
      params: { gates: 6, stagger: 0, drop: 3.2, flow: 1, gateWidth: 0.9, spray: 14, sprayHeight: 0.6, foam: 4, streaks: 18 },
      parts: { piers: { off: true }, gates: { off: true } },
    },
    orangeReflections: {
      about: 'Orange reflections slide down the blue water falling from the spillway gates.',
      colors: ['#287599', '#173750', '#67899d', '#d1f5ff'],
      params: { gates: 4, stagger: 0.35, drop: 2.65, flow: 1, gateWidth: 1.25, streaks: 24, spray: 14, sprayHeight: 0.65, foam: 7 },
      parts: {
        streaks: { colors: ['#ff9626', '#e57928', '#ff8217', '#ffc05a'], size: 1.2 },
        foam: { colors: ['#85c8da', '#77b6cc', '#abdcea', '#e2faff'] },
      },
    },
  },
  source: 'infrastructure/gate-opens-wide',
  build(fx) {
    const { drop, flow, lift, gateWidth: gw, sprayHeight } = fx.p;
    const n = Math.round(fx.p.gates);
    const k = fx.intensity;
    const chunk = fx.look.chunk;
    const pix = fx.look.theme.pixel > 0;
    const pitch = gw * PITCH;
    const xAt = (i: number): number => (i - (n - 1) / 2) * pitch;
    /** When gate i starts to lift. */
    const openAt = (i: number): number => 0.15 + (n === 1 ? 0 : (fx.p.stagger * WINDOW * i) / (n - 1));
    /** How long water takes to fall the drop, and the longest a spray particle lives. */
    const fallT = 0.6 * Math.sqrt(drop / 2.5);
    const top = lift + LEAF + 0.25;
    // Everything built starts and ends at width 0, so that no flat theme shows a stub where it begins or ends.
    const intro = (t: number): number => clamp(t / 0.15);
    const outro = (t: number): number => 1 - ease.in(clamp((t - (T - 0.2)) / 0.15));
    const shut = (t: number): number => ease.in(clamp((t - SHUT_AT) / SHUT));
    /** How far gate i has lifted, 0 closed to 1 open. */
    const opened = (i: number, t: number): number => ease.outCubic(clamp((t - openAt(i)) / RISE)) * (1 - shut(t));

    // ---- the piers between the gates and the walkway across their tops: the steel the water is held by
    const pierW = Math.max(0.1, 0.09 * chunk);
    for (let i = 0; i <= n; i += 1) {
      const x = (i - n / 2) * pitch;
      fx.ribbon({
        name: 'piers', path: (s) => [x, -0.1 + (top + 0.1) * s], head: 1, tail: 0, taper: () => 1,
        width: (u) => pierW * Math.min(intro(u * T), outro(u * T)), color: 'secondary', alpha: (u) => outro(u * T), glow: 0.3, segments: 4,
      });
    }
    fx.ribbon({
      name: 'piers', path: (s) => [-(n / 2) * pitch + n * pitch * s, top], head: 1, tail: 0, taper: () => 1,
      width: (u) => pierW * Math.min(intro(u * T), outro(u * T)), color: 'secondary', alpha: (u) => outro(u * T), glow: 0.3, segments: 4,
    });

    for (let i = 0; i < n; i += 1) {
      const x = xAt(i);
      const a = openAt(i);

      // ---- the gate: a steel leaf that lifts clear of the opening and comes down again at the end
      fx.ribbon({
        name: 'gates', path: (s, u) => [x, lift * opened(i, u * T) + LEAF * s], head: 1, tail: 0, taper: () => 1,
        width: (u) => gw * 0.9 * Math.min(intro(u * T), outro(u * T)), color: 'accent', alpha: (u) => outro(u * T), glow: 0.3, segments: 4,
      });

      // ---- the sheet of water: it falls out from under the gate, quicker and quicker, and stops as the gate comes down
      fx.ribbon({
        name: 'sheet', path: (s) => [x, -drop * s],
        head: (u) => clamp((u * T - a - 0.05) / fallT) ** 1.8,
        tail: (u) => ease.in(clamp((u * T - (SHUT_AT + 0.1)) / 0.6)),
        taper: () => 1,
        width: (u) => pitch * flow * clamp(lift * opened(i, u * T) / 0.35) * outro(u * T),
        color: ['secondary', 'primary', 'core'], alpha: (u) => outro(u * T), glow: 0.4, segments: 12,
      });

      // ---- streaks racing down the sheet: they fall with the game's gravity and end at the foot
      const t0 = a + 0.1;
      const lMax = 1.05 * fallT;
      fx.sprites({
        name: 'streaks', sprite: 'spark', count: fx.p.streaks * k, at: t0, emit: Math.max(0.2, LAST - lMax - t0),
        life: [0.8 * fallT, lMax], from: { shape: 'line', from: [x - 0.4 * pitch * flow, 0], to: [x + 0.4 * pitch * flow, 0] }, dir: -Math.PI / 2, spread: 0.1,
        speed: [0.5, 1.2], gravity: (2 * drop) / (fallT * fallT), drag: 0,
        size: pix ? [0.05, 0.07] : [0.04, 0.07], aspect: pix ? [1, 1] : [4, 8], rot: 'velocity', sizeOver: fall(0.7), color: ['core', 'accent'], glow: 0.6,
      });

      // ---- spray thrown up where the sheet lands, and foam rolling out along the foot
      const foot = a + fallT;
      const sMax = 0.7;
      fx.sprites({
        name: 'spray', sprite: 'mote', count: fx.p.spray * k, at: foot, emit: Math.max(0.2, LAST - sMax - foot),
        life: [0.45, sMax], from: { shape: 'box', w: pitch * 0.85 * flow, h: 0.15, at: [x, -drop] }, dir: Math.PI / 2, spread: 0.9,
        speed: [3 * sprayHeight, 6 * sprayHeight], gravity: 9, drag: 0.3, size: [0.1, 0.2], sizeOver: fall(0.45), color: ['core', 'core', 'primary'], glow: 0.7,
      });
      if (fx.p.foam > 0) {
        fx.sprites({
          name: 'foam', sprite: 'puff', count: fx.p.foam * k, at: foot, emit: Math.max(0.2, LAST - 0.7 - foot),
          life: [0.5, 0.7], from: { shape: 'box', w: pitch * 0.9 * flow, h: 0.1, at: [x, -drop] }, dir: Math.PI / 2, spread: 2.6,
          speed: [0.4, 1.4], gravity: -0.4, drag: 1.2, size: [0.2, 0.36], sizeOver: bump(0.4), alphaOver: pix ? undefined : keys([0, 0], [0.2, 0.9], [1, 0]),
          color: ['core', 'secondary'], glow: 0.3,
        });
      }
    }

    fx.feel({ shake: 0.12, at: 0.35 });
    fx.sound('heavy', { volume: 0.6 });
    fx.sound('whoosh', { at: 0.4, volume: 0.8 });
    fx.sound('rain', { at: 0.6, volume: 0.5 });
  },
});
