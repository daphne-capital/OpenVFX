import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';

type Params = 'size' | 'sparks' | 'shards' | 'spread' | 'ringSize' | 'ringDelay' | 'dust' | 'weight';

/** Total clip length in seconds: dark contact dust hangs until ~0.7 s and finishes cleanly by 0.74 s. */
const DURATION = 0.74;
/** Extra quad margin for rings so their outer glow never clips against the quad border. */
const ROOM = 1.25;

/** Dust starts warm-tinted by the blow and cools immediately into matte smoke. */
const coolDust = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/** Shared builder for full and reduced-motion heavy impacts. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const ringR = fx.p.ringSize * S;
  const ringDelay = fx.p.ringDelay;
  const spread = fx.p.spread;
  const weight = fx.p.weight;
  // Large dust puffs stay proportional on flat themes whose `chunk` enlarges small marks.
  const puffScale = S / Math.sqrt(chunk);

  // ---- 1. Frame 0 impact freeze: thick hot-core starburst held for ~3 frames (~0.06 s) during hit-stop, then snapping shut.
  if (soft) {
    fx.shape(glow, {
      name: 'burst',
      dur: calm ? 0.18 : 0.15,
      size: calm ? ramp(0.9 * S, 1.55 * S, ease.outCubic) : keys([0, 1.7 * S], [0.35, 1.85 * S], [1, 1.15 * S]),
      color: 'primary',
      color2: fx.recoloured('burst') ? 'accent' : 'core',
      glow: 0.9,
      alpha: calm ? keys([0, 0], [0.22, 0.55], [1, 0]) : keys([0, 0.85], [0.38, 0.75], [1, 0]),
      p: { radius: 0.9, power: 1.9 },
    });
  }

  // Thick starburst wider than the target, held solid for the 3-frame hit-stop before collapsing cleanly.
  fx.shape(burst, {
    name: 'burst',
    dur: calm ? 0.16 : 0.14,
    rot: fx.rand.angle(),
    size: calm
      ? (u) => 1.15 * S * keys([0, 0.5], [0.3, 1], [1, 0])(u)
      : (u) => 1.58 * S * keys([0, 0.96], [0.42, 1.04], [0.75, 0.62], [1, 0])(u),
    color: 'primary',
    color2: fx.recoloured('burst') ? 'accent' : 'core',
    glow: soft ? 0.92 : 0.25,
    alpha: soft ? keys([0, 1], [0.45, 0.95], [1, 0]) : 1,
    p: {
      radius: 0.9,
      spikes: 9,
      sharp: 1.45,
      inner: calm ? 0.35 : keys([0, 0.46], [0.42, 0.42], [1, 0.15]),
      jitter: 0.35,
    },
  });

  // Dense hot core disc held during the 3-frame freeze so the contact point feels solid and heavy.
  if (!calm) {
    fx.shape(disc, {
      name: 'burst',
      dur: 0.09,
      size: (u) => 0.62 * S * keys([0, 0.95], [0.55, 1], [1, 0])(u),
      color: 'primary',
      color2: fx.recoloured('burst') ? 'accent' : 'core',
      glow: soft ? 1 : 0.3,
      alpha: soft ? keys([0, 1], [0.55, 0.9], [1, 0]) : 1,
      p: { radius: 0.82, bloom: soft ? 0.6 : 0 },
    });
  }

  // Dynamic light pulsing with the impact freeze and shock release.
  fx.light({
    name: 'burst',
    dur: 0.28,
    color: 'primary',
    radius: 4.8 * S,
    intensity: calm ? keys([0, 0], [0.22, 1.1], [1, 0]) : keys([0, 2.4], [0.24, 2.1], [1, 0]),
  });

  // ---- 2. Double shock ring: a fat primary ring snapping out to `ringSize` units, then a fainter echo `ringDelay` behind it.
  // Primary fat shock ring: pure vibrant `primary` at full additive glow on soft themes (no muddy warm-cream tint).
  const ringStart = calm ? 0.06 : 0.05;
  fx.shape(ring, {
    name: 'rings',
    at: ringStart,
    dur: calm ? 0.34 : soft ? 0.28 : 0.2,
    size: ringR * ROOM,
    color: 'primary',
    color2: fx.recoloured('rings') ? 'accent' : soft ? 'primary' : 'core',
    glow: soft ? 1 : 0.2,
    alpha: soft ? keys([0, 0.96], [0.25, 0.85], [0.7, 0.35], [1, 0]) : 1,
    p: {
      radius: ramp(0.2 / ROOM, 0.94 / ROOM, calm ? ease.out : ease.outExpo),
      width: (u) => {
        if (soft) {
          const w0 = (calm ? 0.16 : 0.24) / ROOM;
          return w0 * (1 - ease.out(u));
        }
        // Flat themes (toon, pixel): keep the band wide enough to show vibrant fill inside the ink outline, then snap to 0.
        const w0 = (calm ? 0.22 : 0.28) / ROOM;
        return w0 * keys([0, 1], [0.55, 0.68], [0.86, 0.44], [1, 0])(u);
      },
      bloom: soft ? 0.85 : 0,
    },
  });

  // Second, fainter trailing shock ring following `ringDelay` (default 0.05 s) behind the first.
  fx.shape(ring, {
    name: 'rings',
    at: ringStart + ringDelay,
    dur: calm ? 0.36 : soft ? 0.3 : 0.2,
    size: ringR * 1.06 * ROOM,
    color: 'secondary',
    color2: 'primary',
    glow: soft ? 0.9 : 0.18,
    alpha: soft ? keys([0, 0.62], [0.28, 0.48], [0.75, 0.2], [1, 0]) : 1,
    p: {
      radius: ramp(0.14 / ROOM, 0.92 / ROOM, calm ? ease.out : ease.outCubic),
      width: (u) => {
        if (soft) {
          const w0 = (calm ? 0.1 : 0.14) / ROOM;
          return w0 * (1 - ease.out(u));
        }
        const w0 = (calm ? 0.16 : 0.22) / ROOM;
        return w0 * keys([0, 1], [0.55, 0.68], [0.85, 0.46], [1, 0])(u);
      },
      bloom: soft ? 0.65 : 0,
    },
  });

  // ---- 3. Contact dust puff: dark smoke swelling at the impact point and hanging until ~0.7 s.
  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'dust',
      at: ringStart,
      sprite: 'puff',
      count: fx.p.dust * n,
      emit: 0.05,
      life: [0.48, 0.64],
      from: { shape: 'disc', r: 0.26 * S },
      dir: 0,
      spread: 2.8,
      speed: calm ? [0.4 * S, 1.3 * S] : [0.7 * S, 2.3 * S],
      drag: 4.2,
      gravity: -0.75,
      size: [0.36 * puffScale, 0.58 * puffScale],
      sizeOver: keys([0, 0.38], [0.2, 1.12], [0.72, 1.26], [1, 0.12]),
      rot: [0, TAU],
      spin: [-0.8, 0.8],
      color: fx.recoloured('dust') ? ['secondary', 'secondary', 'primary'] : ['secondary', 'secondary', 'dark', 'dark'],
      alpha: soft ? 0.72 : 0.88,
      alphaOver: keys([0, 0.12], [0.16, 0.95], [0.62, 0.72], [0.92, 0.1], [1, 0]),
      glow: 0.18,
      each: coolDust,
    });
  }

  // ---- 4. Heavy directional sparks thrown in a wide cone along +x, arcing downward under real gravity.
  fx.sprites({
    name: 'sparks',
    at: ringStart,
    sprite: 'spark',
    count: fx.p.sparks * n,
    emit: calm ? 0.05 : 0.025,
    life: [0.28, 0.52],
    from: { shape: 'disc', r: 0.16 * S },
    dir: 0,
    spread,
    speed: calm ? [3.2 * S, 7.0 * S] : [5.8 * S, 14.5 * S],
    drag: calm ? 3.2 : 3.8,
    gravity: (calm ? 6.5 : 12) * weight,
    size: soft ? [0.07, 0.115] : pixel ? [0.07, 0.102] : [0.082, 0.12],
    aspect: soft ? [2.8, 4.8] : pixel ? [1.25, 1.8] : [1.8, 2.8],
    rot: 'velocity',
    sizeOver: keys([0, 0.78], [0.12, 1.15], [0.65, 0.76], [1, 0.08]),
    alphaOver: fall(0.55, ease.out),
    color: [fx.recoloured('sparks') ? 'accent' : 'core', 'primary', 'secondary'],
    glow: soft ? 0.95 : 0.25,
  });

  // ---- 5. Chunky tumbling shards knocked off along +x, dropping hard under gravity.
  if (fx.p.shards > 0) {
    fx.sprites({
      name: 'shards',
      at: ringStart,
      sprite: 'shard',
      count: fx.p.shards * n,
      emit: calm ? 0.04 : 0.02,
      life: [0.34, 0.58],
      from: { shape: 'disc', r: 0.2 * S },
      dir: 0,
      spread: spread * 0.88,
      speed: calm ? [2.4 * S, 5.4 * S] : [4.0 * S, 9.6 * S],
      drag: calm ? 2.4 : 2.8,
      gravity: (calm ? 8 : 14.5) * weight,
      size: soft ? [0.105, 0.17] : [0.095, 0.15],
      aspect: [1.1, 1.55],
      rot: [0, TAU],
      spin: calm ? [-4, 4] : [-11, 11],
      sizeOver: keys([0, 0.75], [0.15, 1.05], [0.72, 0.85], [1, 0.08]),
      alphaOver: fade(0.04, 0.35),
      color: ['core', 'primary', 'secondary', fx.recoloured('shards') ? 'accent' : 'dark'],
      glow: soft ? 0.65 : 0.15,
    });
  }

  // ---- 6. Heavy feel & punchy sound.
  fx.feel(calm ? { hitstop: 60 } : { shake: 0.55, hitstop: 90, zoom: 0.06 });
  fx.sound('heavy', { at: 0, volume: 0.9 });
  fx.sound('hit', { at: 0.03, volume: 0.42, pitch: 0.74 });
}

export default defineEffect({
  id: 'impact.heavy-hit',
  title: 'Heavy hit',
  category: 'impact',
  use: 'A big, slow weapon or fist lands with weight: play it at the contact point, pointing along the direction of the blow.',
  find: {
    en: ['heavy hit', 'heavy impact', 'smash', 'haymaker', 'heavy blow', 'critical smash', 'hitstop', 'double ring', 'knockback hit'],
    zh: ['重击', '重击特效', '猛击', '重拳', '受击顿帧', '双重冲击波'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 3.1,
  // Sparks and shards fly forward along +x while rings centre on the contact point.
  center: [0.45, 0],
  // Covers size up to 1.8 and ringSize up to 3.2 together with quad margins included.
  extentMax: 7.2,
  elemental: true,
  params: {
    size: { default: 1, min: 0.5, max: 1.8, about: 'Overall scale of the heavy hit: starburst, rings, dust puff and debris throw.' },
    sparks: { default: 14, min: 4, max: 32, about: 'Number of heavy directional sparks thrown along +x.' },
    shards: { default: 7, min: 0, max: 18, about: 'Number of chunky tumbling shards knocked off the target, 0 for none.' },
    spread: { default: 2.3, min: 0.5, max: 4.2, about: 'Width of the spark and shard cone in radians; 0.5 is a tight jet, 4.2 a wide blast.' },
    ringSize: { default: 2, min: 1, max: 3.2, about: 'Radius the primary fat shock ring snaps out to at size 1, in units.' },
    ringDelay: { default: 0.05, min: 0.02, max: 0.12, about: 'Seconds between the fat primary shock ring and the fainter echo ring behind it.' },
    dust: { default: 8, min: 0, max: 18, about: 'Number of dark dust puffs that swell at the contact point and hang until 0.7 s, 0 for none.' },
    weight: { default: 1, min: 0.3, max: 2, about: 'How heavily sparks and shards drop under gravity: 0.3 flies far, 2 arcs sharply down.' },
  },
  variants: {
    knockout: {
      about: 'A devastating KO smash: giant golden starburst, huge double rings, extra shards and heavy camera punch.',
      colors: ['#ffd23f', '#ff6b1a', '#fff6cc'],
      params: { size: 1.4, ringSize: 2.8, sparks: 26, shards: 14 },
      shake: 1.6,
      zoom: 1.8,
      hitstop: 1.4,
    },
    blunt: {
      about: 'A heavy club or fist thud: thick hanging dust and chunky shards with few sparks in warm earthy tones.',
      colors: ['#ff9c42', '#7d4628', '#ffe0a3'],
      params: { sparks: 5, shards: 12, dust: 16, weight: 1.6 },
      pitch: 0.75,
    },
    shockwave: {
      about: 'A resonant energy blow: wide, well-spaced double rings in electric cyan with light sparks and no dust.',
      colors: ['#3cf0ff', '#3a5bff', '#e0fcff'],
      params: { ringSize: 3, ringDelay: 0.09, dust: 0, shards: 0, weight: 0.5 },
      parts: { dust: { off: true }, shards: { off: true } },
    },
    shatter: {
      about: 'An armour-cracking strike: a shower of sharp violet-white shards and tight sparks with a smaller ring.',
      colors: ['#c86bff', '#5b28c4', '#f2e0ff'],
      params: { shards: 18, sparks: 22, spread: 1.3, ringSize: 1.3, dust: 4 },
    },
    jab: {
      about: 'A compact heavy jab: smaller, snappier rings and fewer particles for fast combo finishers.',
      params: { size: 0.65, sparks: 8, shards: 3, dust: 4, ringSize: 1.3 },
      speed: 1.25,
      shake: 0.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
