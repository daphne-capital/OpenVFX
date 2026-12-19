import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';
import { flareSlit, litRoll } from '../../shapes/pulsing-flare.ts';

export default defineEffect({
  id: 'smoke.pulsing-flare',
  title: 'Pulsing flare in smoke',
  category: 'smoke',
  use: 'Center on a smoldering impact to show a flare pulsing inside rolling banks of smoke.',
  find: {
    en: ['flare pulsing inside billowing smoke', 'flashing light buried in smoke', 'backlit rolling smoke', 'smoldering impact', 'smoke lit from within'],
    zh: ['翻滚浓烟中的脉冲闪光', '烟雾内闪烁的火光', '从内部照亮的烟团', '余火明灭'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.4, extent: 2.3, extentMax: 3.15, center: [0, 0.22],
  kind: 'vapour', objects: [], elemental: true,
  params: {
    radius: { default: 1, min: 0.74, max: 1.28, about: 'Scale of the billowing bank and the flare inside it.' },
    count: { default: 7, min: 5, max: 10, about: 'Number of smoke rolls around the opening.' },
    curl: { default: 0.48, min: 0.15, max: 0.85, about: 'Distortion and turning of the folds in each roll.' },
    pulses: { default: 3, min: 2, max: 4, about: 'Number of flare peaks before the smoke breaks up.' },
    aperture: { default: 0.91, min: 0.72, max: 1.08, about: 'Distance of the foreground rolls from the light.' },
    flare: { default: 1.13, min: 0.78, max: 1.42, about: 'Reach of the hot bloom inside the smoke.' },
    streak: { default: 0.87, min: 0.38, max: 1, about: 'Length of the horizontal shaft escaping through the opening.' },
  },
  variants: {
    distress: { about: 'Four sharp orange signals pierce a tight soot cloud.', colors: ['#e25926', '#492b38', '#ffb541', '#fff6cf'], params: { pulses: 4, flare: 1.4, aperture: 0.78, streak: 1 } },
    coldFog: { about: 'Two broad blue pulses bloom slowly through a loose fog bank.', colors: ['#579cd6', '#35415e', '#b4f9ff'], speed: 0.74, params: { radius: 1.23, pulses: 2, curl: 0.26, aperture: 1.06 } },
    cinder: { about: 'A small ember glimmers between vigorously curling folds of ash.', scale: 0.76, params: { count: 9, curl: 0.84, streak: 0.42, flare: 0.84 }, colors: ['#d16a38', '#482c31', '#ffa054', '#fff1b9'] },
  },
  build(fx) {
    const { radius, count, curl, pulses, aperture, flare, streak } = fx.p as Record<'radius' | 'count' | 'curl' | 'pulses' | 'aperture' | 'flare' | 'streak', number>;
    const R = radius * Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const calm = fx.reduced;
    const motion = calm ? 0.32 : 1;
    const n = Math.round(count);
    const phase = fx.rand.range(-0.32, 0.32);
    const tilt = fx.rand.range(-0.13, 0.13);
    const burn = keys([0, 0], [0.085, 1], [0.72, 1], [0.85, 0]);
    const heat = (u: number) => {
      const wave = 0.5 - 0.5 * Math.cos(TAU * Math.round(pulses) * clamp01(u / 0.82));
      return burn(u) * (calm ? 0.56 + 0.18 * wave : 0.12 + 0.88 * wave ** 2);
    };
    const rear = keys([0, 0], [0.12, 0.84], [0.47, 1.18], [0.73, 1.05], [0.91, 0]);
    for (const side of [-1, 1]) {
      fx.shape(litRoll, {
        name: 'rearSmoke', dur: fx.duration,
        pos: u => [side * R * (0.25 + 0.32 * motion * u), R * (0.17 + motion * u * 0.56)],
        size: u => rear(u) * R, rot: side > 0 ? Math.PI + 0.55 : -0.55,
        color: 'secondary', color2: 'primary', color3: 'accent',
        p: { turn: u => side * curl * motion * u, heat, curl, erosion: u => ease.smooth(clamp01((u - 0.62) / 0.3)) },
      });
    }

    // Roll the far side first, then let the nearer folds occlude the tips of the light shafts.
    for (let i = 0; i < n; i++) {
      if (i === Math.ceil(n / 2)) {
        const cushion = keys([0, 0], [0.14, 0.85], [0.66, 1.24], [0.8, 1.14], [0.95, 0]);
        fx.shape(billow, {
          name: 'rearSmoke', dur: fx.duration, size: u => R * cushion(u),
          rot: u => tilt + motion * u * curl, color: fx.recoloured('rearSmoke') ? 'secondary' : 'dark', color2: 'secondary', color3: 'primary',
          alpha: u => flat ? 1 : 0.58 + 0.32 * heat(u),
          p: { age: u => 0.14 + 0.32 * u + 0.53 * ease.smooth(clamp01((u - 0.71) / 0.21)),
            light: u => 1.6 + u * motion, relief: u => 0.62 + heat(u) },
        });
        fx.shape(flareSlit, {
          name: 'flare', dur: fx.duration, rot: tilt,
          size: u => R * flare * burn(u) * (0.49 + 0.84 * heat(u)),
          color: 'primary', color2: 'accent', color3: 'core',
          alpha: u => flat ? 1 : 0.47 + 0.53 * heat(u), glow: 0.84,
          p: { heat, streak },
        });
        fx.light({ name: 'flare', dur: fx.duration, color: 'accent', radius: 1.7 * R * flare, intensity: u => heat(u) * 1.5 });
      }
      const front = i >= Math.ceil(n / 2);
      const angle = phase + TAU * (i + 0.25) / n + fx.rand.range(-0.12, 0.12);
      const drift = fx.rand.range(-0.38, 0.38) * motion;
      const size = R * fx.rand.range(1.03, 1.38) * (front ? 0.86 : 1);
      const turn = fx.rand.range(1.2, 2.5) * motion * (i % 2 ? 1 : -1);
      const lag = fx.rand.range(0, 0.08);
      const swell = (u: number) => ease.outCubic(clamp01((u - lag) / 0.37));
      const disperse = (u: number) => ease.smooth(clamp01((u - 0.61 - lag) / 0.29));
      fx.shape(litRoll, {
        name: front ? 'veil' : 'billows', dur: fx.duration,
        pos: u => {
          const a = angle + drift * u;
          const opening = front ? aperture + 0.18 * heat(u) * motion : 0.8;
          const spread = R * swell(u) * (opening + (u - 0.4) * 0.38 * motion);
          const lift = front ? 0.24 : 0.55;
          return [Math.cos(a) * spread * 1.16, Math.sin(a) * spread * 0.87 + R * lift * motion * u * u];
        },
        rot: u => angle + Math.PI + drift * u,
        size: u => size * swell(u) * (0.76 + 0.48 * u) * (1 - disperse(u)),
        alpha: u => flat ? 1 : 1 - disperse(u),
        color: fx.recoloured(front ? 'veil' : 'billows') ? 'secondary' : 'dark',
        color2: front ? 'secondary' : 'primary', color3: 'accent',
        p: { turn: u => turn * curl * u, curl, heat: u => heat(Math.max(0, u - lag * 0.22)), erosion: u => disperse(u) * 0.7 },
      });
    }
    fx.sound('hit', { at: 0.12, volume: 0.38, pitch: 0.67 });
  },
});
