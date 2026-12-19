import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  grandstandBleacherTiers,
  grandstandFloodlights,
} from '../../shapes/ambient-grandstand-crowd-waves.ts';

type Params = 'standWidth' | 'stripeCount' | 'shadowLength' | 'duskTint' | 'floodGlow' | 'waveHeight' | 'cheers' | 'duskDust';

// Two seconds: a whole number of drawings in stepped themes (30 at 15 fps, 24 at 12 fps), so the dusk-to-floodlight cycle loops seamlessly.
const PERIOD = 2;
const OPEN = 0.35;
const RELEASE = 0.6;
const STAND_UV = 0.78;

/** Clean closing scale for both soft and flat themes: contracts smoothly to zero before RELEASE ends. */
function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.03 * ease.out(e / 0.12);
    const s = 1.03 * (1 - ease.in(Math.min(1, (e - 0.12) / (flat ? 0.66 : 0.72))));
    return flat && s < 0.2 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion plays. `calm` holds the rolling crowd wave steady and drops shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.standWidth;
  const quad = W / STAND_UV;
  const scale = Math.sqrt(W / 1.45);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const stripes = Math.round(fx.p.stripeCount);
  const phase = fx.rand.next();

  const closeS = closeScale(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const openSize = (u: number): number => quad * (flat ? 0.52 + 0.48 * ease.outCubic(u) : 0.88 + 0.12 * ease.outCubic(u));
  const openAlpha = flat ? 1 : ramp(0.65, 1, ease.outCubic);

  const tierParams = {
    stripes,
    shadowLen: fx.p.shadowLength,
    dusk: fx.p.duskTint,
    waveH: calm ? fx.p.waveHeight * 0.35 : fx.p.waveHeight,
    calm: calm ? 1 : 0,
    phase,
    solid: flat ? 1 : 0,
  };
  const floodParams = {
    glow: fx.p.floodGlow,
    line: chunk,
    solid: flat ? 1 : 0,
  };

  // ---- Opening (0..OPEN): the stepped grandstand settles into view as the floodlights click on.
  fx.shape(grandstandBleacherTiers, {
    name: 'bleacherTiers',
    loop: false,
    dur: OPEN,
    size: openSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: openAlpha,
    glow: flat ? 0.1 : 0.45,
    p: tierParams,
  });

  fx.shape(grandstandFloodlights, {
    name: 'floodlights',
    loop: false,
    dur: OPEN,
    size: openSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: openAlpha,
    glow: flat ? 0.2 : 0.88,
    p: floodParams,
  });

  // ---- Standing loop (at OPEN, repeating every PERIOD = 2 s) ----

  // 1. Stepped bleacher tiers whose upper-tier shadow stripes stretch and soften at dusk, then sharpen under floodlights.
  fx.shape(grandstandBleacherTiers, {
    name: 'bleacherTiers',
    at: OPEN,
    size: quad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.1 : 0.45,
    p: tierParams,
    close: flat
      ? { size: closeS }
      : { size: closeS, alpha: keys([0, 1], [0.5, 0.45], [0.84, 0]) },
  });

  // 2. Twin overhead stadium floodlight towers casting diagonal beams across the tiers.
  fx.shape(grandstandFloodlights, {
    name: 'floodlights',
    at: OPEN,
    size: quad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0.2 : 0.88,
    p: floodParams,
    close: flat
      ? { size: closeS }
      : { size: closeS, alpha: keys([0, 1], [0.48, 0.45], [0.82, 0]) },
  });

  // 3. Rolling crowd-wave ribbon sweeping across the bleacher rows once per period.
  const waveSpan = 0.68 * quad;
  const waveAmp = (calm ? 0.08 : 0.24) * fx.p.waveHeight * scale;
  const waveWidth = (flat ? 0.095 * chunk : 0.125) * (0.65 + 0.35 * fx.p.waveHeight) * scale;
  const waveClose = flat
    ? { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 1], [0.46, 0]) }
    : { size: keys([0, 1], [0.44, 0]), alpha: keys([0, 1], [0.4, 0]) };
  fx.ribbon({
    name: 'crowdWave',
    at: OPEN,
    segments: 22,
    path: (s, u): Vec2 => {
      const x = (s * 2 - 1) * waveSpan;
      const center = calm ? 0.5 : (u + phase) % 1;
      const dist = ((s - center + 1.5) % 1) - 0.5;
      const lift = Math.exp(-dist * dist * 24) * waveAmp;
      return [x, -0.08 * quad + lift];
    },
    head: 1,
    tail: 0,
    width: waveWidth,
    taper: bump(0.5),
    color: ['secondary', 'primary', 'accent', 'core'],
    alpha: flat ? 1 : 0.88,
    glow: flat ? 0.25 : 0.95,
    close: waveClose,
  });

  // 4. Camera flashes and cheer glints popping across the bleacher crowd (max life 1 s divides PERIOD = 2 s).
  fx.sprites({
    name: 'cheerSparks',
    sprite: 'flare',
    rate: fx.p.cheers * fx.intensity,
    life: [0.42, 1],
    from: { shape: 'box', w: 1.32 * W, h: 0.72 * W, at: [0, -0.05 * W] },
    dir: Math.PI / 2,
    spread: 1.2,
    speed: [0.06 * W, 0.18 * W],
    gravity: -0.24 * W,
    drag: 1.8,
    size: [0.075 * scale, 0.135 * scale],
    sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.75, 0.8], [1, 0]) : bump(0.32),
    alphaOver: pix ? undefined : bump(0.35),
    spin: calm ? 0 : [-2.2, 2.2],
    color: ['core', 'accent', 'primary'],
    glow: flat ? 0.25 : 1,
    close: shrinkOut,
  });

  // 5. Evening stadium air motes lifting gently through the warm floodlight shafts (real negative buoyancy).
  const moteSize = pix ? keys([0, 0.45], [0.18, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.2], [0.18, 1], [0.78, 0.8], [1, 0.15]);
  const moteAlpha = pix ? undefined : fade(0.14, 0.34);
  fx.sprites({
    name: 'duskDust',
    sprite: 'mote',
    rate: fx.p.duskDust * fx.intensity,
    life: [0.55, 1],
    from: { shape: 'box', w: 1.45 * W, h: 0.65 * W, at: [0, 0.02 * W] },
    dir: Math.PI / 2,
    spread: 0.4,
    speed: [0.08 * W, 0.22 * W],
    gravity: -1.05 * W,
    drag: 0.45,
    wobble: calm ? undefined : { amp: 0.08 * scale, freq: 1.3 },
    size: [0.048 * scale, 0.086 * scale],
    sizeOver: moteSize,
    alphaOver: moteAlpha,
    color: ['core', 'primary', 'secondary'],
    glow: flat ? 0.18 : 0.85,
    close: shrinkOut,
  });

  // 6. Ambient stadium light cycling from warm dusk into bright overhead floodlights.
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [0, 0.25 * W],
    color: 'primary',
    intensity: (u) => (0.45 + 0.55 * (0.5 + 0.5 * Math.cos(u * TAU))) * (0.55 + 0.45 * fx.p.floodGlow),
    radius: W * 2.8,
    close: { alpha: keys([0, 1], [0.2, 0.85], [0.85, 0]) },
  });

  // ---- Closing (when: 'stop'): soft lift of evening stadium motes off the dimming floodlight towers.
  if (fx.p.duskDust > 0) {
    fx.sprites({
      name: 'duskDust',
      when: 'stop',
      sprite: 'mote',
      count: Math.min(12, Math.max(4, fx.p.duskDust * 0.45)) * Math.sqrt(fx.intensity),
      emit: 0.08,
      life: [0.22, 0.36],
      from: { shape: 'line', from: [-0.6 * W, 0.55 * W], to: [0.6 * W, 0.55 * W] },
      dir: Math.PI / 2,
      spread: 0.5,
      speed: [0.25 * W, 0.55 * W],
      gravity: -0.9 * W,
      drag: 0.6,
      size: [0.05 * scale, 0.085 * scale],
      sizeOver: keys([0, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: ['core', 'primary'],
      glow: flat ? 0.2 : 0.9,
    });
  }

  // ---- Sound & subtle feel
  fx.sound('rise', { volume: 0.45, pitch: 0.9 });
  fx.sound('portal', { loop: true, volume: 0.24, pitch: 0.62 });
  fx.sound('whoosh', { when: 'stop', volume: 0.4, pitch: 0.75 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'ambient.grandstand-crowd-waves',
  title: 'Grandstand Crowd Waves',
  category: 'ambient',
  kind: 'wave',
  objects: ['bleacherTiers', 'floodlights'],
  use: 'Stepped trackside bleacher tiers cycle from long soft dusk shadow stripes into crisp stadium floodlight illumination while a crowd wave and camera flashes roll across the rows.',
  find: {
    en: ['grandstand', 'bleacher tiers', 'crowd wave', 'stadium floodlights', 'shadow stripes', 'dusk stadium', 'trackside stand'],
    zh: ['看台人浪', '阶梯看台', '体育场泛光灯', '黄昏阴影条纹', '观众欢呼'],
  },
  events: ['ambient.dust', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.25,
  // At standWidth 2.1 the grandstand quad reaches 2.1 / 0.78 = 2.69 units; rising motes stay comfortably within 3.35 units.
  extentMax: 3.35,
  elemental: true,
  source: 'grandstand-crowd-waves/bleacher-tier-shadow-stripes',
  params: {
    standWidth: { default: 1.45, min: 0.85, max: 2.1, about: 'Half-width of the stepped stadium grandstand in units; 1.45 frames a full trackside section.' },
    stripeCount: { default: 5, min: 3, max: 8, about: 'Number of stepped bleacher tiers and falling shadow stripes; rounded to a whole number.' },
    shadowLength: { default: 1.0, min: 0.35, max: 1.9, about: 'How far the dark upper-tier shadow stripes stretch down across the rows below.' },
    duskTint: { default: 1.0, min: 0.25, max: 1.85, about: 'Strength of the warm dusk colour wash across the tiers as the sun drops.' },
    floodGlow: { default: 1.0, min: 0.25, max: 2.0, about: 'Brightness and reach of the overhead stadium floodlights when they sharpen the stripes.' },
    waveHeight: { default: 1.0, min: 0.3, max: 1.9, about: 'Height and prominence of the rolling crowd wave sweeping across the bleacher rows.' },
    cheers: { default: 10, min: 0, max: 26, about: 'Stadium camera flashes and cheer glints popping across the crowd per second; 0 for none.' },
    duskDust: { default: 12, min: 0, max: 30, about: 'Evening stadium motes drifting up through the floodlight beams per second; 0 for none.' },
  },
  variants: {
    sunsetDerby: {
      about: 'Golden late-sunset derby: long stretching dusk shadows, warm amber tiers and lively camera flashes.',
      colors: ['#ffb703', '#5c2c6d', '#fb5607'],
      params: { shadowLength: 1.65, duskTint: 1.65, cheers: 18 },
    },
    nightMatch: {
      about: 'Electric midnight floodlights cutting crisp razor-sharp stripes across an eight-tier stadium stand.',
      colors: ['#4cc9f0', '#1d3557', '#f72585'],
      params: { stripeCount: 8, floodGlow: 1.85, shadowLength: 0.65, duskDust: 22 },
    },
    cupFinal: {
      about: 'High-energy emerald-and-gold championship stand with fast tall crowd waves and dense cheering flashes.',
      colors: ['#ffd166', '#1b4332', '#2ec4b6'],
      speed: 1.4,
      params: { waveHeight: 1.75, cheers: 24, floodGlow: 1.6 },
    },
    quietWarmup: {
      about: 'Calm pre-match stand with three broad bleacher tiers, gentle shadows and no rolling wave ribbon.',
      speed: 0.7,
      params: { stripeCount: 3, shadowLength: 0.55, cheers: 4, duskDust: 6 },
      parts: { crowdWave: { off: true } },
      volume: 0.6,
    },
    tracksideBox: {
      about: 'Compact sideline bleacher section with tighter span, four tiers and lighter evening lighting.',
      params: { standWidth: 0.95, stripeCount: 4, floodGlow: 0.85, cheers: 6, duskDust: 8 },
      volume: 0.75,
    },
    floodlightFade: {
      about: 'Dimmed stadium floodlights letting long cool shadows swallow the empty stand, with no wave or flashes.',
      colors: ['#4a6b8a', '#05070f', '#2b3a55'],
      speed: 0.6,
      params: { floodGlow: 0.25, shadowLength: 1.85, stripeCount: 7, duskTint: 0.4, cheers: 0, duskDust: 4 },
      parts: { crowdWave: { off: true } },
    },
    trayRowWave: {
      about: 'Clean wave sweeping across stepped tray rows with floodlights, flashes and dust turned off.',
      colors: ['#38bdf8', '#334155', '#e2e8f0'],
      speed: 1.15,
      params: { stripeCount: 5, shadowLength: 0.45, duskTint: 0.3, floodGlow: 0.4, waveHeight: 1.65, cheers: 0, duskDust: 0 },
      parts: { floodlights: { off: true } },
      volume: 0.5,
    },
    cameraFlashHalos: {
      about: 'White camera flashes pop with pale blue halos across the dark rows of spectators.',
      colors: ['#22344a', '#070c1a', '#384964'],
      speed: 1.65,
      scale: 1.35,
      glow: 2.8,
      params: { stripeCount: 7, duskTint: 0.3, waveHeight: 0.3, cheers: 16, duskDust: 0 },
      parts: {
        floodlights: { off: true },
        crowdWave: { off: true },
        light: { off: true },
        cheerSparks: { colors: ['#62bcff', '#b6e4ff', '#f8fdff'], size: 2.85 },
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
