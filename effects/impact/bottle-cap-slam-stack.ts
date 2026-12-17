import { bump, clamp01, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { cardboardSlammerDisc, slammerDirtScuffs } from '../../shapes/impact-bottle-cap-slam-stack.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'discSize' | 'windTurns' | 'spinSpeed' | 'dragRadius' | 'rimNotches' | 'scuffStrength' | 'grit' | 'dust';

const UP = Math.PI / 2;
/** Total one-shot wind-up and snap-off duration in seconds. */
const DUR = 1.05;
/** Fraction of DUR spent winding back in tightening dirt circles before the snap-off launch. */
const WIND_END = 0.74;
/** Slammer disc radius inside its quad half-size, leaving room for notched rim and kinetic glow. */
const DISC_UV = 0.72;
/** Scuff patch outer radius inside its quad half-size. */
const SCUFF_UV = 0.76;

/** Both standard and reduced-motion versions share one builder; `calm` keeps the disc centred with gentle spin. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.discSize;
  const k = Math.sqrt(fx.intensity);
  const turns = fx.p.windTurns;
  const spinSpeed = fx.p.spinSpeed;
  const dragR = fx.p.dragRadius;
  const notches = Math.round(fx.p.rimNotches);
  const scuffStr = fx.p.scuffStrength;
  const scale = R / 0.84;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  // Tightening circular drag trajectory across the playground dirt (uWind in 0..1 of the wind-up phase).
  const dragPos = (uWind: number): Vec2 => {
    if (calm) return [0, 0];
    const t = clamp01(uWind);
    const r = dragR * (1 - 0.64 * ease.inOut(t));
    const ang = TAU * (phase + turns * ease.inOut(t));
    return [Math.cos(ang) * r, Math.sin(ang) * r];
  };

  // ---- 1. Pale circular scuff arcs scratched into the packed playground dirt (`scuffArcs`).
  const scuffQuad = (dragR + R * 0.85) / SCUFF_UV;
  fx.shape(slammerDirtScuffs, {
    name: 'scuffArcs', dur: DUR * 0.9, space: 'ground',
    size: (u) => {
      const exit = u > 0.76 ? 1 - ease.in(Math.min(1, (u - 0.76) / 0.22)) : 1;
      return scuffQuad * (exit < (flat ? 0.22 : 0.05) ? 0 : exit);
    },
    color: 'secondary', color2: 'core', color3: 'accent', glow: 0.2,
    alpha: flat ? 1 : keys([0, 0.25], [0.1, 1], [0.74, 0.95], [0.98, 0]),
    p: {
      progress: (u) => ease.out(Math.min(1, u / WIND_END)),
      radius: SCUFF_UV,
      turns,
      strength: scuffStr,
      phase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Luminous spin-up motion ribbon curling prominently along the dragging slammer path (`spinTrail`).
  const trailDur = DUR * 0.86;
  const trailW = (flat ? 0.18 : 0.24) * scale * (0.65 + 0.35 * Math.min(1.6, scuffStr));
  fx.ribbon({
    name: 'spinTrail', dur: trailDur, space: 'ground',
    path: (s, u) => {
      if (calm) {
        const a = TAU * (phase + s * 0.85);
        const rr = dragR * 0.55 + R * 0.45;
        return [Math.cos(a) * rr, Math.sin(a) * rr];
      }
      const headT = Math.min(1, (u * trailDur) / (DUR * WIND_END));
      const span = Math.min(headT, 0.32);
      const t = Math.max(0, headT - (1 - s) * span);
      return dragPos(t);
    },
    head: 1, tail: 0,
    width: keys([0, trailW * 0.45], [0.22, trailW], [0.76, trailW * 1.15], [0.95, 0]),
    taper: (s) => Math.pow(clamp01(s), 1.25),
    color: soft ? ['secondary', 'primary', 'core'] : 'accent',
    alpha: keys([0, 0.45], [0.12, soft ? 0.88 : 1], [0.78, soft ? 0.88 : 1], [0.96, 0]),
    glow: 0.9,
    segments: 24,
  });

  // ---- 3. The thick printed cardboard slammer disc spinning faster as it winds back (`slammer`).
  const discQuad = R / DISC_UV;
  const slamDur = DUR * 0.88;
  fx.shape(cardboardSlammerDisc, {
    name: 'slammer', dur: slamDur, space: 'ground',
    pos: (u) => dragPos(Math.min(1, (u * slamDur) / (DUR * WIND_END))),
    size: (u) => {
      const enter = u < 0.12 ? 0.5 + 0.5 * ease.outBack(u / 0.12) : 1;
      const snap = u > 0.7 && u < 0.82 ? 1 + 0.1 * bump(0.5)((u - 0.7) / 0.12) : 1;
      const leave = u > 0.82 ? 1 - ease.in(Math.min(1, (u - 0.82) / 0.16)) : 1;
      const s = enter * snap * leave;
      return discQuad * (s < (flat ? 0.24 : 0.06) ? 0 : s);
    },
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.42,
    p: {
      radius: DISC_UV,
      spin: (u) => (calm ? u * spinSpeed * 0.45 : spinSpeed * (0.4 * u + 1.5 * u * u)),
      notches,
      whine: (u) => clamp01(u / WIND_END),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Peak wind-up snap-off ring when the spinning slammer reaches full tension (`snapRing`).
  const snapPos = dragPos(1);
  if (flat) {
    fx.shape(solidRing, {
      name: 'snapRing', at: DUR * 0.65, dur: 0.22, space: 'ground',
      pos: snapPos, size: (dragR * 0.55 + R * 1.2) / 0.82,
      color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.28, 0.84, ease.outCubic), width: ramp(0.13 * Math.sqrt(chunk), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'snapRing', at: DUR * 0.65, dur: 0.24, space: 'ground',
      pos: snapPos, size: (dragR * 0.55 + R * 1.2) / 0.82,
      color: 'primary', color2: 'core', glow: 0.95, alpha: keys([0, 0.85], [0.22, 0.95], [1, 0]),
      p: { radius: ramp(0.28, 0.84, ease.outCubic), width: ramp(0.11, 0.02, ease.outCubic), bloom: 0.82 },
    });
  }

  // ---- 5. Playground grit pebbles kicked off the spinning rim under real downward gravity (`grit`).
  fx.sprites({
    name: 'grit', at: 0.04, emit: DUR * 0.58, sprite: 'shard', count: fx.p.grit * k,
    life: flat ? [0.18, 0.28] : [0.22, 0.34],
    from: { shape: 'ring', r: dragR * 0.85 + R * 0.4 },
    speed: [1.3 * scale, 2.8 * scale], drag: 3.8, gravity: 4.6,
    size: pix ? [0.068 * scale, 0.105 * scale] : [0.075 * scale, 0.13 * scale],
    aspect: pix ? [1, 1.3] : [1.1, 1.7], rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-8, 8],
    sizeOver: flat ? keys([0, 1], [0.7, 0.82], [1, 0]) : fall(0.35),
    ...(flat ? {} : { alphaOver: fall(0.5) }),
    color: ['core', 'accent', 'secondary'], glow: 0.58,
  });

  // ---- 6. Fine playground dirt dust puffs lifted along the scuff circle (`dust`).
  fx.sprites({
    name: 'dust', at: 0.06, emit: DUR * 0.54, sprite: 'puff', count: fx.p.dust * k,
    life: flat ? [0.2, 0.3] : [0.24, 0.36],
    from: { shape: 'ring', r: dragR * 0.9 + R * 0.3 },
    dir: UP, spread: 1.6, speed: [0.5 * scale, 1.2 * scale], drag: 2.8, gravity: -0.75 * scale,
    size: pix ? [0.1 * scale, 0.16 * scale] : [0.13 * scale, 0.24 * scale],
    sizeOver: flat ? keys([0, 0.45], [0.25, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.4], [0.25, 1], [1, 1.35]),
    ...(flat ? {} : { alphaOver: keys([0, 0], [0.2, 0.65], [1, 0]) }),
    color: ['secondary', 'accent'], glow: 0.28,
  });

  // ---- 7. Fast tangential rim sparks flicked off at peak spin-up (`rimSparks`).
  fx.sprites({
    name: 'rimSparks', at: DUR * 0.62, emit: 0.12, sprite: 'spark', count: 10 * k,
    life: flat ? [0.14, 0.22] : [0.16, 0.24],
    from: { shape: 'ring', r: R * 0.9, at: snapPos },
    speed: [1.6 * scale, 3.2 * scale], drag: 4.5, gravity: 2.4,
    size: pix ? [0.058 * scale, 0.09 * scale] : [0.06 * scale, 0.1 * scale],
    aspect: pix ? [1, 1.5] : [2.2, 3.6],
    sizeOver: flat ? keys([0, 1], [0.7, 0.8], [1, 0]) : fall(0.35),
    ...(flat ? {} : { alphaOver: fall(0.45) }),
    color: ['core', 'primary', 'accent'], glow: 0.95,
  });

  fx.light({
    name: 'light', dur: DUR * 0.88, pos: snapPos, color: 'primary',
    intensity: keys([0, 0.2], [0.66, 1.1], [0.82, 0.55], [1, 0]),
    radius: 2.4 * R + 0.8,
  });

  fx.sound('charge', { volume: 0.6 });
  fx.sound('whoosh', { at: DUR * 0.65, volume: 0.72 });
  if (!calm) {
    fx.feel({ at: DUR * 0.65, shake: 0.08, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'impact.bottle-cap-slam-stack',
  title: 'Bottle cap slam stack',
  category: 'impact',
  kind: 'orbit',
  objects: ['slammer'],
  use: 'A thick notched cardboard slammer disc winds back across playground dirt in tightening circles, carving pale grit scuff arcs as its spin accelerates before snapping off.',
  find: {
    en: ['slammer', 'bottle cap', 'cardboard disc', 'pog slammer', 'thumb wind', 'dirt scuff', 'spin wind-up', 'schoolyard disc', 'milk cap'],
    zh: ['拍圆片', '瓶盖撞击', '纸板圆盘', '蓄力旋转', '沙地划痕', '圆盘蓄力'],
  },
  events: ['attack.melee', 'hit.light'],
  timing: 'once',
  duration: DUR,
  extent: 2.35,
  // At max discSize 1.4 and dragRadius 1.25, the orbiting slammer, scuff patch and kicked grit stay inside 3.9 units.
  extentMax: 3.9,
  elemental: true,
  params: {
    discSize: { default: 0.84, min: 0.5, max: 1.4, about: 'Radius of the thick printed cardboard slammer disc in units.' },
    windTurns: { default: 2.5, min: 1, max: 5, about: 'Number of tightening circles the disc drags across the dirt during the wind-up.' },
    spinSpeed: { default: 2.4, min: 0.8, max: 5, about: 'How fast the printed cardboard disc spins up as it winds back.' },
    dragRadius: { default: 0.82, min: 0.3, max: 1.25, about: 'Radius of the scuff circle traced in the dirt by the dragging slammer.' },
    rimNotches: { default: 12, min: 6, max: 18, about: 'Number of printed grip notches around the slammer rim; rounded to a whole number.' },
    scuffStrength: { default: 1, min: 0.3, max: 2, about: 'Width and brightness of the pale circular arcs carved into the dirt.' },
    grit: { default: 18, min: 0, max: 40, about: 'Playground grit pebbles kicked off the spinning rim; 0 for none.' },
    dust: { default: 12, min: 0, max: 30, about: 'Schoolyard dust puffs lifted along the drag circle; 0 for none.' },
  },
  variants: {
    metalSlammer: {
      about: 'A heavy brass-and-steel collector slammer with sixteen sharp rim notches, rapid whine spin and light dust.',
      colors: ['#ffd95a', '#4a3d2b', '#7ce8ff'],
      params: { spinSpeed: 4.2, rimNotches: 16, dust: 6 },
    },
    neonCap: {
      about: 'A bright retro hot-pink and cyan printed disc sweeping wide drag circles and spraying heavy grit.',
      colors: ['#ff3da8', '#42168c', '#3df2ff'],
      params: { windTurns: 3.5, dragRadius: 1.1, grit: 32 },
    },
    chalkLot: {
      about: 'A sun-baked dusty schoolyard spin with broad pale chalk scuff arcs and billowing dirt clouds.',
      colors: ['#f5c26b', '#7a4b24', '#fff2c2'],
      params: { scuffStrength: 1.8, dust: 26, grit: 24 },
    },
    quickFlick: {
      about: 'A brisk compact thumb wind-up: one tight turn with a small disc and no lingering dust clouds.',
      speed: 1.35,
      params: { discSize: 0.62, windTurns: 1.2, dragRadius: 0.4 },
      parts: { dust: { off: true } },
    },
    heavyWind: {
      about: 'An oversized thick slammer winding through four broad circles before snapping off with extra impact shake.',
      params: { discSize: 1.3, windTurns: 4.2, spinSpeed: 4.5, dragRadius: 1.15, grit: 34 },
      shake: 1.8,
    },
    circularDirtScuff: {
      about: 'A circular scrape winds through loose dirt, leaving pale scuff marks and a scattering of grit.',
      colors: ['#ac8059', '#754d35', '#b08a69', '#e4c49f'],
      glow: 0,
      shake: 0,
      speed: 0.78,
      params: { windTurns: 1.14, dragRadius: 1.1, scuffStrength: 1.7, grit: 28, dust: 22 },
      parts: {
        slammer: { off: true }, spinTrail: { off: true }, snapRing: { off: true },
        rimSparks: { off: true }, light: { off: true },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
