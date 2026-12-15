import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { screenTint } from '../../shapes/basic.ts';
import { spotlightCone, spotlightPool } from '../../shapes/spotlight.ts';

type Params = 'coneWidth' | 'poolDepth' | 'darkness' | 'coneHeight' | 'rim' | 'beamOpacity' | 'swing' | 'dust' | 'drift';

// Two seconds: a whole number of drawings at 15 fps (toon) and 12 fps (pixel), so stepped loops never stutter.
const PERIOD = 2;
// Seconds for the spotlight to swing in from one side and settle onto the origin.
const OPEN = 0.3;
// Seconds for the stage darkening to lift and the cone to narrow away on stop().
const RELEASE = 0.45;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder; `calm` is reduced motion: drops straight in without swinging, calmer dust, no camera zoom. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const W = fx.p.coneWidth * (1 + 0.12 * (k - 1));
  const H = fx.p.coneHeight;
  const darkness = fx.p.darkness;
  const rim = fx.p.rim;
  const fill = fx.p.beamOpacity;
  const swingDist = calm ? 0 : fx.p.swing;
  const side = fx.rand.sign();
  const topW = W * 0.24;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Over a light background some themes darken `core`; keep the bright rim highlight warm gold there.
  const hot: Role = fx.recoloured() ? 'accent' : lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  // A colour for the stage itself takes precedence over the beam's deeper companion colour.
  const stage: Role = fx.recoloured('stage', true) ? 'primary' : fx.recoloured() ? 'secondary' : 'dark';

  // ---- 1. Soft darkening of the rest of the stage (screen tint held strictly below 40%).
  if (darkness > 0.001) {
    fx.post(screenTint, {
      name: 'stage', anchored: true, color: stage, alpha: darkness,
      p: { radial: 0.82 },
      close: { alpha: keys([0, 1], [0.84, 0]) },
    });
  }

  // ---- 2. Hard-edged falling light cone: swings in from one side in 0.3 s, settles, then narrows away on stop().
  // Drawn just behind the floor pool so the floor ellipse seamlessly caps the base of the beam in top-down and side views.
  const introBaseX = (u: number): number => side * swingDist * (1 - ease.outCubic(u));
  const cy = H * 0.5;
  const hy = H * 0.52 + 0.22;
  const standHx = W * 1.25;
  const introHx = standHx + Math.abs(swingDist) * 0.55;
  const introCx = (u: number): number => introBaseX(u) * 0.5;
  // The last sample of the swing coincides with the first sample of the hold.
  // Only the standing beam and pool should draw that frame, even in stepped themes.
  const introAlpha = (start: number) => (u: number): number =>
    u >= 1 - 1e-8 ? 0 : flat ? 1 : start + (1 - start) * Math.min(1, u * 4);

  fx.shape(spotlightCone, {
    name: 'cone', loop: false, dur: OPEN,
    pos: (u) => [introCx(u), cy],
    size: [introHx, hy],
    color: 'gold', color2: hot, glow: soft ? 0.42 : 0,
    alpha: introAlpha(0.15),
    p: {
      baseW: W, topW, height: H, baseX: introBaseX, cx: introCx, cy,
      narrow: (u) => 0.45 + 0.55 * ease.outCubic(u),
      rim, fill, topFade: 0.62,
    },
  });
  fx.shape(spotlightCone, {
    name: 'cone', at: OPEN, pos: [0, cy], size: [standHx, hy],
    color: 'gold', color2: hot, glow: soft ? 0.42 : 0, alpha: 1,
    p: {
      baseW: W, topW, height: H, baseX: 0, cx: 0, cy,
      narrow: 1, rim, fill, topFade: 0.62,
    },
    close: {
      p: { narrow: keys([0, 1], [0.82, 0]) },
      alpha: flat ? keys([0, 1], [0.82, 1], [0.84, 0]) : keys([0, 1], [0.7, 0.85], [0.9, 0]),
    },
  });

  // ---- 3. Floor ellipse (ground space): swings in over 0.3 s, stands at origin, narrows shut on stop().
  const poolQuad = W / 0.8;
  // A shallow ellipse leaves the shaft visible even on a short, very wide cone.
  const poolY = Math.min(W * fx.p.poolDepth, H * 0.34) / 0.8;
  const unfurl = (u: number): number => 0.45 + 0.55 * ease.outCubic(u);
  const poolFill = Math.min(0.76, fill + 0.1);
  const poolClose = { size: keys([0, 1], [0.8, 0]) };

  fx.shape(spotlightPool, {
    name: 'pool', loop: false, space: 'ground', dur: OPEN,
    pos: (u) => [introBaseX(u), 0],
    size: [(u) => poolQuad * unfurl(u), (u) => poolY * unfurl(u)],
    color: 'gold', color2: hot, glow: soft ? 0.45 : 0,
    alpha: introAlpha(0.2),
    p: { radius: 0.8, rim, fill: poolFill },
  });
  fx.shape(spotlightPool, {
    name: 'pool', at: OPEN, space: 'ground', pos: [0, 0], size: [poolQuad, poolY],
    color: 'gold', color2: hot, glow: soft ? 0.45 : 0, alpha: 1,
    p: { radius: 0.8, rim, fill: poolFill },
    close: poolClose,
  });

  // ---- 4. Dust specks drifting lazily inside the light cone (max life 1 s divides PERIOD = 2 s for a seamless loop).
  const dustRate = fx.p.dust * fx.intensity;
  const drift = calm ? fx.p.drift * 0.4 : fx.p.drift;
  const dustScale = flat ? 0.72 / Math.sqrt(fx.look.chunk) : 1.0;
  if (dustRate > 0.05) {
    fx.sprites({
      name: 'dust', sprite: 'mote', at: 0.1, rate: dustRate, life: [0.82, 1.0],
      from: { shape: 'box', w: W * 0.76, h: H * 0.65, at: [0, H * 0.4] },
      speed: [0.06 * drift, 0.22 * drift], drag: 1.2, gravity: 0.28 * drift,
      wobble: { amp: 0.09 * drift, freq: 0.85 },
      size: [0.065 * dustScale, 0.115 * dustScale], sizeOver: bump(0.42),
      alphaOver: fade(0.18, 0.3), color: [hot, 'gold'], glow: soft ? 0.85 : 0,
      close: { size: keys([0, 1], [0.42, 0]) },
    });
  }

  // ---- 5. Stage light illuminating the origin, lifting cleanly on stop().
  fx.light({
    name: 'light', pos: [0, 0.4], color: 'gold', radius: W * 3.2 + 1.0,
    intensity: (u) => 1.3 + 0.08 * Math.sin(u * Math.PI * 2),
    close: { alpha: keys([0, 1], [0.82, 0]) },
  });

  if (!calm) fx.feel({ at: 0.02, zoom: 0.025 });

  // Mechanical spotlight switch-on click, beam sweep, and switch-off click on stop().
  fx.sound('pop', { at: 0, pitch: 0.72, volume: 0.65 });
  fx.sound('sweep', { at: 0.03, pitch: 1.08, volume: 0.48 });
  fx.sound('pop', { when: 'stop', at: 0.04, pitch: 0.56, volume: 0.52 });
}

export default defineEffect({
  id: 'light.spotlight',
  title: 'Spotlight',
  category: 'light',
  use: 'A theatrical stage spotlight swings onto a character, boss or menu pick, lighting a crisp cone and floor ellipse while softly darkening the rest of the stage.',
  find: {
    en: ['spotlight', 'stage light', 'boss reveal', 'winner spotlight', 'light cone', 'menu highlight', 'theatre beam', 'follow spot'],
    zh: ['聚光灯', '舞台灯光', '追光', '光柱', '聚焦灯光', '亮相灯光'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.22,
  extent: 3.1,
  center: [0, 1.5],
  // At coneWidth 2.2, coneHeight 5.4 and swing 2.2 the intro cone quad reaches 5.24 units horizontally and 4.3 vertically.
  extentMax: 5.4,
  params: {
    coneWidth: { default: 1.25, min: 0.55, max: 2.2, about: 'Radius of the spotlight cone and floor ellipse at the base, in units.' },
    poolDepth: { default: 0.42, min: 0.26, max: 0.75, about: 'Depth of the floor ellipse relative to its width, limited to keep the shaft visible.' },
    darkness: { default: 0.32, min: 0.0, max: 0.38, about: 'How much the rest of the stage darkens under the screen tint (0 none, 0.38 dim).' },
    coneHeight: { default: 3.8, min: 2.4, max: 5.4, about: 'Height of the falling light cone above the origin, in units.' },
    rim: { default: 1.0, min: 0.2, max: 2.2, about: 'Brightness of the crisp highlighted rim along the cone edges and floor ellipse.' },
    beamOpacity: { default: 0.48, min: 0.25, max: 0.8, about: 'Strength of the interior light, or the width of the solid shaft in flat styles.' },
    swing: { default: 1.1, min: 0.0, max: 2.2, about: 'Distance to one side the spotlight starts before swinging onto the origin in 0.3 s; 0 drops straight down.' },
    dust: { default: 24, min: 0, max: 56, about: 'Dust specks drifting lazily inside the light cone per second, 0 for none.' },
    drift: { default: 1.0, min: 0.2, max: 2.4, about: 'How lively the dust specks drift and sway inside the beam.' },
  },
  variants: {
    interrogation: {
      about: 'A stark overhead white beam dropping straight down with deep stage dimming and sparse dust.',
      colors: ['#e8f4ff', '#7aa4cc', '#ffffff'],
      params: { coneWidth: 0.72, darkness: 0.38, swing: 0, rim: 1.6, dust: 6 },
    },
    concert: {
      about: 'A vivid magenta-violet stage beam sweeping in wide with a bright rim and lively floating dust.',
      colors: ['#ff38b8', '#7a2bff', '#ffe6f8'],
      params: { coneWidth: 1.85, swing: 1.8, rim: 1.5, dust: 42, drift: 1.8 },
    },
    boss: {
      about: 'An ominous crimson reveal beam: tall, deep stage darkness and a bold red rim.',
      colors: ['#ff3b3b', '#8c1212', '#ffd1b8'],
      params: { coneWidth: 1.55, coneHeight: 4.8, darkness: 0.38, rim: 1.8, beamOpacity: 0.64 },
      volume: 1.25,
    },
    clean: {
      about: 'A crisp menu-pick spotlight with no screen darkening and no drifting dust.',
      params: { coneWidth: 1.05, darkness: 0, dust: 0, swing: 0.6 },
      parts: { stage: { off: true } },
    },
    ice: {
      about: 'A cool cyan-blue spotlight with a tall narrow shaft and drifting diamond motes.',
      colors: ['#4ce6ff', '#1b72cc', '#e8fbff'],
      shapes: { mote: 'diamond' },
      params: { coneWidth: 0.85, coneHeight: 4.9, dust: 34, rim: 1.4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
