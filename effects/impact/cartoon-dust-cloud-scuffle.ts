import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { scuffleCloud } from '../../shapes/impact-cartoon-dust-cloud-scuffle.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'pileSize' | 'puffSpin' | 'lobes' | 'shade' | 'stomps' | 'gravel' | 'stars' | 'bounce';

const DURATION = 1.4;
const ACTIVE_SHARE = 0.72;
const CLOUD_END = 0.93;
const UP = Math.PI / 2;

/** Builds both normal and reduced-motion versions from one shared choreography so they never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const D = fx.duration;
  const R = fx.p.pileSize;
  const k = Math.sqrt(fx.intensity);
  const stomps = calm ? 1 : Math.max(1, Math.round(fx.p.stomps));
  const lobes = Math.round(fx.p.lobes);
  const spinTurns = calm ? 0.15 : fx.p.puffSpin;
  const spinDir = spinTurns < 0 ? -1 : 1;
  const bounce = calm ? 0.08 : fx.p.bounce;
  const shade = fx.p.shade;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Bulk grows across each stomp during the active scuffle window, then deflates smoothly to 0 with no end pop.
  const bulkAt = (u: number): number => {
    if (u >= CLOUD_END) return 0;
    if (u <= ACTIVE_SHARE) {
      const s = u / ACTIVE_SHARE;
      const phase = s * stomps;
      const step = Math.min(stomps, Math.floor(phase) + ease.outCubic(phase - Math.floor(phase))) / stomps;
      return 0.46 + 0.54 * ease.out(step);
    }
    const deflate = (u - ACTIVE_SHARE) / (CLOUD_END - ACTIVE_SHARE);
    return (1 - deflate) * (1 - deflate);
  };

  // Bouncing arc per stomp: 0 at each landing, 1 at mid-hop.
  const hopAt = (u: number): number => {
    if (u >= ACTIVE_SHARE) return 0;
    const phase = (u / ACTIVE_SHARE) * stomps;
    return Math.sin((phase - Math.floor(phase)) * Math.PI);
  };

  const cloudPos = (u: number): Vec2 => {
    const bulk = bulkAt(u);
    const hop = hopAt(u);
    const sway = calm || u >= ACTIVE_SHARE ? 0 : Math.sin((u / ACTIVE_SHARE) * stomps * TAU) * 0.15 * R;
    const lift = 0.24 * R * bulk + bounce * hop * (0.45 + 0.55 * bulk);
    return [sway, lift];
  };

  const squashAmt = calm ? 0.08 : Math.min(1, bounce / 0.5);
  const cloudSquash = (u: number): number => {
    if (u >= ACTIVE_SHARE) {
      const t = Math.min(1, (u - ACTIVE_SHARE) / (CLOUD_END - ACTIVE_SHARE));
      return 1 + 0.14 * squashAmt * ease.out(t);
    }
    const hop = hopAt(u);
    return 1 + squashAmt * (0.24 * (1 - hop) - 0.14 * hop);
  };

  const cloudSpin = (u: number): number => spinTurns * TAU * ease.inOut(Math.min(1, u / CLOUD_END));
  const cloudChurn = (u: number): number => (calm ? 0.7 : 4.8) * u * TAU;

  // ---- 1. Ground scuff rings: chunky dust rings kicking outward along the lane on each stomp.
  const ringCount = calm ? 1 : stomps;
  for (let i = 0; i < ringCount; i += 1) {
    const frac = ringCount === 1 ? 0 : i / ringCount;
    const tAt = frac * ACTIVE_SHARE * 0.85 * D;
    const rGrow = 0.78 + 0.28 * ((i + 1) / ringCount);
    const ringSize = 1.18 * R * rGrow * k;
    const ringDur = Math.min(0.36, D - tAt - 0.08);
    if (flat) {
      fx.shape(solidRing, {
        name: 'scuff', at: tAt, dur: ringDur, space: 'ground', pos: [0, -0.18 * R], size: ringSize,
        color: 'secondary', color2: 'primary', glow: 0,
        p: { radius: ramp(0.38, 0.92, ease.outCubic), width: ramp(0.16 * Math.min(chunk, 1.3), 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'scuff', at: tAt, dur: ringDur, space: 'ground', pos: [0, -0.18 * R], size: ringSize,
        color: 'secondary', color2: 'primary', glow: 0.42, alpha: fall(0.2, ease.out),
        p: { radius: ramp(0.38, 0.92, ease.outCubic), width: ramp(0.18, 0.04, ease.out), bloom: 0.65 },
      });
    }
  }

  // ---- 2. Main rolling cartoon dust cloud: plump multi-lobed silhouette gaining bulk with every stomp.
  fx.shape(scuffleCloud, {
    name: 'cloud', at: 0, dur: D, pos: cloudPos, size: (u) => 1.26 * R * k * bulkAt(u),
    color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.26 : 0,
    alpha: flat ? 1 : keys([0, 0.35], [0.06, 1], [0.88, 1], [CLOUD_END, 0]),
    p: { scale: 0.8, lobes, spin: cloudSpin, squash: cloudSquash, shade, churn: cloudChurn },
  });

  // ---- 3. Outer tumbling dust puffs: billowing off the spinning cloud perimeter and rising gently.
  const puffSizeCurve = pix
    ? keys([0, 0.45], [0.22, 1], [0.72, 0.8], [1, 0])
    : keys([0, 0.35], [0.22, 1], [0.76, 0.85], [1, 0]);
  fx.sprites({
    name: 'puffs', sprite: 'puff', at: 0.02, emit: 0.56 * D, count: (14 + stomps * 3) * fx.intensity,
    life: [0.28, 0.42], from: { shape: 'ring', r: 0.62 * R, at: [0, 0.28 * R] },
    speed: [0.6 * R, 1.35 * R], orbit: calm ? 0 : [spinTurns * 1.35, spinTurns * 2.1], drag: 2.4, gravity: -1.8,
    size: [0.18 * R, 0.30 * R], sizeOver: puffSizeCurve, alphaOver: flat ? undefined : fade(0.12, 0.34),
    color: ['primary', 'secondary'], glow: soft ? 0.22 : 0,
  });

  // ---- 4. Kicked gravel grit & pebbles: chunky chips sprayed upward and outward, falling with real gravity.
  fx.sprites({
    name: 'gravel', sprite: 'shard', at: 0, emit: 0.56 * D, count: fx.p.gravel * fx.intensity,
    life: [0.28, 0.50], from: { shape: 'box', w: 0.9 * R, h: 0.18 * R, at: [0, -0.06 * R] },
    dir: UP, spread: 2.15, speed: [2.4 * R, 4.3 * R], drag: 1.9, gravity: 15,
    size: [0.085, 0.15], aspect: [1.0, 1.45], rot: [0, TAU], spin: calm ? 0 : [-9.5, 9.5],
    sizeOver: keys([0, 0.75], [0.14, 1], [0.74, 0.85], [1, 0]), alphaOver: flat ? undefined : fade(0.05, 0.24),
    color: ['secondary', 'primary'], glow: soft ? 0.28 : 0,
  });

  // ---- 5. Comic impact starbursts: bold POW flashes punching out around the cloud rim on every stomp.
  const baseAng = fx.rand.angle();
  for (let i = 0; i < stomps; i += 1) {
    const frac = stomps === 1 ? 0.14 : 0.05 + (i / stomps) * 0.58;
    const tAt = frac * D;
    const ang = calm ? UP * 0.65 : baseAng + i * 2.38;
    const rimR = (0.64 + 0.14 * ((i + 1) / stomps)) * R;
    const bx = Math.cos(ang) * rimR;
    const by = 0.32 * R + Math.sin(ang) * rimR * 0.82 + bounce * 0.36;
    const bSize = (0.62 + 0.2 * ((i + 1) / stomps)) * R * k;
    const bDur = Math.min(0.38, D - tAt - 0.08);
    fx.shape(burst, {
      name: 'bursts', at: tAt, dur: bDur, pos: [bx, by],
      size: (u) => bSize * keys([0, 0.3], [0.2, 1], [0.76, 0.9], [1, 0])(u),
      rot: ang + 0.4, color: 'accent', color2: 'core', alpha: flat ? 1 : fall(0.5), glow: soft ? 0.92 : 0.18,
      p: { spikes: 7 + (i % 3), sharp: 1.75, inner: 0.42, jitter: 0.3 },
    });
  }

  // ---- 6. Spinning cartoon dizzy stars: popping cleanly past the cloud rim in playful comic arcs.
  fx.sprites({
    name: 'stars', sprite: 'star', at: 0.05, emit: 0.56 * D, count: fx.p.stars * fx.intensity,
    life: [0.36, 0.52], from: { shape: 'ring', r: 0.76 * R, at: [0, 0.34 * R] },
    dir: UP, spread: 3.1, speed: [1.9 * R, 3.3 * R], drag: 2.3, gravity: 5.5,
    size: [0.18, 0.28], rot: [0, TAU], spin: calm ? 0 : [-8.5, 8.5],
    sizeOver: keys([0, 0.28], [0.16, 1.12], [0.76, 0.92], [1, 0]), alphaOver: flat ? undefined : fade(0.08, 0.28),
    color: ['accent', 'accent', 'core'], glow: soft ? 0.92 : 0.15,
  });

  // ---- 7. Cartoon whirl speed arcs: bold curved comic motion ribbons whipping around the tumbling cloud.
  const arcCount = calm ? 2 : 4;
  const arcSpinSpeed = calm ? 0.45 : (2.3 + 0.55 * Math.abs(spinTurns)) * spinDir;
  const arcSpan = 1.85 * spinDir;
  for (let i = 0; i < arcCount; i += 1) {
    const startAng = baseAng + i * (TAU / arcCount) + 0.4;
    const tAt = (0.04 + i * 0.14) * D;
    const arcDur = Math.min(0.64, D - tAt - 0.12);
    const orbitR = (1.0 + (i % 2) * 0.15) * R;
    const cy = 0.30 * R + bounce * 0.3;
    fx.ribbon({
      name: 'swirl', at: tAt, dur: arcDur,
      path: (s, u) => {
        const a = startAng + arcSpinSpeed * u + s * arcSpan;
        const rad = orbitR * (0.9 + 0.16 * ease.out(u));
        return [Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.9];
      },
      head: ramp(0.14, 1, ease.outCubic),
      tail: keys([0, 0], [0.24, 0], [1, 1]),
      width: (u) => 0.185 * R * k * keys([0, 0.48], [0.24, 1], [0.78, 0.74], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['accent', 'accent', 'core'], alpha: 1, glow: soft ? 0.78 : 0, segments: 16,
    });
  }

  // ---- Light, camera feel, and playful scuffle sounds.
  fx.light({
    name: 'light', at: 0, dur: 0.86 * D, pos: [0, 0.32 * R], color: 'accent',
    intensity: keys([0, 0.55], [0.35, 1.15], [0.85, 0.4], [1, 0]), radius: 3.2 * R,
  });

  fx.feel({ at: 0, shake: 0.12 });
  fx.sound('whoosh', { at: 0, volume: 0.62, pitch: 1.05 });
  fx.sound('pop', { at: 0.05 * D, volume: 0.54, pitch: 1.02 });
  for (let i = 0; i < stomps; i += 1) {
    const frac = stomps === 1 ? 0.14 : 0.05 + (i / stomps) * 0.58;
    const tAt = frac * D;
    fx.feel({ at: tAt, shake: 0.14 + 0.04 * (i / Math.max(stomps, 1)), hitstop: i === stomps - 1 ? 26 : 0 });
    if (i === stomps - 1) {
      fx.sound('heavy', { at: tAt, volume: 0.62, pitch: 0.96 });
    } else if (i > 0) {
      fx.sound('pop', { at: tAt, volume: 0.52 + 0.06 * (i / stomps), pitch: 0.94 + 0.14 * (i % 3) });
    }
  }
  fx.sound('sparkle', { at: 0.24 * D, volume: 0.36, pitch: 1.15 });
}

export default defineEffect({
  id: 'impact.cartoon-dust-cloud-scuffle',
  title: 'Cartoon Dust Cloud Scuffle',
  category: 'impact',
  kind: 'vapour',
  objects: [],
  use: 'A playful slapstick collision or tussle breaks out on the ground: place at the characters\' feet where kicked gravel gathers into a bouncing cartoon fight cloud.',
  find: {
    en: ['cartoon dust cloud', 'scuffle', 'fight cloud', 'brawl dust', 'dust ball', 'slapstick', 'gravel kick', 'comic fight', 'tussle'],
    zh: ['卡通尘云', '扭打烟尘', '打架灰尘球', '滑稽尘团', '碎石扬尘', '漫画打斗'],
  },
  events: ['hit.heavy', 'land.heavy', 'attack.melee', 'hit.light'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  center: [0, 0.35],
  // At pileSize 1.65, bounce 0.75, gravel 42 and stars 20, the outer gravel arcs, bursts and stars reach about 4.1 units.
  extentMax: 4.1,
  elemental: true,
  source: 'cartoon-dust-cloud-scuffle/kicked-gravel-dust-ball',
  params: {
    pileSize: { default: 1.05, min: 0.55, max: 1.65, about: 'Radius of the rolling scuffle dust cloud in units at peak bulk.' },
    puffSpin: {
      default: 2.2, min: -4, max: 4,
      about: 'Turns the dust cloud lobes and whirl arcs spin through the scuffle; negative turns the other way.',
    },
    lobes: { default: 7, min: 4, max: 8, about: 'Number of billowy puffs around the scuffle cloud silhouette; rounded to a whole number.' },
    shade: { default: 0.55, min: 0.15, max: 1, about: 'How strongly the dusty underbelly and puff creases shift toward the secondary colour.' },
    stomps: { default: 3, min: 1, max: 5, about: 'How many bounces, scuff rings and comic bursts build the cloud before it settles; rounded to a whole number.' },
    gravel: { default: 22, min: 0, max: 42, about: 'How many gravel chunks and pebbles kick up around the scuffle; 0 for none.' },
    stars: { default: 12, min: 0, max: 20, about: 'How many spinning cartoon stars pop out of the scuffle; 0 for none.' },
    bounce: { default: 0.38, min: 0.1, max: 0.75, about: 'How high the scuffle cloud hops and squashes on each stomp, in units.' },
  },
  variants: {
    gravelLane: {
      about: 'A warm tan-and-ochre lane tussle with golden comic stars and a thicker spray of kicked gravel.',
      colors: ['#e2be8a', '#9c6838', '#ffdc42', '#fff7d6'],
      params: { pileSize: 1.25, shade: 0.65, gravel: 34, stars: 12 },
    },
    bigBrawl: {
      about: 'A huge, chaotic slapstick brawl with five rapid stomps, high bounces and a dense burst of stars and gravel.',
      params: { pileSize: 1.5, puffSpin: 3.6, stomps: 5, stars: 18, gravel: 36, bounce: 0.65 },
      shake: 1.8,
    },
    quickScuff: {
      about: 'A small, snappy scuff hop on the path with fewer lobes, no dizzy stars and no whirl lines.',
      speed: 1.35,
      params: { pileSize: 0.68, lobes: 5, stomps: 2, stars: 0, gravel: 12, bounce: 0.2 },
      parts: { swirl: { off: true } },
    },
    bouncePuffs: {
      about: 'Small sandy puffs kick out at the contact point as a bouncing object hits the ground.',
      colors: ['#dfc29b', '#a68160', '#cfaa7d', '#fff0d4'],
      speed: 1.85, glow: 0, shake: 0,
      params: { pileSize: 0.9, puffSpin: 0.08, lobes: 5, shade: 0.36, stomps: 2, stars: 0, gravel: 0, bounce: 0.25 },
      parts: {
        cloud: { size: 0.8 }, puffs: { size: 1.8 }, scuff: { off: true },
        bursts: { off: true }, swirl: { off: true }, light: { off: true },
      },
    },
    chalkPuff: {
      about: 'A bright pale schoolyard chalk cloud tumbling in reverse with light shading and extra floating stars.',
      colors: ['#edf2ff', '#7ea4e0', '#ff6ec7', '#ffffff'],
      speed: 0.78,
      params: { puffSpin: -2.6, lobes: 8, shade: 0.22, gravel: 6, stars: 16 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
