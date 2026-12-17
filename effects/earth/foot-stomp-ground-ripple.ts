import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { kettleStoneSlab } from '../../shapes/earth-foot-stomp-ground-ripple.ts';

type Params =
  | 'glyphCount'
  | 'pulseRate'
  | 'lineGlow'
  | 'ringRadius'
  | 'rippleReach'
  | 'notchWidth'
  | 'gritBounce'
  | 'tempoSparks';

/** Two seconds: exact whole frames at 12 fps (pixel), 15 fps (toon), and 60 fps (neon), and divisible by 1.0 s particle life. */
const PERIOD = 2;
const RELEASE = 0.55;
const PHASE_OFFSET = 0.14;

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = flat ? 1 : 0;
  const lightBg = fx.look.backdrop === 'light';

  const notches = Math.round(fx.p.glyphCount);
  const cycles = calm ? 1 : Math.max(1, Math.round(fx.p.pulseRate));
  const glowAmt = calm ? fx.p.lineGlow * 0.78 : fx.p.lineGlow;
  const R = fx.p.ringRadius;
  const reach = fx.p.rippleReach;
  const notchW = fx.p.notchWidth;

  // Seamless beat phase (0..1 per cycle, identical at u = 0 and u = 1 because cycles is an integer).
  const beatPhase = (u: number): number => (u * cycles + PHASE_OFFSET) % 1;

  // Stomp downbeat flash peaks cleanly right at the start of each bar and relaxes smoothly.
  const stompPulse = (u: number): number => {
    const p = beatPhase(u);
    if (p < 0.04) return ease.out(p / 0.04);
    if (p < 0.34) return ease.out(1 - (p - 0.04) / 0.3);
    return 0;
  };

  // Clean release curves: flat themes collapse briskly to 0 at full alpha (zero ghosting); soft themes shrink + fade.
  const closeFlatScale = (e: number): number => {
    const s = 1 - ease.in(Math.min(1, e / 0.74));
    return s < 0.32 ? 0 : s;
  };
  const closeSoftScale = (e: number): number => 1 - 0.35 * ease.in(Math.min(1, e / 0.85));
  const shapeClose = flat
    ? { size: closeFlatScale, alpha: (e: number) => (closeFlatScale(e) > 0 ? 1 : 0) }
    : { size: closeSoftScale, alpha: keys([0, 1], [0.76, 0]) };
  const particleClose = {
    size: keys([0, 1], [0.42, 0]),
    alpha: flat ? (e: number) => (e < 0.42 ? 1 : 0) : keys([0, 1], [0.42, 0]),
  };

  // ---- 1. Carved kettlestone flagstone slab on the floor with sequential lighting tempo notches
  const slabSize = R * 1.48;
  fx.shape(kettleStoneSlab, {
    name: 'stoneRing',
    space: 'ground',
    size: slabSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.62 : 0,
    p: {
      notches,
      phase: beatPhase,
      stomp: stompPulse,
      glow: glowAmt,
      notchW,
      solid: solidFlag,
    },
    close: shapeClose,
  });

  // ---- 2. Expanding ground shockwave ring rippling outward on each stomp downbeat
  const rippleSize = R * reach * 1.24;
  if (flat) {
    fx.shape(solidRing, {
      name: 'stompWave',
      space: 'ground',
      size: rippleSize,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: {
        radius: (u) => 0.24 + 0.58 * ease.outCubic(beatPhase(u)),
        width: (u) => {
          const p = beatPhase(u);
          if (p > 0.78) return 0;
          const env = p < 0.08 ? p / 0.08 : 1 - (p - 0.08) / 0.7;
          return (0.11 + 0.05 * Math.min(1.5, glowAmt)) * (0.36 + 0.64 * env);
        },
      },
      close: shapeClose,
    });
  } else {
    fx.shape(ring, {
      name: 'stompWave',
      space: 'ground',
      size: rippleSize,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.9,
      alpha: (u) => {
        const p = beatPhase(u);
        const env = p < 0.08 ? ease.out(p / 0.08) : Math.pow(Math.max(0, 1 - (p - 0.08) / 0.86), 1.4);
        return env * Math.min(0.92, 0.58 + 0.24 * glowAmt);
      },
      p: {
        radius: (u) => 0.22 + 0.56 * ease.outCubic(beatPhase(u)),
        width: (u) => 0.075 * (1 - 0.65 * beatPhase(u)) * Math.min(1.4, 0.75 + 0.3 * notchW),
        bloom: 0.72,
      },
      close: shapeClose,
    });
  }

  // ---- 3. Sweeping tempo light ribbon racing clockwise around the carved groove from notch to notch
  const arcRadius = slabSize * 0.48;
  const arcWidth = (u: number): number => {
    const p = beatPhase(u);
    const env = Math.sin(p * Math.PI);
    const base = (pix ? 0.11 : 0.078) * Math.min(1.45, 0.72 + 0.32 * notchW);
    const w = base * env;
    return flat && w < 0.02 ? 0 : w;
  };
  fx.ribbon({
    name: 'tempoArc',
    space: 'ground',
    segments: 20,
    path: (s, u) => {
      const p = beatPhase(u);
      const head = p;
      const tail = Math.max(0, p - 0.26);
      const frac = tail + (head - tail) * s;
      const a = Math.PI * 0.5 - frac * Math.PI * 2;
      return [Math.cos(a) * arcRadius, Math.sin(a) * arcRadius];
    },
    width: arcWidth,
    taper: (s) => Math.sin(s * Math.PI),
    color: lightBg ? ['accent', 'primary', 'secondary'] : ['accent', 'core', 'primary'],
    alpha: flat ? (u) => (arcWidth(u) > 0 ? 1 : 0) : (u) => Math.sin(beatPhase(u) * Math.PI) * 0.88,
    glow: soft ? 0.88 : 0,
    close: shapeClose,
  });

  // ---- 4. Center stomp hearth sigil pulsing brightly when the foot strikes the beat
  if (flat) {
    fx.shape(disc, {
      name: 'centerSigil',
      space: 'ground',
      size: (u) => slabSize * (0.14 + 0.08 * stompPulse(u)),
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: { radius: 0.72, hole: 0.28, bloom: 0 },
      close: shapeClose,
    });
  } else {
    fx.shape(glow, {
      name: 'centerSigil',
      space: 'ground',
      size: (u) => slabSize * (0.28 + 0.24 * stompPulse(u) * Math.min(1.5, glowAmt)),
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.95,
      alpha: (u) => (0.24 + 0.62 * stompPulse(u)) * Math.min(1.25, 0.65 + 0.32 * glowAmt),
      p: { power: 1.7 },
      close: shapeClose,
    });
  }

  // ---- 5. Loose flagstone grit & pebbles hopped upward by the stomp under real downward gravity (life <= 1.0 divides PERIOD = 2)
  const gritRate = fx.p.gritBounce * k * (calm ? 0.45 : 1) * (pix ? 0.72 : 1);
  const gritSizeOver = flat
    ? keys([0, 0.35], [0.16, 1], [0.74, 0.82], [0.88, 0.42], [0.881, 0])
    : keys([0, 0.3], [0.18, 1], [0.76, 0.84], [1, 0.2]);
  fx.sprites({
    name: 'gritBounce',
    sprite: 'shard',
    rate: gritRate,
    life: [0.5, 1.0],
    from: { shape: 'ring', r: R * 0.72 },
    dir: Math.PI * 0.5,
    spread: calm ? 0.55 : 0.95,
    speed: calm ? [0.65, 1.15] : [1.15, 2.05],
    drag: 0.85,
    gravity: calm ? 1.8 : 3.4,
    size: pix ? [0.06, 0.095] : [0.068, 0.115],
    aspect: [1.2, 1.8],
    sizeOver: gritSizeOver,
    rot: [0, Math.PI],
    spin: calm ? [-2, 2] : [-6.5, 6.5],
    color: lightBg ? ['secondary', 'primary', 'accent'] : ['secondary', 'primary', 'core'],
    alphaOver: flat ? undefined : fade(0.08, 0.34),
    glow: soft ? 0.58 : 0,
    close: particleClose,
  });

  // ---- 6. Glowing rhythm sparks lifting softly off the carved tempo notches (life <= 1.0 divides PERIOD = 2)
  const sparkRate = fx.p.tempoSparks * k * (calm ? 0.45 : 1) * (pix ? 0.72 : 1);
  const sparkSizeOver = flat
    ? keys([0, 0.25], [0.28, 1], [0.7, 0.55], [0.701, 0])
    : bump(0.32);
  fx.sprites({
    name: 'tempoSparks',
    sprite: 'flare',
    rate: sparkRate,
    life: [0.5, 1.0],
    from: { shape: 'ring', r: R * 0.68 },
    dir: Math.PI * 0.5,
    spread: 0.65,
    speed: calm ? [0.22, 0.5] : [0.42, 0.92],
    drag: 1.5,
    gravity: -0.55,
    size: pix ? [0.072, 0.112] : [0.09, 0.165],
    sizeOver: sparkSizeOver,
    rot: pix ? 0 : [0, 1.5],
    spin: pix ? 0 : [-2.4, 2.4],
    color: lightBg ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'],
    alphaOver: flat ? undefined : fade(0.1, 0.36),
    glow: soft ? 0.92 : 0,
    close: particleClose,
  });

  // ---- 7. Ground light pulsing with the stomp beat and carved tempo ring
  fx.light({
    name: 'light',
    pos: [0, 0],
    color: 'accent',
    intensity: (u) => (0.38 + 1.05 * stompPulse(u)) * Math.min(1.5, glowAmt),
    radius: R * reach * 1.8 + 0.8,
  });

  // Ground rhythm ambience + crisp closing chime on stop.
  fx.sound('heavy', { loop: true, volume: 0.32, pitch: 0.85 });
  fx.sound('sparkle', { when: 'stop', volume: 0.42, pitch: 1.15 });
}

export default defineEffect({
  id: 'earth.foot-stomp-ground-ripple',
  title: 'Foot Stomp Ground Ripple',
  category: 'earth',
  kind: 'rings',
  objects: ['stoneRing'],
  use: 'A carved kettlestone ring of tempo notches lights one mark at a time to a rhythmic foot stomp, pulsing shockwaves across the ground and relighting on each downbeat.',
  find: {
    en: [
      'foot stomp',
      'ground ripple',
      'tempo glyph',
      'kettlestone',
      'rhythm ring',
      'stomp shockwave',
      'beat floor rune',
      'earth pulse',
    ],
    zh: ['踏步震波', '地面涟漪', '节拍符文', '踩踏光环', '大地律动', '节奏地阵'],
  },
  events: ['world.quake', 'buff.speed', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.25,
  // At ringRadius 2.0, rippleReach 1.8: rippleSize = 4.46, active shockwave reaches ~3.48 -> extentMax 3.9 keeps param-reach & extent-max-used clean.
  extentMax: 3.9,
  source: 'foot-stomp-ground-ripple/kettlestone-tempo-glyph',
  params: {
    glyphCount: {
      default: 8,
      min: 4,
      max: 12,
      about: 'Number of carved tempo notches arranged around the kettlestone ring; rounded to a whole number.',
    },
    pulseRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Number of full stomp-and-notch cycles per loop period; rounded to a whole number so the loop stays seamless.',
    },
    lineGlow: {
      default: 1.1,
      min: 0.35,
      max: 2.0,
      about: 'Brightness and glow strength of the carved stone grooves, active tempo notches, and downbeat flash.',
    },
    ringRadius: {
      default: 1.35,
      min: 0.85,
      max: 2.0,
      about: 'Radius of the carved kettlestone flagstone ring on the ground, in units.',
    },
    rippleReach: {
      default: 1.25,
      min: 0.85,
      max: 1.8,
      about: 'How far outward the ground stomp ripple expands relative to the kettlestone radius.',
    },
    notchWidth: {
      default: 1.0,
      min: 0.55,
      max: 1.65,
      about: 'Thickness of the radial carved tempo notches and sweeping beat ribbon.',
    },
    gritBounce: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Loose flagstone pebbles and grit bounced into the air by each stomp per second; 0 for none.',
    },
    tempoSparks: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Luminous rhythm motes rising off the lit tempo notches per second; 0 for none.',
    },
  },
  variants: {
    runeBeat: {
      about: 'Five turquoise marks light in sequence on a dark stone seal that flashes gold on each beat.',
      colors: ['#26faff', '#171232', '#ffc348', '#fffce2'],
      params: { glyphCount: 5, pulseRate: 4, lineGlow: 1.65, ringRadius: 1.65, notchWidth: 0.95, gritBounce: 0, tempoSparks: 0 },
      parts: { stompWave: { off: true }, tempoArc: { off: true }, centerSigil: { size: 0.75 } },
    },
    hearthDrum: {
      about: 'Warm firelit tavern kettlestone: eight wide amber-and-gold notches pulsing steadily with lively bounced grit.',
      colors: ['#ffd166', '#4a3228', '#ff6b35', '#fff6d6'],
      params: { glyphCount: 8, pulseRate: 2, lineGlow: 1.45, notchWidth: 1.35, gritBounce: 28 },
    },
    warStomp: {
      about: 'Heavy martial cadence: four bold crimson notches driving a wide ground shockwave with dense flying pebbles.',
      colors: ['#ff8c66', '#2b2433', '#ff2e4c', '#ffe8a3'],
      speed: 0.85,
      params: { glyphCount: 4, pulseRate: 1, ringRadius: 1.85, rippleReach: 1.65, lineGlow: 1.8, gritBounce: 40 },
    },
    swiftReel: {
      about: 'Rapid festive reel tempo: twelve fine emerald-and-cyan notches racing round a tight stone circle with bright sparks.',
      colors: ['#5cf2c2', '#173642', '#38d9ff', '#f0fffb'],
      speed: 1.2,
      params: { glyphCount: 12, pulseRate: 4, ringRadius: 1.1, notchWidth: 0.75, tempoSparks: 28 },
    },
    silentStone: {
      about: 'Minimal carved tempo dial with zero bounced grit or sparks and no ribbon, leaving only the pulsing stone glyphs.',
      params: { glyphCount: 6, pulseRate: 1, gritBounce: 0, tempoSparks: 0 },
      parts: { tempoArc: { off: true } },
      volume: 0.55,
    },
    floatingGlyphs: {
      about: 'Pure rhythm shockwave with the stone slab hidden: a sweeping violet-and-pink tempo arc, ring ripple, and sparks.',
      colors: ['#a875ff', '#261b4d', '#ff54c8', '#ffffff'],
      params: { pulseRate: 2, lineGlow: 1.6, tempoSparks: 24 },
      parts: { stoneRing: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
