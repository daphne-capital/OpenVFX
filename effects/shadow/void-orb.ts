import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { voidRim, voidSphere } from '../../shapes/void-orb.ts';

type Params = 'size' | 'pullRadius' | 'streaks' | 'motes' | 'pulse' | 'swirl' | 'shards' | 'burst';

/** Seconds for each act: swells 0..0.4, hangs pulsing 0.4..1.0, collapses 1.0..1.12, bursts 1.12..1.5. */
const SWELL = 0.4;
const HOLD_END = 1.0;
const COLLAPSE = 1.12;
const DURATION = 1.5;
/** Quad margin for expanding burst rings so soft glow fades to zero before the quad edge. */
const ROOM = 1.24;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * Shared builder for normal and reduced-motion playback. `calm` removes rapid pulse throbbing, starburst
 * flash, swirl spin and camera shake while keeping the swell-eat-collapse-burst silhouette unmistakable.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const pullR = Math.max(fx.p.pullRadius, S * 1.35);
  const kS = S / 0.9;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const swirl = calm ? 0 : fx.p.swirl;
  const pulseAmp = calm ? fx.p.pulse * 0.2 : fx.p.pulse;
  const burstScale = fx.p.burst;

  // ---- 1. Streaks and motes around the orb pulled in and vanishing right at its edge (0.06 -> 1.10 s)
  const pullCurve = calm ? (u: number): number => u ** 1.5 : (u: number): number => u ** 1.85;
  const edgeInner = S * 0.84;
  const edgeSpan = Math.max(S * 0.28, 0.14);

  // Read-only position check so particles vanish cleanly right at the sphere edge without overriding wind/floor.
  const swallowStreak = (p: Particle): void => {
    const dist = Math.hypot(p.x, p.y);
    const swirlTilt = calm ? 0 : Math.atan2(swirl * 0.22 * (1 - p.u), 1);
    p.rot = Math.atan2(-p.y, -p.x) + swirlTilt;
    const cut = clamp01((dist - edgeInner) / edgeSpan);
    p.size *= cut;
    p.alpha *= cut;
  };
  const swallowMote = (p: Particle): void => {
    const dist = Math.hypot(p.x, p.y);
    const cut = clamp01((dist - edgeInner) / edgeSpan);
    p.size *= cut;
    p.alpha *= cut;
  };

  if (fx.p.streaks > 0) {
    fx.sprites({
      name: 'streaks', at: 0.06, dur: 0.74, sprite: 'spark', rate: fx.p.streaks * 1.35 * n,
      life: [0.24, 0.34], from: { shape: 'ring', r: pullR * 0.94 }, speed: [-0.95, 0.95], drag: 5.5,
      pull: { to: [0, 0], over: pullCurve }, orbit: calm ? 0 : [swirl * 0.75, swirl * 1.15], rot: 'radial',
      size: [0.068 * Math.sqrt(kS), 0.105 * Math.sqrt(kS)], aspect: [2.8, 4.6],
      sizeOver: keys([0, 0.3], [0.18, 1], [0.88, 0.92], [1, 0]),
      alphaOver: fade(0.1, 0.12), color: ['secondary', 'accent', 'core', 'core'], glow: 1,
      each: swallowStreak,
    });
  }
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes', at: 0.06, dur: 0.72, sprite: 'mote', rate: fx.p.motes * 1.35 * n,
      life: [0.26, 0.36], from: { shape: 'ring', r: pullR * 0.92 }, speed: [-0.9, 0.9], drag: 5.5,
      pull: { to: [0, 0], over: pullCurve }, orbit: calm ? 0 : [swirl * 0.65, swirl * 1.05],
      size: [0.072 * Math.sqrt(kS), 0.12 * Math.sqrt(kS)],
      sizeOver: keys([0, 0.25], [0.18, 1], [0.86, 0.88], [1, 0]),
      alphaOver: fade(0.1, 0.14), color: ['accent', 'secondary', 'core'], glow: 0.95,
      each: swallowMote,
    });
  }

  // ---- 2. The dark sphere of nothingness + thin bright rim: swells 0..0.4, hangs pulsing 0.4..1.0, collapses 1.0..1.12
  const orbQuad = S * 1.46;
  const maxRad = 0.68;
  const orbRadius = (u: number): number => {
    const t = u * COLLAPSE;
    if (t < SWELL) {
      return maxRad * (0.04 + 0.96 * ease.outCubic(t / SWELL));
    }
    if (t < HOLD_END) {
      const h = (t - SWELL) / (HOLD_END - SWELL);
      // Two ominous rhythmic pulses while hanging in place.
      const beat = Math.sin(h * TAU * 2);
      return maxRad * (1 + 0.08 * pulseAmp * beat);
    }
    const c = (t - HOLD_END) / (COLLAPSE - HOLD_END);
    return maxRad * Math.max(0, 1 - ease.inCubic(c));
  };
  const orbThrob = (u: number): number => {
    const t = u * COLLAPSE;
    if (t < SWELL || t >= HOLD_END) return t >= HOLD_END ? 1 : 0;
    const h = (t - SWELL) / (HOLD_END - SWELL);
    return 0.5 + 0.5 * Math.sin(h * TAU * 2) * Math.min(1, pulseAmp);
  };
  const rimW = (u: number): number => {
    const t = u * COLLAPSE;
    const base = flat ? 0.068 * Math.sqrt(chunk) : 0.048;
    if (t < SWELL) return base * (0.55 + 0.45 * ease.out(t / SWELL));
    if (t < HOLD_END) {
      const h = (t - SWELL) / (HOLD_END - SWELL);
      return base * (1 + 0.26 * pulseAmp * (0.5 + 0.5 * Math.sin(h * TAU * 2)));
    }
    const c = (t - HOLD_END) / (COLLAPSE - HOLD_END);
    return c > 0.88 ? base * 1.3 * Math.max(0, (1 - c) / 0.12) : base * (1 + 0.45 * c);
  };

  fx.shape(voidSphere, {
    name: 'orb', dur: COLLAPSE, size: orbQuad,
    color: 'secondary', color2: 'accent', glow: 0,
    alpha: flat ? 1 : keys([0, 0.4], [0.06, 1], [0.96, 1], [1, 0]),
    p: { radius: orbRadius, swirl, throb: orbThrob, tint: fx.recoloured('orb') ? 1 : 0 },
  });
  fx.shape(voidRim, {
    name: 'orb', dur: COLLAPSE, size: orbQuad,
    color: 'accent', color2: fx.recoloured('orb') ? 'primary' : 'core', color3: 'secondary', glow: 0.92,
    alpha: flat ? 1 : keys([0, 0.5], [0.06, 1], [0.96, 1], [1, 0]),
    p: {
      radius: orbRadius, width: rimW,
      hot: keys([0, 0.3], [SWELL / COLLAPSE, 0.5], [HOLD_END / COLLAPSE, 0.68], [0.96, 1]),
      ripple: calm ? 0.005 : 0.022, halo: 0.18, glow: 0.9,
    },
  });

  // ---- 3. Short flash of the bad role right at collapse (1.11 -> 1.27 s)
  const flashSize = 0.96 * S * Math.sqrt(burstScale);
  if (!calm) {
    fx.shape(burst, {
      name: 'flash', at: COLLAPSE - 0.01, dur: 0.15, rot: fx.rand.angle(),
      size: keys([0, flashSize * 0.45], [0.22, flashSize * 1.38], [0.76, flashSize * 0.92], [1, 0]),
      color: 'bad', color2: 'core', glow: 1,
      alpha: flat ? 1 : keys([0, 1], [0.62, 0.95], [1, 0]),
      p: { spikes: 7, sharp: 2.2, inner: 0.24, jitter: 0.45 },
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'flash', at: COLLAPSE - 0.01, dur: 0.17,
      size: ramp(flashSize * 0.85, flashSize * 1.9, ease.outExpo),
      color: 'bad', color2: 'core', glow: 1, alpha: keys([0, 0.98], [0.32, 0.78], [1, 0]), p: { power: 1.55 },
    });
  }

  // ---- 4. Expanding burst shock ring + dynamic light at collapse (1.12 -> 1.38 s)
  const ringQuad = 1.72 * S * Math.sqrt(burstScale) * ROOM;
  const hotBad: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.bad) ? 'core' : 'bad';
  if (flat) {
    fx.shape(solidRing, {
      name: 'burstRing', at: COLLAPSE, dur: 0.26, size: ringQuad, color: 'bad', color2: 'core', glow: 0,
      p: { radius: ramp(0.1 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.24 / ROOM, 0) },
    });
  } else {
    // `ring` paints c0 at the band's centre and c1 into the outer halo, so hotBad->bad gives a vivid crimson bloom.
    fx.shape(ring, {
      name: 'burstRing', at: COLLAPSE, dur: 0.25, size: ringQuad, color: hotBad, color2: 'bad', glow: 1,
      alpha: keys([0, 1], [0.42, 0.88], [1, 0]),
      p: { radius: ramp(0.1 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.22 / ROOM, 0.03 / ROOM, ease.out), bloom: 1 },
    });
  }
  fx.light({
    name: 'burstRing', dur: 1.42, color: 'bad', radius: 3.4 * S + 1,
    intensity: keys([0, 0.2], [SWELL / 1.42, 0.6], [HOLD_END / 1.42, 0.75], [COLLAPSE / 1.42, 2.5], [0.88, 0.75], [1, 0]),
  });

  // ---- 5. Ring of dark shards + hot bad-role rift splinters thrown outward under real gravity (1.12 -> 1.43 s)
  const shardSpeed: readonly [number, number] = [
    4.6 * Math.sqrt(kS) * Math.sqrt(burstScale),
    7.4 * Math.sqrt(kS) * Math.sqrt(burstScale),
  ];
  fx.sprites({
    name: 'shards', at: COLLAPSE, sprite: 'shard', count: Math.round(fx.p.shards * k), emit: 0.015,
    life: [0.21, 0.29], from: { shape: 'ring', r: 0.24 * S },
    speed: shardSpeed, drag: 2.7, gravity: 5.5 * kS,
    size: [0.125 * Math.sqrt(kS), 0.2 * Math.sqrt(kS)], aspect: [1.35, 2.3],
    rot: [0, TAU], spin: calm ? 0 : [-11, 11],
    sizeOver: keys([0, 0.82], [0.16, 1.1], [0.78, 0.88], [1, 0]),
    alphaOver: flat ? fade(0.04, 0.05) : keys([0, 1], [0.68, 0.92], [1, 0]),
    color: fx.recoloured('shards')
      ? ['primary', 'accent', 'secondary', 'secondary']
      : flat ? ['bad', 'dark', 'dark', 'dark', 'dark'] : ['bad', 'secondary', 'dark', 'dark'],
    glow: flat ? 0.1 : 0.38,
  });
  fx.sprites({
    name: 'shards', at: COLLAPSE, sprite: 'spark', count: Math.round(fx.p.shards * 0.55 * k), emit: 0.015,
    life: [0.18, 0.26], from: { shape: 'ring', r: 0.26 * S },
    speed: [shardSpeed[0] * 1.04, shardSpeed[1] * 1.12], drag: 2.9, gravity: 5.5 * kS,
    size: [0.06 * Math.sqrt(kS), 0.095 * Math.sqrt(kS)], aspect: [2.2, 3.8],
    sizeOver: keys([0, 1], [0.76, 0.88], [1, 0]), alphaOver: flat ? fade(0.04, 0.05) : fall(0.5),
    color: [hotBad, 'bad', 'accent'], glow: 1,
  });

  // ---- Sound & camera feel
  fx.sound('charge', { at: 0, pitch: 0.72, volume: 0.7 });
  fx.sound('whoosh', { at: HOLD_END - 0.02, pitch: 1.35, volume: 0.65 });
  fx.sound('heavy', { at: COLLAPSE, pitch: 0.95, volume: 0.85 });
  if (!calm) {
    fx.feel({ at: SWELL, shake: 0.06 });
    fx.feel({ at: COLLAPSE, shake: 0.32, zoom: 0.04, hitstop: 50 });
  } else {
    fx.feel({ at: COLLAPSE, hitstop: 50 });
  }
}

export default defineEffect({
  id: 'shadow.void-orb',
  title: 'Void sphere',
  category: 'shadow',
  use: 'A sphere of nothingness swells, swallows matter around it while pulsing, then collapses and shatters into dark shards. Play it at the spell target.',
  find: {
    en: ['void sphere', 'void orb', 'shadow orb', 'dark orb', 'dark sphere', 'gravity orb', 'shadow bomb', 'void spell', 'nothingness'],
    zh: ['虚空球', '暗影球', '黑球', '虚空法球', '吞噬球', '暗黑爆裂'],
  },
  events: ['spell.cast', 'explode.small'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  extentMax: 5.0,
  elemental: true,
  params: {
    size: {
      default: 0.9, min: 0.45, max: 1.65,
      about: 'Hanging radius of the dark void sphere in units.',
    },
    pullRadius: {
      default: 2.3, min: 1.2, max: 4,
      about: 'Outer radius in units from which streaks and motes are pulled in toward the sphere.',
    },
    streaks: {
      default: 22, min: 0, max: 52,
      about: 'Streaks pulled into the void sphere per second while it swells and hangs; 0 for none.',
    },
    motes: {
      default: 18, min: 0, max: 44,
      about: 'Small motes drifting inward and vanishing at the sphere edge per second; 0 for none.',
    },
    pulse: {
      default: 1, min: 0, max: 2.2,
      about: 'Strength of the ominous pulsing while the sphere hangs; 0 holds it still.',
    },
    swirl: {
      default: 1.2, min: -4, max: 4,
      about: 'How strongly pulled streaks and motes spiral around the sphere as they fall in; 0 pulls straight in.',
    },
    shards: {
      default: 22, min: 6, max: 48,
      about: 'Number of dark shards thrown outward in a ring when the sphere collapses and bursts.',
    },
    burst: {
      default: 1, min: 0.45, max: 2,
      about: 'Size of the crimson flash, shock ring and shard throw when the sphere bursts.',
    },
  },
  variants: {
    abyss: {
      about: 'A colossal deep-violet abyss: huge hanging sphere, tight spiral pull and a storm of shards.',
      colors: ['#8e3dff', '#260852', '#f0c8ff'],
      params: { size: 1.45, pullRadius: 3.4, swirl: 3.2, shards: 42, burst: 1.5 },
      pitch: 0.72, shake: 1.6,
    },
    bloodMoon: {
      about: 'A crimson curse orb: heavy pulsing, straight pull, blazing red burst and no motes.',
      colors: ['#ff2e4c', '#6e081c', '#ff5268'],
      params: { pulse: 2, swirl: 0, burst: 1.6, shards: 32, motes: 0 },
      parts: { motes: { off: true } }, shake: 1.4,
    },
    wisp: {
      about: 'A small hex orb: compact dark bead with gentle pull and a light scatter of shards.',
      params: { size: 0.5, pullRadius: 1.35, streaks: 10, motes: 8, shards: 10, burst: 0.65 },
      volume: 0.65, pitch: 1.35, shake: 0.5,
    },
    blight: {
      about: 'A sickly acid-green void: swirling spore rings sucked in before bursting into toxic shards.',
      colors: ['#7dff3a', '#1b5e18', '#e6ffad'],
      shapes: { mote: 'ring' }, particleSize: 1.5,
      params: { swirl: -2.4, motes: 36, streaks: 12, shards: 28 },
    },
    silent: {
      about: 'A calm, menacing void without a flash: steady unpulsing sphere with straight pull that quietly eats and shatters.',
      params: { pulse: 0, swirl: 0, streaks: 12, motes: 10, burst: 0.72 },
      parts: { flash: { off: true } }, volume: 0.45, shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
