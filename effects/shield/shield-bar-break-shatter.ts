import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import {
  shieldBarCracks,
  shieldBarFrame,
  shieldBarPips,
  shieldBreakFlare,
} from '../../shapes/shield-shield-bar-break-shatter.ts';

type Params = 'barWidth' | 'segments' | 'crackCount' | 'seamGlow' | 'barHeight' | 'shatterForce' | 'shards' | 'sparks';

const DURATION = 0.96;
// Moment the hairline finishes the last pip seam and the bar shatters outward.
const BREAK = 0.42;
const HALF_W_UV = 0.82;

/** Shared builder for full and reduced-motion plays. `calm` removes camera shake/hitstop and slows shard spin. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.barWidth;
  const H = fx.p.barHeight;
  const k = Math.sqrt(fx.intensity);
  const quad = W / HALF_W_UV;
  const halfH = Math.min(0.42, (H / W) * HALF_W_UV);
  const segs = Math.round(fx.p.segments);
  const cracks = Math.round(fx.p.crackCount);
  const force = fx.p.shatterForce;
  const scale = Math.sqrt(W / 1.45);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  // Sequential crack race 0..1 from 0.02 s to BREAK (0.46 s).
  const race = (tSec: number): number => {
    if (tSec <= 0.02) return 0;
    if (tSec >= BREAK) return 1;
    return ease.inOut((tSec - 0.02) / (BREAK - 0.02));
  };

  // ---- 1. Outer armored shield bezel & segment socket frame (holds through crack race, splits & clears swiftly on break)
  const frameDur = 0.66;
  const frameBurst = (u: number): number => {
    const t = u * frameDur;
    return t <= BREAK ? 0 : ease.outCubic(Math.min(1, (t - BREAK) / (frameDur - BREAK)));
  };
  const frameSize = (u: number): number => {
    if (!flat) return quad;
    const t = u * frameDur;
    if (t < 0.05) return quad * (0.8 + 0.2 * ease.outCubic(t / 0.05));
    if (t <= BREAK + 0.05) return quad;
    const s = 1 - ease.in(Math.min(1, (t - (BREAK + 0.05)) / (frameDur - BREAK - 0.08)));
    return s < 0.22 ? 0 : quad * s;
  };
  fx.shape(shieldBarFrame, {
    name: 'barFrame',
    dur: frameDur,
    size: frameSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.82], [0.05, 1], [BREAK / frameDur + 0.08, 0.9], [0.95, 0], [1, 0]),
    glow: flat ? 0.12 : 0.6,
    p: {
      halfW: HALF_W_UV,
      halfH,
      segments: segs,
      progress: (u) => race(u * frameDur),
      burst: frameBurst,
      line: chunk,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Segmented shield pips (stress-glow pip by pip as hairline crosses, then blast outward at BREAK)
  const pipDur = 0.6;
  const pipBurst = (u: number): number => {
    const t = u * pipDur;
    return t <= BREAK ? 0 : ease.outCubic(Math.min(1, (t - BREAK) / (pipDur - BREAK)));
  };
  const pipSize = (u: number): number => {
    if (!flat) return quad;
    const t = u * pipDur;
    if (t < 0.05) return quad * (0.8 + 0.2 * ease.outCubic(t / 0.05));
    if (t <= BREAK + 0.03) return quad;
    const s = 1 - ease.in(Math.min(1, (t - (BREAK + 0.03)) / (pipDur - BREAK - 0.06)));
    return s < 0.22 ? 0 : quad * s;
  };
  fx.shape(shieldBarPips, {
    name: 'barPips',
    dur: pipDur,
    size: pipSize,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.85], [0.05, 1], [BREAK / pipDur, 1], [0.94, 0], [1, 0]),
    glow: flat ? 0.15 : 0.72,
    p: {
      halfW: HALF_W_UV,
      halfH,
      segments: segs,
      progress: (u) => race(u * pipDur),
      burst: pipBurst,
      flash: (u) => {
        const t = u * pipDur;
        return t < BREAK - 0.04 ? 0 : Math.max(0, 1 - Math.abs(t - BREAK) / 0.09);
      },
      solid: flat ? 1 : 0,
      phase,
    },
  });

  // ---- 3. Racing white hairline seam crack (races pip-by-pip across 0.02..BREAK, flares brightly, then shatters)
  const crackDur = 0.52;
  const crackSize = (u: number): number => {
    if (!flat) return quad;
    const t = u * crackDur;
    if (t <= BREAK + 0.03) return quad;
    const s = 1 - ease.in(Math.min(1, (t - (BREAK + 0.03)) / (crackDur - BREAK - 0.05)));
    return s < 0.22 ? 0 : quad * s;
  };
  fx.shape(shieldBarCracks, {
    name: 'seamCracks',
    dur: crackDur,
    size: crackSize,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0], [0.05, 1], [BREAK / crackDur, 1], [0.96, 0], [1, 0]),
    glow: flat ? 0.25 : 1,
    p: {
      halfW: HALF_W_UV,
      halfH,
      segments: segs,
      cracks,
      seamGlow: fx.p.seamGlow,
      progress: (u) => race(u * crackDur),
      burst: (u) => {
        const t = u * crackDur;
        return t <= BREAK ? 0 : ease.out(Math.min(1, (t - BREAK) / (crackDur - BREAK)));
      },
      solid: flat ? 1 : 0,
      phase,
    },
  });

  // ---- 4. Break-moment horizontal flash flare right at BREAK
  const flareW = quad * (0.95 + 0.25 * force);
  const flareH = quad * (0.45 + 0.2 * force);
  fx.shape(shieldBreakFlare, {
    name: 'breakFlash',
    at: BREAK - 0.02,
    dur: flat ? 0.18 : 0.24,
    size: flat
      ? [(u) => flareW * bump(0.28)(u), (u) => flareH * bump(0.28)(u)]
      : [flareW, flareH],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.22, 0.95], [0.95, 0], [1, 0]),
    glow: flat ? 0.25 : 1,
    p: {
      span: 0.85,
      height: Math.min(0.45, halfH * 1.15),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Expanding break shockwave ring around the shattered meter
  const ringScale = 0.72 + 0.3 * force;
  const ringW = quad * 1.12 * ringScale;
  const ringH = quad * 0.7 * ringScale;
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockRing',
      at: BREAK - 0.01,
      dur: 0.34,
      size: [ringW, ringH],
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.24, 0.9, ease.outCubic), width: ramp(0.11 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'shockRing',
      at: BREAK - 0.01,
      dur: 0.38,
      size: [ringW, ringH],
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      alpha: keys([0, 0.15], [0.15, 0.85], [0.95, 0], [1, 0]),
      glow: 0.9,
      p: { radius: ramp(0.24, 0.88, ease.outCubic), width: ramp(0.12, 0.025, ease.out), bloom: 0.85 },
    });
  }

  // ---- 6. Flying tumbling shield pip shards blasting outward and falling under real gravity
  const shardColors = ['primary', 'secondary', 'accent'] as const;
  const shardPerRole = (fx.p.shards / 3) * k;
  for (const role of shardColors) {
    fx.sprites({
      name: 'shards',
      at: BREAK + 0.01,
      sprite: 'shard',
      count: shardPerRole,
      emit: 0.05,
      life: flat ? [0.24, 0.42] : [0.28, 0.46],
      from: { shape: 'box', w: W * 1.9, h: H * 1.55 },
      speed: [(calm ? 1.0 : 1.8) * force, (calm ? 2.0 : 4.0) * force],
      drag: 3.9,
      gravity: 4.5,
      size: [0.095 * (pix ? 0.72 : 1) * scale, 0.165 * (pix ? 0.72 : 1) * scale],
      aspect: pix ? [1, 1.5] : [1.3, 2.3],
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-10, 10],
      sizeOver: fall(0.35),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: role,
      glow: flat ? 0.15 : 0.82,
    });
  }

  // ---- 7. Seam hairline sparks (during the crack race) + shatter streaks (at BREAK)
  fx.sprites({
    name: 'sparks',
    at: 0.05,
    sprite: 'flare',
    count: fx.p.sparks * 0.45 * k,
    emit: BREAK - 0.08,
    life: [0.15, 0.25],
    from: { shape: 'box', w: W * 1.85, h: H * 1.2 },
    speed: [0.5 * force, 1.4 * force],
    drag: 4.5,
    gravity: 1.5,
    size: [0.07 * scale, 0.12 * scale],
    sizeOver: pix ? keys([0, 0.5], [0.25, 1], [1, 0]) : bump(0.3),
    alphaOver: pix ? undefined : bump(0.35),
    spin: calm ? 0 : [-4, 4],
    color: ['core', 'accent'],
    glow: flat ? 0.25 : 1,
  });

  fx.sprites({
    name: 'sparks',
    at: BREAK,
    sprite: 'spark',
    count: fx.p.sparks * 0.7 * k,
    emit: 0.04,
    life: [0.18, 0.36],
    from: { shape: 'box', w: W * 1.85, h: H * 1.1 },
    speed: [(calm ? 1.3 : 2.2) * force, (calm ? 2.5 : 4.6) * force],
    drag: 5.0,
    gravity: 2.2,
    size: [0.048 * scale, 0.085 * scale],
    aspect: [2.4, 4.4],
    sizeOver: fall(0.3),
    alphaOver: pix ? undefined : fade(0.05, 0.45),
    color: ['core', 'primary', 'accent'],
    glow: flat ? 0.2 : 1,
  });

  // ---- 8. Shatter flash light
  fx.light({
    name: 'light',
    dur: 0.82,
    color: 'primary',
    intensity: keys([0, 0.3], [BREAK / 0.82, 1.5], [0.75, 0.3], [1, 0]),
    radius: W * 3.0,
  });

  // ---- Sound & camera feel
  fx.sound('zap', { at: 0.04, volume: 0.45, pitch: 1.25 });
  fx.sound('shield', { at: BREAK, volume: 0.7, pitch: 0.85 });
  fx.sound('pop', { at: BREAK + 0.02, volume: 0.65, pitch: 1.1 });
  if (!calm) {
    fx.feel({ at: BREAK, shake: 0.2, hitstop: 35, zoom: 0.025 });
  }
}

export default defineEffect({
  id: 'shield.shield-bar-break-shatter',
  title: 'Shield Bar Break Shatter',
  category: 'shield',
  use: 'A segmented shield or armour bar cracks pip by pip along its seams with a glowing white hairline, then flashes and shatters outward into falling shards.',
  find: {
    en: ['shield bar break', 'armor shatter', 'guard break', 'segmented meter crack', 'pip fracture', 'aegis break', 'hud shield shatter'],
    zh: ['护盾条破碎', '破防碎裂', '护甲条断裂', '格挡破碎', '能量槽碎裂'],
  },
  events: ['shield.break', 'hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  // At barWidth 2.2 and shatterForce 1.8 the shockwave and outward shards/sparks stay within 4.3 units.
  extentMax: 4.3,
  elemental: true,
  source: 'shield-bar-break-shatter/aegis-pip-seam-hairline',
  params: {
    barWidth: { default: 1.45, min: 0.75, max: 2.2, about: 'Half-width of the segmented shield meter in units; 1.45 spans a standard character ward bar.' },
    segments: { default: 5, min: 3, max: 8, about: 'Number of shield pips along the segmented meter; rounded to a whole number.' },
    crackCount: { default: 3, min: 1, max: 6, about: 'Number of jagged hairline fracture branches racing through each shield pip; rounded to a whole number.' },
    seamGlow: { default: 1.0, min: 0.25, max: 2.0, about: 'Brightness and thickness of the glowing hairline crack racing across the pip seams.' },
    barHeight: { default: 0.36, min: 0.2, max: 0.65, about: 'Half-height of the shield meter pips in units; 0.2 is a sleek bar, 0.65 a heavy tank ward.' },
    shatterForce: { default: 1.0, min: 0.45, max: 1.8, about: 'Outward burst speed of the shattering pip shards and break shockwave.' },
    shards: { default: 24, min: 0, max: 48, about: 'Number of shield pip shards blasting outward and falling when the bar shatters; 0 for none.' },
    sparks: { default: 18, min: 0, max: 40, about: 'Hairline seam sparks and shatter streaks snapping off the breaking bar; 0 for none.' },
  },
  variants: {
    aegisGold: {
      about: 'Royal paladin ward break: a thick golden-amber four-pip shield bar shattering with heavy shards.',
      colors: ['#ffd166', '#b86b11', '#fff3b0'],
      params: { segments: 4, barHeight: 0.52, crackCount: 4, shatterForce: 1.4, shards: 36 },
    },
    plasmaCell: {
      about: 'High-tech neon energy meter: eight sleek cyan pips fracturing rapidly with magenta seams and bright sparks.',
      colors: ['#3ef2ff', '#274bdb', '#ff47c2'],
      speed: 1.3,
      params: { segments: 8, barHeight: 0.26, seamGlow: 1.7, sparks: 34 },
    },
    crimsonGuard: {
      about: 'Heavy boss armour break: a wide crimson-orange six-pip meter cracking in dense webs before an explosive shatter.',
      colors: ['#ff4d4d', '#7a1626', '#ffba3b'],
      params: { barWidth: 1.9, segments: 6, crackCount: 6, shatterForce: 1.65, shards: 42 },
      shake: 1.6,
    },
    glassWard: {
      about: 'Fragile crystalline barrier: fine icy cracks spidering gently across the pips with no outer shockwave ring.',
      colors: ['#9bf6ff', '#4895ef', '#e0fbfc'],
      params: { crackCount: 5, seamGlow: 0.65, shatterForce: 0.7, shards: 30 },
      parts: { shockRing: { off: true } },
    },
    miniPip: {
      about: 'Compact three-pip enemy shield break with lighter debris and muted camera punch.',
      params: { barWidth: 0.85, segments: 3, barHeight: 0.24, shards: 12, sparks: 10 },
      volume: 0.7,
      shake: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
