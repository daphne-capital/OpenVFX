import { defineEffect, ease, fade, hash01, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { dissolveEdge } from '../../shapes/dissolve.ts';

type Params = 'height' | 'width' | 'flakes' | 'driftDir' | 'drift' | 'lift' | 'flakeSize' | 'embers' | 'sweep';

const DURATION = 1.6;

/** Standing body silhouette width multiplier from feet (s = 0) through torso to head (s = 1). */
function bodyProfile(s: number): number {
  const torso = Math.sin(s * Math.PI);
  return 0.68 + 0.32 * Math.pow(Math.max(0, torso), 0.55);
}

/** Shared builder for normal and reduced-motion versions so both stay in step. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const W = fx.p.width;
  const sweep = fx.p.sweep;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.edge < 0.25;
  const playSeed = fx.rand.int(1e9);

  // Cut line sweeps smoothly from feet (0.04) up to the top of the body (H).
  const cutY = (u: number): number => 0.04 + (H - 0.04) * ease.inOut(u);
  // Span starts open at the feet right away, swells gently across the torso, and pinches cleanly shut at the head.
  const cutSpan = (u: number): number => {
    const env = keys([0, 0.52], [0.06, 0.82], [0.48, 1], [0.88, 0.68], [1, 0])(u);
    return 0.74 * env;
  };
  const cutThick = (u: number): number => {
    const env = keys([0, 0.6], [0.06, 1], [0.84, 0.9], [1, 0])(u);
    return (flat ? 0.09 : 0.065) * env;
  };
  const cutFringe = (u: number): number => {
    const env = keys([0, 0.4], [0.08, 1], [0.78, 0.92], [0.96, 0], [1, 0])(u);
    return (calm ? 0.18 : 0.26) * env;
  };

  // Breeze acceleration (sideways) + buoyant upward gravity: flakes peel gently off the edge, then curve up & sideways
  // on the breeze. Because both components live in real `gravity`, a game's gravity: 0 stops the climb and wind pushes x.
  const driftScale = calm ? 0.3 : 1;
  const breezeX = fx.p.driftDir * fx.p.drift * driftScale;
  const liftY = fx.p.lift * (calm ? 0.55 : 1);
  const peelAngle = Math.atan2(0.55 + 0.2 * liftY, breezeX * 0.85);
  const peelSpeed = Math.hypot(breezeX * 0.55, 0.45 + 0.15 * liftY);
  const flakeGravity: readonly [number, number] = [breezeX * 1.45, liftY * 1.6];

  // Ensure every flake and ember finishes cleanly before DURATION (leaving clean empty frames for stepped themes).
  const emitWindow = sweep * 0.92;
  const maxLife = Math.min(0.84, Math.max(0.38, DURATION - 0.11 - emitWindow));
  const minLife = maxLife * 0.65;
  const fSize = fx.p.flakeSize;

  // ---- 1. Deeper charred ash fragments peeling behind the bright flakes, cooling from secondary to dark.
  const mainCount = Math.round(fx.p.flakes * 0.65 * fx.intensity);
  const ashCount = Math.round(fx.p.flakes * 0.35 * fx.intensity);

  fx.sprites({
    name: 'ash', sprite: 'shard', count: ashCount, emit: emitWindow, life: [minLife * 1.04, maxLife],
    from: { shape: 'point' },
    dir: peelAngle, spread: calm ? 0.45 : 0.72, speed: [peelSpeed * 0.35, peelSpeed * 1.05],
    gravity: [flakeGravity[0] * 0.82, flakeGravity[1] * 0.8], drag: 0.35,
    size: [0.068 * fSize, 0.125 * fSize], aspect: [0.75, 1.5],
    sizeOver: keys([0, 0.3], [0.08, 1], [0.72, 0.82], [1, 0.05]),
    rot: [0, TAU], spin: calm ? [-1.2, 1.2] : [-4.5, 4.5],
    alphaOver: fade(0.04, 0.3),
    wobble: { amp: calm ? 0.03 : 0.15, freq: calm ? 1.2 : 2.3 },
    color: ['secondary', 'secondary', 'dark'], glow: 0.08,
    each(p) {
      const s = (p.i + 0.5) / Math.max(1, p.n);
      const rx = hash01(playSeed + 79, p.i, 43) - 0.5;
      const ry = hash01(playSeed + 79, p.i, 61) - 0.5;
      p.x += rx * W * bodyProfile(s) * 0.96;
      p.y += cutY(s) + 0.03 + ry * 0.12;
    },
  });

  // ---- 2. Main bright flakes peeling directly off the rising cut line and curving up & sideways on the breeze.
  fx.sprites({
    name: 'flakes', sprite: 'shard', count: mainCount, emit: emitWindow, life: [minLife, maxLife],
    from: { shape: 'point' },
    dir: peelAngle, spread: calm ? 0.48 : 0.78, speed: [peelSpeed * 0.45, peelSpeed * 1.3],
    gravity: flakeGravity, drag: 0.26,
    size: [0.062 * fSize, 0.118 * fSize], aspect: [0.85, 1.85],
    sizeOver: keys([0, 0.28], [0.08, 1], [0.74, 0.84], [1, 0.05]),
    rot: [0, TAU], spin: calm ? [-1.4, 1.4] : [-5.8, 5.8],
    alphaOver: fade(0.04, 0.26),
    wobble: { amp: calm ? 0.04 : 0.17, freq: calm ? 1.4 : 2.8 },
    color: ['core', 'primary', 'primary', 'secondary'], glow: 0.68,
    each(p) {
      // Birth position tracks the rising cut line across the body's silhouette; physics (gravity, wind, drag) stay intact.
      const s = (p.i + 0.5) / Math.max(1, p.n);
      const rx = hash01(playSeed, p.i, 17) - 0.5;
      const ry = hash01(playSeed, p.i, 31) - 0.5;
      p.x += rx * W * bodyProfile(s);
      p.y += cutY(s) + ry * 0.12;
    },
  });

  // ---- 3. The rising cut line: drawn OVER the flakes so the blazing horizontal cut seam reads crisply in every theme.
  const quadW = W * 0.94 * k;
  const quadH = Math.max(0.55, Math.min(0.9, H * 0.35)) * k;
  if (soft) {
    const glowScale = keys([0, 0.4], [0.08, 1], [0.86, 0.8], [1, 0]);
    fx.shape(glow, {
      name: 'cutLine', dur: sweep,
      pos: (u) => [0, cutY(u)],
      size: [(u) => quadW * 0.96 * glowScale(u), (u) => quadH * 0.52 * glowScale(u)],
      color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.15], [0.08, 0.52], [0.82, 0.42], [1, 0]),
      p: { radius: 0.9, power: 2.0 },
    });
  }
  fx.shape(dissolveEdge, {
    name: 'cutLine', dur: sweep,
    pos: (u) => [0, cutY(u)],
    size: [quadW, quadH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.8, alpha: 1,
    p: {
      span: cutSpan,
      thick: cutThick,
      fringe: cutFringe,
      jagged: calm ? 0.025 : 0.055,
      progress: ramp(0, 1),
      bloom: 1,
    },
  });

  // ---- 4. Sharp micro-sparks snapping outward along the cutting seam as it slices upward.
  const sparkCount = Math.round((calm ? 10 : 24) * fx.intensity);
  fx.sprites({
    name: 'edgeSparks', sprite: 'spark', count: sparkCount, emit: emitWindow * 0.95, life: [0.14, 0.28],
    from: { shape: 'point' },
    dir: peelAngle, spread: 1.5, speed: [1.2 + peelSpeed * 0.4, 2.4 + peelSpeed * 0.7],
    gravity: [flakeGravity[0] * 0.4, flakeGravity[1] * 0.5], drag: 2.8,
    size: [0.036, 0.058], aspect: [2.4, 4.2],
    sizeOver: keys([0, 0.6], [0.15, 1], [1, 0]),
    alphaOver: fade(0.05, 0.3),
    color: ['core', 'primary', 'accent'], glow: 1,
    each(p) {
      const s = (p.i + 0.5) / Math.max(1, p.n);
      const rx = hash01(playSeed + 311, p.i, 97) - 0.5;
      p.x += rx * W * bodyProfile(s) * 0.95;
      p.y += cutY(s);
    },
  });

  // ---- 5. Hot glowing embers popping off the burning cut edge and rising with the plume.
  const emberCount = Math.round(fx.p.embers * fx.intensity);
  if (emberCount > 0) {
    const emberMaxLife = Math.min(0.72, maxLife * 0.92);
    fx.sprites({
      name: 'embers', sprite: 'mote', count: emberCount, emit: emitWindow * 0.96, life: [emberMaxLife * 0.58, emberMaxLife],
      from: { shape: 'point' },
      dir: peelAngle, spread: calm ? 0.5 : 0.95, speed: [peelSpeed * 0.45, peelSpeed * 1.2],
      gravity: [flakeGravity[0] * 1.05, flakeGravity[1] * 1.2], drag: 0.35,
      size: [0.036, 0.068],
      sizeOver: keys([0, 0.35], [0.12, 1], [0.76, 0.74], [1, 0]),
      alphaOver: fade(0.05, 0.3),
      wobble: { amp: calm ? 0.04 : 0.18, freq: calm ? 1.6 : 3.6 },
      color: ['core', 'core', 'primary'], glow: 1,
      each(p) {
        const s = (p.i + 0.5) / Math.max(1, p.n);
        const rx = hash01(playSeed + 193, p.i, 73) - 0.5;
        const ry = hash01(playSeed + 193, p.i, 89) - 0.5;
        p.x += rx * W * bodyProfile(s) * 0.94;
        p.y += cutY(s) + ry * 0.08;
      },
    });
  }

  // ---- 6. Light, signal, camera feel and timed sound.
  fx.light({
    name: 'light', dur: Math.min(DURATION - 0.1, sweep + 0.25), pos: [0, H * 0.5],
    color: 'primary', intensity: keys([0, 0], [0.12, 1.15], [0.78, 0.88], [1, 0]), radius: H * 1.8 + 1.4,
  });

  // Tell the game when the cut line has swept past the body so it can hide the character sprite.
  fx.signal('gone', sweep * 0.82);

  fx.feel({ shake: 0.1 });
  fx.sound('sweep', { at: 0, pitch: 0.9, volume: 0.72 });
  fx.sound('whoosh', { at: sweep * 0.28, pitch: 1.15, volume: 0.52 });
  fx.sound('sparkle', { at: sweep * 0.72, pitch: 0.88, volume: 0.35 });
}

export default defineEffect({
  id: 'death.dissolve',
  title: 'Dissolve',
  category: 'death',
  use: 'A defeated character or prop breaks apart into drifting flakes from the feet up; place it at their feet and hide the body on the "gone" signal.',
  find: {
    en: ['dissolve', 'disintegrate', 'death dissolve', 'enemy death', 'vanish', 'fade to dust', 'turn to ash', 'crumble away', 'evaporate'],
    zh: ['消散', '瓦解', '死亡消散', '化作尘埃', '风化', '消融', '化灰'],
  },
  events: ['death.enemy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.15,
  // With height 3, width 1.8, drift 3.6, lift 2.8 and flakeSize 1.7 together, furthest reach from center is ~3.1 units.
  extentMax: 3.7,
  center: [0, 1.55],
  elemental: true,
  params: {
    height: { default: 2.0, min: 0.8, max: 3.0, about: 'Height of the dissolving body in units, from feet to head.' },
    width: { default: 1.3, min: 0.5, max: 1.8, about: 'Width of the dissolving body and cut line in units.' },
    flakes: { default: 150, min: 24, max: 240, about: 'Total number of bright and dark flakes peeling off the rising cut line.' },
    driftDir: { default: 0.85, min: -1, max: 1, about: 'Horizontal breeze direction: negative drifts left, 0 rises straight up, positive drifts right.' },
    drift: { default: 2.4, min: 0.4, max: 3.6, about: 'Strength of the sideways breeze carrying the flakes away, in units per second.' },
    lift: { default: 1.75, min: 0.5, max: 2.8, about: 'Upward buoyancy lifting the flakes and embers as they peel free.' },
    flakeSize: { default: 1.0, min: 0.5, max: 1.7, about: 'Size multiplier for the drifting flakes.' },
    embers: { default: 24, min: 0, max: 48, about: 'Number of bright glowing embers popping along the rising cut line.' },
    sweep: { default: 0.8, min: 0.4, max: 1.0, about: 'Seconds the cut line takes to sweep from feet to head.' },
  },
  variants: {
    ember: {
      about: 'A fiery cremation: hot orange-gold cut line shedding blazing embers and dark cinders upward.',
      colors: ['#ff7b1c', '#7a1c08', '#ffe066', '#fff8d6'],
      params: { embers: 44, lift: 2.4, drift: 1.2, flakeSize: 0.85 },
      parts: { ash: { colors: { secondary: '#3a140a', dark: '#140806' } } },
    },
    frost: {
      about: 'A frozen shatter: crisp ice-blue crystal diamonds drifting slowly with no embers or dark ash.',
      colors: ['#7ae8ff', '#1c6b99', '#e6fbff'],
      shapes: { shard: 'diamond' },
      params: { flakeSize: 1.45, lift: 0.75, drift: 0.9, embers: 0, sweep: 0.55 },
      parts: { ash: { off: true }, edgeSparks: { off: true } },
    },
    shadow: {
      about: 'A ghostly fade: deep violet-indigo flakes blowing hard to the left in a slow wind.',
      colors: ['#9b5cff', '#2b1054', '#e0c4ff'],
      speed: 0.75,
      params: { driftDir: -1, drift: 3.2, lift: 1.3, embers: 10, flakeSize: 1.15 },
    },
    boss: {
      about: 'A towering boss dissolve: taller, wider and denser, sweeping slowly with heavy camera shake.',
      params: { height: 2.8, width: 1.7, flakes: 220, embers: 42, sweep: 1.0, flakeSize: 1.25 },
      shake: 2.2,
    },
    snap: {
      about: 'A quick vanish for small foes: compact, fast sweep into fine dust with minimal drift.',
      params: { height: 1.0, width: 0.65, flakes: 60, flakeSize: 0.65, sweep: 0.45, drift: 0.7, embers: 6 },
      parts: { edgeSparks: { off: true } },
    },
  },
  source: 'spawn-and-death/disintegration-sweep',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
