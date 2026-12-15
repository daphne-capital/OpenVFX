import { clamp01, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role, Vec2 } from '../../core/index.ts';

type Params = 'radius' | 'leaves' | 'speed' | 'tilt' | 'wave' | 'leafSize' | 'windWidth' | 'strays';

/** Two-second whirl: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped loops match cleanly. */
const PERIOD = 2;
/** Release over 0.6 s as the spinning ring flings outward and scatters cleanly away. */
const RELEASE = 0.6;
/** Gentle diagonal cant of the tilted ring around the caster, in radians. */
const BANK = -0.18;
const BANK_COS = Math.cos(BANK);
const BANK_SIN = Math.sin(BANK);

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Project a point on the tilted, smoothly undulating ring (angle theta, radius r) into 2D view coordinates. */
function ringPoint(theta: number, r: number, tilt: number, wave: number, wavePhase: number, yOff: number): Vec2 {
  const bx = Math.cos(theta) * r;
  // Gentle 1-cycle heave plus subtle 2-cycle ripple so the tilted ellipse rises and falls smoothly without pinching.
  const heave = wave * (0.65 * Math.sin(theta + wavePhase) + 0.35 * Math.sin(theta * 2 + wavePhase * 1.3));
  const by = Math.sin(theta) * r * tilt + heave + yOff;
  return [bx * BANK_COS - by * BANK_SIN, bx * BANK_SIN + by * BANK_COS];
}

/** Shared builder for normal and reduced-motion (`calm`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const leafCount = Math.round(fx.p.leaves);
  const turns = Math.round(fx.p.speed);
  const tilt = fx.p.tilt;
  const wave = fx.p.wave;
  const lSize = fx.p.leafSize;
  const windW = fx.p.windWidth;
  const strayRate = fx.p.strays;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Soft themes blur edges without the flat-theme chunk boost, and 'petal' is a slender lens; boost soft leaf weight
  // so leaves and petals read as plump, unmistakable foliage rather than thin needles in neon.
  const sizeWeight = lSize * (soft ? 1.85 : 1.08);

  // Angular velocity in radians per second: whole turns per 2 s period so loops join with zero seam.
  const spinTurns = calm ? Math.sign(turns) * Math.min(1, Math.abs(turns)) : turns;
  const omega = (TAU * spinTurns) / PERIOD;
  const dirSign = spinTurns < 0 ? -1 : 1;

  // Keep highlights crisp on both dark and light backgrounds (where neon turns 'core' deep blue).
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'primary';
  const leafHot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.good) ? 'core' : 'good';

  // Project orbiting particles from the flat circle onto the wide tilted undulating ring, plus 3D tumbling flutter.
  const projectOrbit = (bandSpread: number, tumbleSpeed: number) => (p: Particle): void => {
    const ang = Math.atan2(p.y, p.x);
    const rad = Math.hypot(p.x, p.y) * (1 - bandSpread * 0.5 + bandSpread * p.r[0]);
    const pt = ringPoint(ang, rad, tilt, wave * 1.12, p.r[1] * TAU, (p.r[2] - 0.5) * 0.36);
    p.x = pt[0];
    p.y = pt[1];
    if (!calm) {
      const flip = 0.58 + 0.42 * Math.abs(Math.cos(p.age * (tumbleSpeed + 3.5 * p.r[3]) + p.r[2] * TAU));
      p.aspect *= flip;
    }
  };

  // For the stop fly-apart burst: start right on the tilted banked ellipse at u = 0, relaxing outward as leaves scatter
  // while leaving gravity's vertical pull intact (multiplier stays strictly >= tilt > 0.24).
  const projectScatter = (p: Particle): void => {
    const yScale = tilt + (1 - tilt) * 0.45 * ease.out(p.u);
    const bx = p.x;
    const by = p.y * yScale;
    p.x = bx * BANK_COS - by * BANK_SIN;
    p.y = bx * BANK_SIN + by * BANK_COS;
    if (!calm) {
      const flip = 0.58 + 0.42 * Math.abs(Math.cos(p.age * (6 + 4 * p.r[3]) + p.r[2] * TAU));
      p.aspect *= flip;
    }
  };

  // Standing ring particles hand off smoothly to the outward stop burst over the first 0.16 of release.
  const handoffClose = { size: keys([0, 1], [0.16, 0]) };
  const strayClose = { size: keys([0, 1], [0.55, 0]) };
  const stopShrink = keys([0, 0.72], [0.16, 1], [0.76, 0.88], [1, 0]);

  // ---- 1. Streaks of wind winding between the leaves (3 smooth helical ribbons)

  if (windW > 0.005) {
    const basePhi = fx.rand.next() * TAU;
    const ribbonClose = {
      size: keys([0, 1], [0.18, 1.15], [0.48, 0]),
      alpha: keys([0, 1], [0.48, 1], [0.52, 0]),
    };
    const bands = [
      { rMul: 0.86, yOff: -0.22, phi: 0, arc: 2.5, wMul: 0.88, col: ['secondary', 'primary', hot] as readonly Role[] },
      { rMul: 1.0, yOff: 0.0, phi: 2.1, arc: 2.9, wMul: 1.1, col: ['primary', hot, 'good'] as readonly Role[] },
      { rMul: 1.14, yOff: 0.22, phi: 4.2, arc: 2.4, wMul: 0.84, col: ['good', 'primary', hot] as readonly Role[] },
    ];
    for (let i = 0; i < bands.length; i += 1) {
      const b = bands[i];
      if (b) {
        const w = (soft ? 0.125 : 0.105) * windW * b.wMul;
        fx.ribbon({
          name: 'wind',
          dur: PERIOD,
          segments: 34,
          path: (s, u) => {
            const headAngle = basePhi + b.phi + (u * spinTurns) * TAU;
            const theta = headAngle + (s - 0.5) * b.arc * dirSign;
            return ringPoint(theta, R * b.rMul, tilt, wave * 0.78, basePhi + b.phi * 0.6, b.yOff);
          },
          width: w,
          taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.75,
          color: b.col,
          alpha: flat ? 1 : 0.56,
          glow: soft ? 0.85 : 0.12,
          close: ribbonClose,
        });
      }
    }
  }

  // ---- 2. Swirling leaves spinning around the tilted ring, rising & falling, tumbling individually

  const leafRate = leafCount * 0.65 * n;
  const petalRate = leafCount * 0.35 * n;
  // Stream life = 1 s divides PERIOD = 2 s cleanly for an exact seamless loop.
  fx.sprites({
    name: 'leaves',
    sprite: 'petal',
    rate: leafRate,
    life: [0.85, 1.0],
    from: { shape: 'ring', r: R },
    speed: 0,
    orbit: omega,
    size: [0.115 * sizeWeight, 0.18 * sizeWeight],
    aspect: [1.35, 1.9],
    rot: [0, TAU],
    spin: calm ? [-1.5, 1.5] : [-8.5, 8.5],
    sizeOver: keys([0, 0.3], [0.14, 1], [0.86, 1], [1, 0]),
    alpha: soft ? 0.96 : 1,
    alphaOver: fade(0.08, 0.12),
    color: ['good', 'good', leafHot],
    glow: soft ? 0.72 : 0.12,
    each: projectOrbit(0.32, 4.5),
    close: handoffClose,
  });

  // ---- 3. Bright petals interleaving with the leaves around the ring

  fx.sprites({
    name: 'petals',
    sprite: 'petal',
    rate: petalRate,
    life: [0.8, 1.0],
    from: { shape: 'ring', r: R * 1.03 },
    speed: 0,
    orbit: omega,
    size: [0.095 * sizeWeight, 0.148 * sizeWeight],
    aspect: [1.35, 1.9],
    rot: [0, TAU],
    spin: calm ? [-1.8, 1.8] : [-10.5, 10.5],
    sizeOver: keys([0, 0.3], [0.14, 1], [0.86, 1], [1, 0]),
    alpha: soft ? 0.96 : 1,
    alphaOver: fade(0.08, 0.12),
    color: ['accent', 'primary', hot],
    glow: soft ? 0.88 : 0.14,
    each: projectOrbit(0.36, 5.5),
    close: handoffClose,
  });

  // ---- 4. Breeze motes catching the airflow along the tilted swirl

  fx.sprites({
    name: 'breeze',
    sprite: 'mote',
    rate: (8 + leafCount * 0.4) * n,
    life: [0.65, 1.0],
    from: { shape: 'ring', r: R * 0.96 },
    speed: 0,
    orbit: omega * 1.25,
    size: [0.055 * (soft ? 1.35 : 1), 0.088 * (soft ? 1.35 : 1)],
    sizeOver: keys([0, 0.25], [0.18, 1], [0.82, 0.88], [1, 0]),
    alphaOver: fade(0.1, 0.25),
    color: [hot, 'primary', 'good'],
    glow: soft ? 0.95 : 0.18,
    each: projectOrbit(0.42, 3),
    close: { size: keys([0, 1], [0.35, 0]) },
  });

  // ---- 5. Stray leaves breaking off the outer edge of the ring and blowing away under real gravity & wind

  if (strayRate > 0) {
    fx.sprites({
      name: 'strays',
      sprite: 'petal',
      rate: strayRate * n,
      life: [0.65, 1.0],
      from: { shape: 'ring', r: R * 0.98 },
      speed: [1.0, 1.95],
      drag: 1.7,
      gravity: 1.35,
      size: [0.1 * sizeWeight, 0.155 * sizeWeight],
      aspect: [1.5, 2.15],
      rot: [0, TAU],
      spin: calm ? [-2, 2] : [-9.5, 9.5],
      sizeOver: keys([0, 0.3], [0.16, 1], [0.78, 0.9], [1, 0]),
      alphaOver: fade(0.08, 0.25),
      wobble: calm ? undefined : { amp: 0.14, freq: 2.6 },
      color: ['good', 'primary', 'accent'],
      glow: soft ? 0.78 : 0.12,
      close: strayClose,
    });
  }

  // ---- 6. Opening swirl-in (loop: false): immediate crisp leaves & petals so frame 0 reads clearly

  fx.sprites({
    name: 'leaves',
    loop: false,
    sprite: 'petal',
    count: Math.max(8, Math.round(leafCount * 0.5)) * n,
    emit: 0.04,
    life: [0.3, 0.44],
    from: { shape: 'ring', r: R },
    speed: 0,
    orbit: omega,
    size: [0.115 * sizeWeight, 0.175 * sizeWeight],
    aspect: [1.5, 2.15],
    rot: [0, TAU],
    spin: calm ? [-1.5, 1.5] : [-8, 8],
    sizeOver: keys([0, 0.65], [0.18, 1], [0.8, 0.9], [1, 0]),
    alphaOver: fade(0.03, 0.18),
    color: ['good', leafHot],
    glow: soft ? 0.75 : 0.12,
    each: projectOrbit(0.32, 4.5),
  });

  fx.sprites({
    name: 'petals',
    loop: false,
    sprite: 'petal',
    count: Math.max(5, Math.round(leafCount * 0.28)) * n,
    emit: 0.04,
    life: [0.28, 0.42],
    from: { shape: 'ring', r: R * 1.03 },
    speed: 0,
    orbit: omega,
    size: [0.095 * sizeWeight, 0.145 * sizeWeight],
    aspect: [1.35, 1.9],
    rot: [0, TAU],
    spin: calm ? [-1.8, 1.8] : [-10, 10],
    sizeOver: keys([0, 0.65], [0.18, 1], [0.8, 0.9], [1, 0]),
    alphaOver: fade(0.03, 0.18),
    color: ['accent', 'primary', hot],
    glow: soft ? 0.88 : 0.14,
    each: projectOrbit(0.36, 5.5),
  });

  // ---- 7. Ending (when: 'stop'): the tilted ring flies apart outward, scattering leaves & petals under real gravity

  fx.sprites({
    name: 'leaves',
    when: 'stop',
    sprite: 'petal',
    count: Math.max(10, Math.round(leafCount * 0.72)) * n,
    emit: 0.05,
    life: [0.32, 0.46],
    from: { shape: 'ring', r: R },
    speed: calm ? [1.2, 2.0] : [2.0, 3.3],
    drag: 2.6,
    gravity: 1.5,
    size: [0.115 * sizeWeight, 0.18 * sizeWeight],
    aspect: [1.35, 1.9],
    rot: [0, TAU],
    spin: calm ? [-2, 2] : [-12, 12],
    sizeOver: stopShrink,
    alphaOver: fade(0.03, 0),
    wobble: calm ? undefined : { amp: 0.1, freq: 3.4 },
    color: ['good', 'good', leafHot],
    glow: soft ? 0.76 : 0.12,
    each: projectScatter,
  });

  fx.sprites({
    name: 'petals',
    when: 'stop',
    sprite: 'petal',
    count: Math.max(6, Math.round(leafCount * 0.42)) * n,
    emit: 0.05,
    life: [0.3, 0.44],
    from: { shape: 'ring', r: R * 1.02 },
    speed: calm ? [1.3, 2.1] : [2.2, 3.6],
    drag: 2.5,
    gravity: 1.35,
    size: [0.095 * sizeWeight, 0.148 * sizeWeight],
    aspect: [1.35, 1.9],
    rot: [0, TAU],
    spin: calm ? [-2, 2] : [-13, 13],
    sizeOver: stopShrink,
    alphaOver: fade(0.03, 0),
    wobble: calm ? undefined : { amp: 0.1, freq: 3.8 },
    color: ['accent', 'primary', hot],
    glow: soft ? 0.9 : 0.14,
    each: projectScatter,
  });

  // ---- 8. Soft breeze light around the origin

  fx.light({
    name: 'light',
    pos: [0, 0],
    color: 'good',
    intensity: (u) => 0.48 + 0.14 * (calm ? 0 : Math.sin(u * TAU * 2)),
    radius: R * 1.9 + 0.8,
    close: { alpha: fall(0, ease.out) },
  });

  // ---- Sound & camera feel

  fx.sound('whoosh', { volume: 0.55, pitch: 1.05 });
  fx.sound('rain', { loop: true, volume: 0.28, pitch: 1.38 });
  fx.sound('whoosh', { when: 'stop', volume: 0.62, pitch: 1.24 });
  fx.sound('sparkle', { when: 'stop', at: 0.08, volume: 0.34, pitch: 1.15 });
  if (!calm) {
    fx.feel({ shake: 0.025 });
    fx.feel({ when: 'stop', shake: 0.04 });
  }
}

export default defineEffect({
  id: 'nature.leaf-swirl',
  title: 'Leaf storm',
  category: 'nature',
  use: 'A caster or target is ringed by a whirling storm of leaves, petals and wind streaks that flies apart outward when stopped. Play it centred on the character and stop it when the storm ends.',
  find: {
    en: ['leaf storm', 'leaf swirl', 'whirling leaves', 'petals', 'sakura', 'nature magic', 'wind leaves', 'druid', 'blossom swirl', 'leaf ring'],
    zh: ['落叶风暴', '飞叶漩涡', '花瓣旋风', '自然魔法', '落叶环绕', '樱花旋风'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.14,
  extent: 2.65,
  extentMax: 4.5,
  params: {
    radius: { default: 1.5, min: 0.75, max: 2.6, about: 'Radius of the tilted leaf ring around the origin, in units; 1.5 circles a character cleanly.' },
    leaves: { default: 24, min: 6, max: 56, about: 'Number of leaves and petals circling in the ring.' },
    speed: {
      default: 1, min: -2, max: 2,
      about: 'Full turns the ring spins every 2 s; negative spins the other way, 0 holds a calm hover. Rounded to a whole number so the loop has no seam.',
    },
    tilt: { default: 0.48, min: 0.24, max: 0.85, about: 'Perspective tilt of the ring: 0.24 is steep and edge-on, 0.85 nearly round.' },
    wave: { default: 0.32, min: 0, max: 0.75, about: 'How high and low the leaves and wind streaks rise and fall as they circle, in units.' },
    leafSize: { default: 1, min: 0.55, max: 1.8, about: 'Size of the swirling leaves, petals and stray leaves.' },
    windWidth: { default: 1, min: 0, max: 2.2, about: 'Thickness of the wind streaks weaving between the leaves; 0 leaves bare leaves.' },
    strays: { default: 8, min: 0, max: 24, about: 'Loose leaves per second breaking off the ring and blowing away.' },
  },
  variants: {
    sakura: {
      about: 'A cherry blossom flurry: soft pink and white petals spinning in a wider, gently undulating ring with delicate wind ribbons.',
      colors: ['#ff8ec4', '#d9488b', '#fff0f7'],
      params: { radius: 1.8, leaves: 36, wave: 0.45, windWidth: 0.6, strays: 16 },
    },
    autumn: {
      about: 'A blustery autumn gale: warm russet, amber and gold leaves whirling fast in a steeper ring with bold wind streaks and breeze.',
      colors: ['#ff7b1c', '#9e2a0b', '#ffd147'],
      params: { leaves: 30, speed: 2, tilt: 0.36, leafSize: 1.25, windWidth: 1.6, strays: 14 },
      wind: 2.5,
    },
    cyclone: {
      about: 'A tight razor-leaf vortex: fast reverse-spinning emerald blades with thick wind bands and stronger outward scatter.',
      colors: ['#45e87c', '#0f6b3a', '#d8ff9c'],
      params: { radius: 1.15, leaves: 44, speed: -2, tilt: 0.34, windWidth: 1.9, wave: 0.5 },
      speed: 1.25,
      shake: 1.6,
    },
    breeze: {
      about: 'A gentle woodland drift: wide, calm ring with sparse slow leaves, soft floating strays and no wind streaks.',
      params: { radius: 1.9, leaves: 12, tilt: 0.62, wave: 0.2, windWidth: 0, strays: 6 },
      parts: { wind: { off: true } },
      speed: 0.65,
      volume: 0.6,
      shake: 0,
    },
    wither: {
      about: 'A cursed dark bramble swirl: deep violet-crimson dead leaves in a steep, choppy ring with no bright petals.',
      colors: ['#8c3bff', '#330d59', '#ff4d88'],
      params: { leaves: 28, tilt: 0.32, leafSize: 1.35, wave: 0.55, windWidth: 1.3, strays: 10 },
      parts: { petals: { off: true } },
      pitch: 0.82,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
