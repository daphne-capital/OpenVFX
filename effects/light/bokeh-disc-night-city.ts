import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { bokehAvenueField, bokehTaillightSmears } from '../../shapes/light-bokeh-disc-night-city.ts';

type Params =
  | 'discRadius'
  | 'flowSpeed'
  | 'redShare'
  | 'avenueWidth'
  | 'smearLength'
  | 'bokehCount'
  | 'rimCrisp'
  | 'glints';

// Two seconds: exact whole frames at 15 fps (toon: 30) and 12 fps (pixel: 24) so the loop never stutters.
const PERIOD = 2;
const RELEASE = 0.6;
const UP = Math.PI / 2;

/** Clean bokeh lens-defocus collapse over release: slight bloom then crisp shrink to 0 (no ghosts in flat themes). */
function closeBokeh(flat: boolean): (e: number) => number {
  return (e) => {
    const raw = e < 0.14 ? 1 + 0.06 * ease.out(e / 0.14) : 1.06 * (1 - ease.in(clamp01((e - 0.14) / 0.7)));
    if (flat && raw < 0.2) return 0;
    return Math.max(0, raw);
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const discScale = fx.p.discRadius;
  // Whole cycles per 2 s period so the traffic wave loops seamlessly without a jump.
  const cycles = calm ? 1 : Math.round(fx.p.flowSpeed);
  const redShare = fx.p.redShare;
  const W = fx.p.avenueWidth;
  const smear = fx.p.smearLength * (calm ? 0.35 : 1);
  const rimCrisp = fx.p.rimCrisp;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const quadW = W * 1.2 * (0.92 + 0.08 * k);
  const quadH = W * 0.98 * (0.92 + 0.08 * k);
  const shut = closeBokeh(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // ---- 1. Distant city horizon atmospheric haze behind the boulevard bokeh (soft themes only, inside avenueBokeh part)
  if (soft) {
    fx.shape(glow, {
      name: 'avenueBokeh',
      pos: [0, 0.08 * W],
      size: [quadW * 0.92, quadH * 0.88],
      color: 'secondary',
      color2: 'primary',
      glow: 0.78,
      alpha: (u) => 0.32 + 0.08 * Math.cos(u * TAU * cycles),
      p: { power: 1.9 },
      close: { size: shut, alpha: keys([0, 1], [0.82, 0]) },
    });
  }

  // ---- 2. Wide night avenue field of overlapping out-of-focus bokeh discs with bright optical rims
  fx.shape(bokehAvenueField, {
    name: 'avenueBokeh',
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.56 : 0.12,
    p: {
      discScale,
      cycles,
      redShare,
      smear,
      rimCrisp,
    },
    close: { size: shut },
  });

  // ---- 3. Hero passing-car twin taillight pairs gliding down the lanes, stretching into oval smears then settling back into soft discs
  fx.shape(bokehTaillightSmears, {
    name: 'taillightSmears',
    size: [quadW, quadH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.88 : 0.28,
    p: {
      discScale,
      cycles,
      smear,
      rimCrisp,
    },
    close: { size: shut },
  });

  // ---- 4. Perspective taillight smear streaks sweeping along left & right avenue lanes (seamless over PERIOD)
  const trailW = (0.065 + 0.05 * Math.min(1.8, smear)) * (calm ? 0.6 : 1) * Math.sqrt(chunk);
  const trailClose = {
    size: keys([0, 1], [0.34, 0]),
    alpha: keys([0, 1], [0.32, 1], [0.36, 0]),
  };
  for (const lane of [
    { side: -1, shift: 0 },
    { side: 1, shift: 0.5 },
  ] as const) {
    fx.ribbon({
      name: 'lightTrails',
      segments: 18,
      path: (s, u) => {
        const localU = (u * cycles + lane.shift) % 1;
        const p = ease.out(s);
        // Sweeps from far road vanishing point down and outward along the wide boulevard lane.
        const x = lane.side * W * (0.1 + 0.84 * p) + lane.side * 0.05 * W * Math.sin(localU * TAU);
        const y = W * (0.24 - 0.82 * p);
        return [x, y];
      },
      head: (u) => {
        const t = (u * cycles + lane.shift) % 1;
        return ease.outCubic(clamp01(t / 0.65));
      },
      tail: (u) => {
        const t = (u * cycles + lane.shift) % 1;
        return ease.inCubic(clamp01((t - 0.16) / 0.72));
      },
      width: (u) => {
        const t = (u * cycles + lane.shift) % 1;
        return trailW * Math.sin(clamp01(t) * Math.PI) ** 1.1;
      },
      taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.8,
      color: ['secondary', 'primary', 'core'],
      alpha: flat ? 1 : 0.84,
      glow: 0.88,
      close: trailClose,
    });
  }

  // ---- 5. Floating out-of-focus city lamp bokeh orbs drifting across the frame (life <= 1.0 divides PERIOD = 2)
  const orbSizeOver = pix ? keys([0, 0.35], [0.2, 1], [0.74, 0.65], [1, 0]) : keys([0, 0.2], [0.22, 1], [1, 0.2]);
  fx.sprites({
    name: 'bokehOrbs',
    sprite: 'mote',
    rate: fx.p.bokehCount * fx.intensity,
    life: [0.65, 1.0],
    from: { shape: 'box', w: W * 1.68, h: W * 1.24, at: [0, 0.04 * W] },
    dir: UP,
    spread: 2.6,
    speed: [0.18, 0.62],
    gravity: -0.72,
    drag: 1.5,
    wobble: calm ? undefined : { amp: 0.1, freq: 1.1 },
    size: [0.08 * discScale, 0.16 * discScale],
    sizeOver: orbSizeOver,
    alphaOver: pix ? undefined : fade(0.18, 0.38),
    color: ['primary', 'secondary', 'accent'],
    glow: 0.9,
    close: shrinkOut,
  });

  // ---- 6. Wet-asphalt and distant window twinkle glints (life <= 0.5 divides PERIOD = 2; 0 for none)
  if (fx.p.glints >= 1) {
    const glintSizeOver = pix ? keys([0, 0.45], [0.22, 1], [0.74, 0.6], [1, 0]) : keys([0, 0.22], [0.22, 1], [1, 0.2]);
    fx.sprites({
      name: 'rainGlints',
      sprite: 'spark',
      rate: fx.p.glints * fx.intensity,
      life: [0.32, 0.5],
      from: { shape: 'box', w: W * 1.62, h: W * 1.12, at: [0, -0.04 * W] },
      speed: [0.2, 0.7],
      gravity: 1.55,
      drag: 2.2,
      size: [0.052, 0.088],
      aspect: [2.0, 3.4],
      rot: 'velocity',
      sizeOver: glintSizeOver,
      alphaOver: pix ? undefined : fade(0.14, 0.35),
      color: ['core', 'accent', 'secondary'],
      glow: 1,
      close: shrinkOut,
    });
  }

  // ---- 7. Warm avenue headlight/taillight ambient illumination and quiet city rain sound
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => 0.85 + 0.22 * Math.cos(u * TAU * cycles),
    radius: W * 2.5 + 1,
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  fx.sound('rain', { loop: true, volume: 0.24, pitch: 0.92 });
  fx.sound('whoosh', { when: 'stop', volume: 0.36, pitch: 0.86 });
}

export default defineEffect({
  id: 'light.bokeh-disc-night-city',
  title: 'Bokeh Disc Night City',
  category: 'light',
  kind: 'glints',
  objects: [],
  source: 'bokeh-disc-night-city/orrenvale-taillight-bokeh-smear',
  use: 'Night-city avenue taillights blur into layered out-of-focus bokeh circles that periodically stretch into smears as cars pass; play as an atmospheric backdrop or street glow until stopped.',
  find: {
    en: [
      'bokeh',
      'night city',
      'taillight blur',
      'city lights',
      'lens blur',
      'traffic bokeh',
      'out of focus lights',
      'street glow',
    ],
    zh: ['散景光斑', '夜景光斑', '尾灯虚化', '城市夜景', '镜头虚化', '车流光斑'],
  },
  events: ['ambient.fireflies', 'ambient.dust', 'weather.fog'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.18,
  extent: 2.35,
  // At avenueWidth 2.4, discRadius 1.65, smearLength 2.0, bokehCount 28 and glints 32, avenue quad (2.83) and drifting bokeh orbs stay within 3.65 units.
  extentMax: 3.65,
  elemental: true,
  params: {
    discRadius: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'Size of each out-of-focus bokeh circle and taillight disc, as a share of the default lens blur.',
    },
    flowSpeed: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Passing traffic waves per 2 s loop; rounded to a whole number so the loop has no jump.',
    },
    redShare: {
      default: 0.58,
      min: 0.15,
      max: 0.88,
      about: 'Share of the bokeh discs painted in the main taillight colour versus secondary streetlamp and accent shades.',
    },
    avenueWidth: {
      default: 1.65,
      min: 0.95,
      max: 2.4,
      about: 'Half-width of the night avenue bokeh field in units.',
    },
    smearLength: {
      default: 1,
      min: 0.25,
      max: 2,
      about: 'How far passing taillights stretch into oval bokeh smears before settling back into soft circles.',
    },
    bokehCount: {
      default: 14,
      min: 6,
      max: 28,
      about: 'Floating city-lamp bokeh orbs drifting across the out-of-focus field per second.',
    },
    rimCrisp: {
      default: 0.65,
      min: 0.15,
      max: 1,
      about: 'Strength of the bright optical aperture ring around the edge of each out-of-focus bokeh disc.',
    },
    glints: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Wet-street and window specular twinkle glints per second; 0 for none.',
    },
  },
  variants: {
    orrenvaleRush: {
      about: 'Rainy night boulevard rush: ruby taillights and warm sodium streetlamps with long sleek smears and crisp wet-street glints.',
      colors: ['#ff2e4c', '#3d1540', '#ffb84d', '#fff0d6'],
      params: { flowSpeed: 3, smearLength: 1.75, redShare: 0.72, glints: 26, rimCrisp: 0.85 },
    },
    neonRain: {
      about: 'Electric cyberpunk wet avenue: huge creamy magenta-cyan-gold bokeh discs with sharp aperture rings and wide reach.',
      colors: ['#ff3cb4', '#2a1c7a', '#3cf0ff', '#ffffff'],
      params: { discRadius: 1.45, avenueWidth: 2.1, rimCrisp: 0.95, redShare: 0.48, bokehCount: 24 },
    },
    midnightQuiet: {
      about: 'Quiet avenue at 3 a.m.: compact deep indigo and rose bokeh circles with gentle short smears, slow pace and no lane trails.',
      colors: ['#d6568c', '#1c1847', '#8aa8ff', '#e4e8ff'],
      params: { avenueWidth: 1.15, flowSpeed: 1, smearLength: 0.35, discRadius: 0.8, glints: 0 },
      parts: { lightTrails: { off: true } },
      speed: 0.75,
    },
    headlightSnow: {
      about: 'Small white flakes drift through the glow of paired headlights on a winter night.',
      colors: ['#ffe8b0', '#a3c8ee', '#dfedff', '#fffceb'],
      speed: 0.35,
      density: 3,
      intensity: 1.6,
      params: { avenueWidth: 1.4, flowSpeed: 1, smearLength: 0.25, discRadius: 1.1, rimCrisp: 0.25, glints: 32 },
      parts: {
        avenueBokeh: { colors: ['#0e1c35', '#091429', '#162b49'] },
        lightTrails: { off: true },
        bokehOrbs: { off: true },
        rainGlints: { size: 0.72, colors: ['#ffffff', '#4978ad', '#d2ecff', '#ffffff'] },
      },
    },
    windshieldHeadlights: {
      about: 'Pairs of pale headlights blur into soft pools of light through a rain-speckled windshield.',
      colors: ['#fff1ca', '#94c2ed', '#bddfff', '#fffffb'],
      speed: 0.55,
      params: { avenueWidth: 2.08, discRadius: 1.32, flowSpeed: 1, smearLength: 0.32, rimCrisp: 0.15, glints: 24, redShare: 0.25 },
      parts: {
        avenueBokeh: { colors: ['#344f70', '#102339', '#784326'] },
        lightTrails: { off: true },
        bokehOrbs: { off: true },
        rainGlints: { size: 0.5, colors: ['#a9c9e2', '#6189aa', '#84accf', '#d4e9fa'] },
      },
    },
    amberCabRank: {
      about: 'Warm golden taxi-rank glow: broad amber and copper bokeh clusters with dense drifting city orbs and minimal taillight share.',
      colors: ['#ff9c38', '#4a1f24', '#ffe270', '#fff9e0'],
      params: { redShare: 0.2, discRadius: 1.2, bokehCount: 26, smearLength: 0.65, flowSpeed: 1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
