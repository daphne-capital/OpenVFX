import { defineEffect } from '../../core/index.ts';
import { latheCurl, swarfGlint } from '../../shapes/lathe-curl.ts';

const tau = Math.PI * 2;
const close = { size: (u: number) => Math.max(0, 1 - u * 1.85) };

export default defineEffect({
  id: 'ambient.glinting-metal-shavings-heap',
  title: 'Glinting metal shavings heap',
  category: 'ambient',
  use: 'Place at the foot of a lathe or on a workbench to catch the light on a mound of metal turnings.',
  find: {
    en: ['glinting metal shavings heap', 'curled steel swarf', 'pile of shiny metal filings', 'lathe turnings', 'sparkling scrap metal'],
    zh: ['闪光的金属屑堆', '卷曲的铁屑', '车床切屑', '闪亮的金属刨花'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 3, release: 0.42,
  extent: 1.68, extentMax: 2.25, center: [0, 0.4],
  kind: 'glints', objects: ['coils', 'chips'],
  params: {
    count: { default: 27, min: 18, max: 33, about: 'Number of shavings, grouped in loose clusters of three.' },
    spread: { default: 1.22, min: 0.86, max: 1.58, about: 'Half the width of the bed of shavings.' },
    height: { default: 0.83, min: 0.5, max: 1.15, about: 'Height of the crown above the loose chips.' },
    size: { default: 0.36, min: 0.26, max: 0.45, about: 'Radius of the larger metal curls.' },
    turns: { default: 1.17, min: 0.7, max: 1.55, about: 'How far each strip winds around itself.' },
    gauge: { default: 0.182, min: 0.125, max: 0.22, about: 'Width of the cut metal ribbon relative to the curl.' },
    glintSize: { default: 0.395, min: 0.2, max: 0.5, about: 'Reach of the four points on a reflection.' },
    linger: { default: 0.155, min: 0.075, max: 0.21, about: 'Fraction of a cycle that a glint takes to dim.' },
  },
  variants: {
    copper: { about: 'Broad copper ribbons coil up in a tight hill under warm light.', colors: ['#cc6538', '#572331', '#ffaf68', '#fff4c3'], params: { spread: 0.93, height: 1.05, gauge: 0.19, size: 0.42 } },
    steel: { about: 'Cold steel spirals catch narrow pinpricks of white light.', colors: ['#90afc8', '#25344b', '#d1e7ed', '#ffffff'], params: { turns: 1.48, glintSize: 0.23, linger: 0.09 } },
    brassFilings: { about: 'Fine brass offcuts lie in a wide, shallow scatter.', colors: ['#e0a141', '#774315', '#ffe17e', '#fff9d9'], params: { count: 30, height: 0.51, spread: 1.5, size: 0.27, turns: 0.77 } },
  },
  build(fx) {
    const { count, spread, height, size, turns, gauge, glintSize, linger } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count / 3 * (0.66 + 0.34 * k));
    const glints: { x: number; y: number; time: number; angle: number }[] = [];
    // Fill a triangular profile from the crest down; lower pieces overlap the back row.
    for (let i = 0; i < n; i++) {
      const row = Math.sqrt((i + 0.4) / (n - 0.6));
      const across = 2 * ((i * 0.618034 + 0.5) % 1) - 1;
      const chip = i % 4 === 2 || i >= n - 1;
      const x = spread * (across * row + fx.rand.range(-0.064, 0.064));
      const y = height * (1 - row) + fx.rand.range(-0.064, 0.064);
      const a = fx.rand.range(-1.05, 1.05);
      const w = size * fx.rand.range(0.85, 1.28) * (chip ? 0.79 : 1);
      const h = w * fx.rand.range(0.34, 0.84);
      const phase = fx.rand.range(0, tau);
      const time = (0.12 + Math.floor(i / 2) / Math.ceil(n / 2) + fx.rand.range(-0.022, 0.022)) % 1;
      const windings = turns * (chip ? 0.4 : 1) * fx.rand.range(0.68, 1.1);
      fx.shape(latheCurl, {
        name: chip ? 'chips' : 'coils', pos: [x, y], size: [w * 1.85, h * 1.52], rot: a, close,
        color: i % 3 === 1 ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0,
        p: { turns: windings, gauge, phase: u => phase + 0.26 * Math.sin(tau * (u - time)),
          shine: u => 0.5 + 0.5 * Math.cos(tau * (u - time)) },
      });
      if (i % 2 === 0) {
        // The leading lip is at a little over a quarter turn from the cut.
        const t = Math.min(0.32, windings * 0.65);
        const radius = 0.78 - 0.56 * t / windings;
        const azimuth = tau * (t - 0.32);
        const dx = w * radius * Math.cos(azimuth);
        const dy = h * radius * Math.sin(azimuth);
        glints.push({ x: x + dx * Math.cos(a) - dy * Math.sin(a), y: y + dx * Math.sin(a) + dy * Math.cos(a), time, angle: a * 0.24 });
      }
    }
    for (const g of glints) {
      const reach = glintSize * k * fx.rand.range(0.77, 1.24);
      fx.shape(swarfGlint, {
        name: 'glints', pos: [g.x, g.y], rot: g.angle, color: 'core', color2: 'accent', glow: 0.83, close,
        size: u => {
          const distance = Math.abs(u - g.time);
          const pulse = Math.max(0, 1 - Math.min(distance, 1 - distance) / linger);
          return reach * pulse * pulse * (3 - 2 * pulse);
        },
      });
    }
    fx.sound('sparkle', { volume: 0.16, pitch: 1.3 });
  },
});
