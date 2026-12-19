import { defineEffect, ease, fade, keys, lerp, pulse } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import {
  campLampHalo,
  campLanternPost,
  campSnowPool,
} from '../../shapes/light-amber-camp-lights-on-snow.ts';

type Params =
  | 'sources'
  | 'campSpan'
  | 'poolRadius'
  | 'postHeight'
  | 'flicker'
  | 'snowDrift'
  | 'snowRate'
  | 'glintRate';

// Two seconds: an exact whole number of steps in both toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
const OPEN = 0.32;
const RELEASE = 0.55;

/** Clean closing curve over release (0 at stop, 1 at end): shrinks to 0 by e = 0.58. */
function closeShut(e: number): number {
  if (e > 0.58) return 0;
  return 1 - ease.in(e / 0.58);
}

/** Lantern flames snuff out first by e = 0.45 before posts and snow pools contract away. */
function closeLamp(e: number): number {
  if (e > 0.45) return 0;
  return 1 - ease.in(e / 0.45);
}

/** Shared choreography for both normal and reduced-motion (calm) modes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.sources);
  const span = fx.p.campSpan;
  const poolR = fx.p.poolRadius;
  const postH = fx.p.postHeight;
  const flick = fx.p.flicker;
  const drift = fx.p.snowDrift;
  const snowPerSec = fx.p.snowRate;
  const glintPerSec = fx.p.glintRate;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Part-specific recolour helper: when a part gets its own colour, paint its core with primary.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const baseJitter = fx.rand.range(-0.045, 0.045);
  const swaySeed = fx.rand.range(-0.08, 0.08);
  const breathe = pulse(1);

  const poolQuadW = poolR * 1.12 * k;
  const poolQuadH = poolR * 0.62 * k;

  // Arrange camp lantern stakes along a gently curved winter snowbank with organic height variation.
  const stakeInfo = (i: number): { x: number; y: number; hW: number; hH: number; halo: number } => {
    const f = count <= 1 ? 0.5 : i / (count - 1);
    const x = (f - 0.5) * span;
    const arch = 0.14 * (1 - 4 * (f - 0.5) * (f - 0.5));
    const y = -0.14 + arch + baseJitter * (i % 2 === 0 ? 1 : -1);
    const hMul = count === 2
      ? (i === 0 ? 1.07 : 0.95)
      : 0.93 + 0.17 * (1 - 2 * Math.abs(f - 0.5));
    const h = postH * hMul * k;
    return {
      x,
      y,
      hW: h * 0.48,
      hH: h * 0.68,
      halo: h * (0.56 + 0.16 * flick),
    };
  };

  // Periodic breath + gentle mountain-breeze flicker wave (exact period 1 on u).
  const lampWave = (i: number) => (u: number): number => {
    if (calm) return 0.55 + 0.25 * flick;
    const phase = (i * 0.29) % 1;
    const primaryWave = 0.5 + 0.5 * Math.sin((u + phase) * Math.PI * 2);
    const ripple = 0.5 + 0.5 * Math.sin((u * 2 + phase * 1.7) * Math.PI * 2);
    const raw = 0.5 + (primaryWave - 0.5) * (0.42 + 0.58 * flick) + (ripple - 0.5) * 0.26 * flick;
    return Math.max(0.05, Math.min(1, raw));
  };

  const introScale = (u: number): number => 0.16 + 0.84 * ease.outBack(u);
  const introLit = (u: number): number => 0.2 + 0.8 * ease.outCubic(u);

  // ---- 1. Warm glowing pools of camp light cast across the drifted snow (space: 'ground')
  for (let i = 0; i < count; i++) {
    const st = stakeInfo(i);
    const wave = lampWave(i);
    const poolX = st.x + st.hW * 0.20;
    const poolY = st.y - 0.02;

    fx.shape(campSnowPool, {
      name: 'snowPools', loop: false, dur: OPEN, space: 'ground',
      pos: [poolX, poolY],
      size: [(u) => poolQuadW * introScale(u), (u) => poolQuadH * introScale(u)],
      color: 'secondary', color2: 'primary', color3: 'accent',
      glow: soft ? 0.65 : 0.08,
      p: { breath: introLit, drift, flicker: flick, glow: soft ? 0.90 : 0 },
      close: { size: closeShut },
    });
    fx.shape(campSnowPool, {
      name: 'snowPools', at: OPEN, space: 'ground',
      pos: [poolX, poolY],
      size: [poolQuadW, poolQuadH],
      color: 'secondary', color2: 'primary', color3: 'accent',
      glow: soft ? 0.72 : 0.1,
      p: { breath: wave, drift, flicker: flick, glow: soft ? 0.94 : 0 },
      close: { size: closeShut },
    });
  }

  // ---- 2. Gentle guide cord strung high between the wooden lantern post tops (object)
  const cordW = (0.038 + 0.011 * drift) * (flat ? Math.min(chunk, 1.25) : 1) * k;
  const cordClose = { size: keys([0, 1], [0.54, 0]), alpha: keys([0, 1], [0.54, 0]) };
  const spans = Math.max(1, count - 1);
  const sag = (0.10 + 0.03 * drift) * postH;
  fx.ribbon({
    name: 'lampCord', at: OPEN * 0.4, segments: spans * 10,
    path: (s, u): Vec2 => {
      const scaled = Math.min(spans - 1e-6, Math.max(0, s * spans));
      const idx = Math.floor(scaled);
      const localS = scaled - idx;
      const a = stakeInfo(idx);
      const b = stakeInfo(Math.min(count - 1, idx + 1));
      const x = lerp(a.x - a.hW * 0.12, b.x - b.hW * 0.12, localS);
      const breeze = calm ? 0 : 0.022 * flick * Math.sin((u + idx * 0.25) * Math.PI * 2);
      const y = lerp(a.y + a.hH * 1.24, b.y + b.hH * 1.24, localS) - (sag + breeze * postH) * 4 * localS * (1 - localS);
      return [x, y];
    },
    width: cordW,
    taper: (s) => 0.78 + 0.22 * Math.sin(s * Math.PI),
    color: own('lampCord') ? ['primary', 'secondary'] : ['secondary', 'accent', 'primary'],
    alpha: flat ? 1 : 0.88,
    glow: soft ? 0.48 : 0.1,
    close: cordClose,
  });

  // ---- 3. Wooden expedition lantern stakes planted into snow mounds (object)
  for (let i = 0; i < count; i++) {
    const st = stakeInfo(i);
    const wave = lampWave(i);
    const centerY = st.y + st.hH * 0.70;
    const swayCurve = (u: number): number =>
      calm ? swaySeed * 0.3 : swaySeed + 0.16 * flick * Math.sin((u + i * 0.31) * Math.PI * 2);

    fx.shape(campLanternPost, {
      name: 'campStakes', loop: false, dur: OPEN,
      pos: (u) => [st.x, st.y + st.hH * 0.70 * introScale(u)],
      size: [(u) => st.hW * introScale(u), (u) => st.hH * introScale(u)],
      color: 'secondary', color2: 'accent', color3: hot('campStakes'),
      glow: soft ? 0.26 : 0.05,
      p: { lit: introLit, drift, sway: swaySeed * 0.3, glow: soft ? 0.65 : 0 },
      close: { size: closeShut },
    });
    fx.shape(campLanternPost, {
      name: 'campStakes', at: OPEN,
      pos: [st.x, centerY],
      size: [st.hW, st.hH],
      color: 'secondary', color2: 'accent', color3: hot('campStakes'),
      glow: soft ? 0.28 : 0.06,
      p: { lit: (u) => 0.58 + 0.42 * wave(u), drift, sway: swayCurve, glow: soft ? 0.7 : 0 },
      close: { size: closeShut },
    });
  }

  // ---- 4. Breathing warm lantern halos, downward snow light cones, cold-air cross glints & scene lights
  for (let i = 0; i < count; i++) {
    const st = stakeInfo(i);
    const wave = lampWave(i);
    const lampX = st.x + st.hW * 0.20;
    // campLampHalo places its flame heart at UV y = +0.20, so offset quad center down by 0.20 * halo.
    const lampHeartY = st.y + st.hH * 0.93;
    const haloCenterY = lampHeartY - st.halo * 0.20;

    fx.shape(campLampHalo, {
      name: 'lampGlows', loop: false, dur: OPEN,
      pos: [lampX, haloCenterY],
      size: (u) => st.halo * introScale(u),
      color: 'primary', color2: 'accent', color3: hot('lampGlows'),
      glow: soft ? 1 : 0.24,
      p: { breath: introLit, flicker: flick, glow: soft ? 0.96 : 0 },
      close: { size: closeLamp },
    });
    fx.shape(campLampHalo, {
      name: 'lampGlows', at: OPEN,
      pos: [lampX, haloCenterY],
      size: st.halo,
      rot: (u) => (calm ? 0 : 0.06 * Math.sin((u + i * 0.25) * Math.PI * 2)),
      color: 'primary', color2: 'accent', color3: hot('lampGlows'),
      glow: soft ? 1 : 0.26,
      p: { breath: wave, flicker: flick, glow: soft ? 1 : 0 },
      close: { size: closeLamp },
    });

    fx.light({
      name: 'lampGlows', at: OPEN, pos: [lampX, lampHeartY],
      color: i % 2 === 0 ? 'primary' : 'accent',
      radius: poolR * 2.3 + 0.9,
      intensity: (u) => (0.68 + 0.44 * wave(u)) * (0.82 + 0.24 * breathe(u)),
      close: { alpha: keys([0, 1], [0.62, 0]) },
    });
  }

  // ---- 5. Falling winter snowflakes drifting through the warm camp lamplight (max life 1 s divides PERIOD 2 s)
  const particleClose = { size: keys([0, 1], [0.34, 0]) };
  if (snowPerSec > 0) {
    fx.sprites({
      name: 'snowfall', sprite: 'mote',
      rate: snowPerSec * n, life: [0.55, 1],
      from: {
        shape: 'box',
        w: span + poolR * 0.65,
        h: postH * 0.42,
        at: [0, postH * 1.28],
      },
      dir: -Math.PI / 2, spread: 0.40,
      speed: [0.20, 0.50],
      gravity: 1.8,
      drag: 0.55,
      wobble: calm ? undefined : { amp: 0.14, freq: 1.5 },
      size: [0.055 * k, 0.098 * k],
      sizeOver: pix ? keys([0, 0.42], [0.18, 1], [0.76, 0.84], [1, 0]) : keys([0, 0.24], [0.2, 1], [0.76, 0.82], [1, 0]),
      alphaOver: flat ? undefined : fade(0.14, 0.32),
      color: own('snowfall') ? ['primary', 'accent', 'secondary'] : ['accent', 'primary', 'secondary'],
      glow: soft ? 0.78 : 0.14,
      close: particleClose,
    });
  }

  // ---- 6. Shimmering frost & warm-air lantern glints sparkling across the lit snow (max life 0.5 s divides PERIOD 2 s)
  if (glintPerSec > 0) {
    fx.sprites({
      name: 'snowGlints', sprite: 'flare',
      rate: glintPerSec * n, life: [0.25, 0.5],
      from: {
        shape: 'box',
        w: span + poolR * 0.5,
        h: postH * 0.42,
        at: [0, 0.24],
      },
      dir: Math.PI / 2, spread: 0.92,
      speed: [0.16, 0.48],
      gravity: -0.95,
      drag: 1.1,
      size: [0.06 * k, 0.108 * k],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.2], [0.22, 1], [0.74, 0.78], [1, 0]),
      alphaOver: flat ? undefined : fade(0.12, 0.34),
      rot: [-0.4, 0.4],
      spin: calm ? 0 : [-1.2, 1.2],
      color: [hot('snowGlints'), 'accent', 'primary'],
      glow: soft ? 1 : 0.25,
      close: particleClose,
    });

    // Brief warm snuff-out sparkle when the camp lanterns are doused (finishes cleanly inside RELEASE).
    fx.sprites({
      name: 'snowGlints', when: 'stop', sprite: 'mote',
      count: Math.max(4, Math.round(glintPerSec * 0.45)) * n, emit: 0.08,
      life: [0.16, 0.28],
      from: { shape: 'line', from: [-span * 0.48, postH * 0.85], to: [span * 0.48, postH * 0.85] },
      dir: Math.PI / 2, spread: 0.85,
      speed: [0.5, 1.2],
      gravity: -1.2,
      drag: 1.5,
      size: [0.056 * k, 0.096 * k],
      sizeOver: keys([0, 0.5], [0.22, 1], [0.72, 0.8], [1, 0]),
      alphaOver: flat ? undefined : fade(0.1, 0.3),
      color: [hot('snowGlints'), 'primary', 'accent'],
      glow: soft ? 0.95 : 0.2,
    });
  }

  // ---- Gentle winter camp audio cues
  fx.sound('sparkle', { at: 0.04, pitch: 0.94, volume: 0.36 });
  fx.sound('charge', { loop: true, pitch: 0.68, volume: 0.22 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.82, volume: 0.42 });
}

export default defineEffect({
  id: 'light.amber-camp-lights-on-snow',
  title: 'Amber Camp Lights on Snow',
  category: 'light',
  kind: 'lamprow',
  objects: ['lampCord', 'campStakes'],
  use: 'A cluster of camp lantern stakes lights up along a drifted snowbank, casting breathing warm light pools across the snow while flakes drift through the glow. Stop it when the camp goes dark.',
  find: {
    en: ['amber camp lights on snow', 'camp lights', 'snow camp', 'winter camp lanterns', 'lanterns on snow', 'warm snow pools', 'expedition camp', 'snowy bivouac', 'campground glow'],
    zh: ['雪地营灯', '雪地琥珀营灯', '冬季营地灯光', '雪地灯笼', '雪原营火光晕', '雪地暖光'],
  },
  events: ['fire.burn', 'ambient.fireflies', 'weather.snow'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  center: [0, 0.48],
  extent: 2.15,
  extentMax: 3.2,
  elemental: true,
  params: {
    sources: {
      default: 3, min: 2, max: 4,
      about: 'Number of camp lantern stakes and light pools arranged along the snowbank; rounded to a whole number.',
    },
    campSpan: {
      default: 2.25, min: 1.3, max: 3.1,
      about: 'Horizontal span across the arc of camp lantern stakes along the snowbank, in world units.',
    },
    poolRadius: {
      default: 0.96, min: 0.55, max: 1.35,
      about: 'Radius of the warm glowing light pools cast across the snow beneath each camp lamp.',
    },
    postHeight: {
      default: 1.22, min: 0.78, max: 1.62,
      about: 'Height of the wooden camp lantern stakes standing above the snow, in world units.',
    },
    flicker: {
      default: 0.45, min: 0.05, max: 1,
      about: 'Liveliness of the lantern flame flicker and the size of its breathing cold-air corona.',
    },
    snowDrift: {
      default: 1, min: 0.25, max: 1.8,
      about: 'Boldness of the sculpted snow-drift ridges, snowbank mounds and snow caps around the camp.',
    },
    snowRate: {
      default: 18, min: 0, max: 44,
      about: 'Falling snowflakes drifting through the warm camp lamplight per second; 0 for none.',
    },
    glintRate: {
      default: 12, min: 0, max: 30,
      about: 'Shimmering frost and warm-air lantern glints sparkling over the snow per second; 0 for none.',
    },
  },
  variants: {
    amberExpedition: {
      about: 'Classic warm amber camp lanterns casting honey-gold pools over deep twilight snowbanks.',
      colors: ['#ffae2b', '#4d2b3a', '#ffe88a'],
      params: { sources: 3, poolRadius: 1.05, flicker: 0.42, snowDrift: 1.15, snowRate: 22 },
    },
    blizzardOutpost: {
      about: 'Four high-alert ember-orange storm lanterns flickering briskly through heavy driving snow.',
      colors: ['#ff5a26', '#2b2447', '#ffd470'],
      params: { sources: 4, campSpan: 2.9, flicker: 0.92, snowRate: 40, glintRate: 22 },
    },
    frostfireBivouac: {
      about: 'Quiet twin glacial-cyan camp lights glowing over deep sculpted snowdrifts with no festoon cord.',
      colors: ['#4be3ff', '#1c3b6e', '#d6fbff'],
      params: { sources: 2, poolRadius: 1.25, flicker: 0.14, snowDrift: 1.55, snowRate: 8 },
      parts: { lampCord: { off: true } },
    },
    compactCamp: {
      about: 'Compact scout camp glowing briskly at smaller scale for tight map spots.',
      scale: 0.68,
      speed: 1.25,
      colors: ['#ffc845', '#6b2c1a', '#fff0a8'],
      params: { sources: 3, campSpan: 1.6, postHeight: 0.82, snowRate: 12 },
    },
    auroraSnowGlow: {
      about: 'Slow emerald-cyan aurora glow washing across drifted snowbanks with gentle snowfall and frost glints.',
      speed: 0.65,
      glow: 1.15,
      colors: ['#1de87b', '#0d4a5c', '#b8ffe6'],
      params: { sources: 3, campSpan: 1.65, poolRadius: 1.35, postHeight: 1.25, flicker: 0.36, snowDrift: 1.55, snowRate: 26, glintRate: 20 },
      parts: {
        campStakes: { off: true },
        lampCord: { off: true },
        lampGlows: { off: true },
        snowPools: { colors: ['#18d974', '#0e4c5e', '#98ffdc'], stretch: [1.15, 1.25] },
        snowfall: { colors: ['#d8fff2', '#26de84', '#0e4c5e'], size: 1.15 },
        snowGlints: { colors: ['#c8ffee', '#1de88a', '#26b8d9'], size: 1.35 },
      },
    },
    fogLanterns: {
      about: 'Twin amber lanterns flicker through veils of blue-grey mist.',
      colors: ['#ffac49', '#344456', '#ffdf93'],
      speed: 1.55,
      glow: 1.1,
      params: { sources: 2, campSpan: 1.45, postHeight: 0.94, poolRadius: 0.65, flicker: 1, snowDrift: 0.25, snowRate: 32, glintRate: 0 },
      parts: {
        lampCord: { off: true },
        snowPools: { off: true },
        lampGlows: { size: 1.18 },
        snowfall: { colors: ['#141e28', '#101923', '#202b37'], size: 18, stretch: [1.35, 0.8] },
      },
    },
    underSnowDots: {
      about: 'Four warm dots glow through the snow as pale flakes drift down.',
      colors: ['#ff841c', '#b5dcff', '#ffdc78'],
      speed: 0.9,
      glow: 0.9,
      params: { sources: 4, campSpan: 2.95, poolRadius: 0.55, postHeight: 0.78, flicker: 0.55, snowDrift: 1.25, snowRate: 42, glintRate: 0 },
      parts: {
        campStakes: { off: true },
        lampCord: { off: true },
        lampGlows: { off: true },
        snowPools: { stretch: [0.53, 0.95] },
        snowfall: { colors: ['#f3fcff', '#90b8e5', '#cceaff'], size: 1.25 },
      },
    },
    icingLights: {
      about: 'Four warm lights flicker over a scalloped ribbon of vanilla icing.',
      colors: ['#ff8b21', '#da734a', '#ffda65'],
      speed: 1.65,
      glow: 0.55,
      params: { sources: 4, campSpan: 2.4, poolRadius: 0.94, postHeight: 0.78, flicker: 1, snowDrift: 0.8, snowRate: 0, glintRate: 5 },
      parts: {
        campStakes: { off: true },
        lampCord: { off: true },
        snowPools: { colors: ['#ffdbad', '#d48b7c', '#fff9ef'], stretch: [0.98, 1.58] },
        lampGlows: { size: 1.12 },
      },
    },
    twilightDrifts: {
      about: 'The last rose light of dusk glows across blue snowdrifts as a few flakes fall.',
      colors: ['#6785d2', '#283968', '#ffc4ce'],
      speed: 0.62,
      glow: 0.56,
      params: { sources: 3, campSpan: 1.78, poolRadius: 1.35, postHeight: 0.95, flicker: 0.12, snowDrift: 1.8, snowRate: 14, glintRate: 4 },
      parts: {
        campStakes: { off: true },
        lampCord: { off: true },
        lampGlows: { off: true },
        snowPools: { stretch: [1.09, 1.24], offset: [-0.09, 0] },
        snowfall: { colors: ['#e4f1ff', '#98ade2', '#c7caff'], size: 1.35 },
      },
    },
    glowingSnowSteam: {
      about: 'Pale blue steam glows in soft wisps above a bank of snow.',
      colors: ['#88b2d4', '#42648f', '#dcf9ff'],
      speed: 0.6,
      glow: 0.95,
      density: 1.4,
      gravity: -1.65,
      params: { sources: 3, campSpan: 1.4, poolRadius: 0.89, postHeight: 0.78, flicker: 0.22, snowDrift: 1.6, snowRate: 35, glintRate: 0 },
      parts: {
        campStakes: { off: true },
        lampCord: { off: true },
        lampGlows: { off: true },
        snowfall: { colors: ['#1c3c45', '#132939', '#293950'], size: 16, stretch: [0.77, 1.67], offset: [0, -0.76] },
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
