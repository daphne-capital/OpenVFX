import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { liquidMirror, oilLamp } from '../../shapes/light-lamp-spill.ts';

export default defineEffect({
  id: 'light.lamp-spill',
  title: 'Lamp spilling liquid light',
  category: 'light',
  use: 'Place at the landing point of a luminous pour when a magic oil lamp tips and grants a wish.',
  find: {
    en: ['tilted lamp spilling liquid glow', 'oil lamp pouring light', 'magic lamp spill', 'luminous oil puddle', 'liquid starlight splash'],
    zh: ['倾斜的油灯洒出流光', '神灯倾泻光液', '发光灯油', '星光溅落', '流光水洼'],
  },
  events: ['spell.cast', 'water.splash'],
  timing: 'once', duration: 2.1, elemental: true,
  center: [-0.55, 1.16], extent: 1.94, extentMax: 2.52,
  kind: 'glow', objects: ['lamp'],
  params: {
    tilt: { default: 0.76, min: 0.54, max: 1.02, about: 'Angle in radians that the lamp tips towards its spout.' },
    lampSize: { default: 1.12, min: 0.84, max: 1.32, about: 'Scale of the oil lamp around its pouring lip.' },
    width: { default: 0.21, min: 0.12, max: 0.33, about: 'Thickness of the luminous stream.' },
    radius: { default: 1.18, min: 0.77, max: 1.55, about: 'Reach of the rippling pool at the landing point.' },
    count: { default: 24, min: 9, max: 46, about: 'Number of bright droplets thrown up by the pour.' },
    speed: { default: 2.8, min: 1.8, max: 3.65, about: 'Launch speed of the droplets in the splash crown.' },
    height: { default: 1.27, min: 0.91, max: 1.54, about: 'Distance from the lamp lip to the pool.' },
  },
  variants: {
    moonMilk: { about: 'A wide, slow silver pour for a moonlit blessing.', colors: ['#95cdff', '#5559a4', '#d2ffff'], speed: 0.76, params: { width: 0.31, speed: 1.85, radius: 1.45 } },
    lastWish: { about: 'A thin strand of amber from a small lamp nearly out of oil.', colors: ['#ffbc39', '#943445', '#fff59c'], params: { lampSize: 0.89, width: 0.12, count: 10, radius: 0.8, tilt: 0.98 } },
    wildNectar: { about: 'A quick, high green splash for a volatile potion.', colors: ['#57ffa7', '#116c82', '#cfff55'], speed: 1.26, params: { height: 1.51, speed: 3.6, count: 45, tilt: 0.55 } },
  },
  build(fx) {
    const { tilt, lampSize, width, radius, count, speed, height } = fx.p as Record<'tilt' | 'lampSize' | 'width' | 'radius' | 'count' | 'speed' | 'height', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const lip = fx.rand.range(-0.49, -0.34);
    const size = (u: number) => k * lampSize * ease.outCubic(clamp01(u / 0.14)) * ease.smooth(clamp01((0.84 - u) / 0.19));
    const angle = (u: number) => -tilt * (0.24 + 0.76 * ease.smooth(clamp01(u / 0.2)) * ease.smooth(clamp01((0.78 - u) / 0.18)));
    const spread = (u: number) => k * radius * ease.outCubic(clamp01(u / 0.45)) * ease.smooth(clamp01((0.95 - u) / 0.39));
    fx.shape(liquidMirror, {
      name: 'pool', at: 0.53, dur: 1.57, space: 'ground',
      size: [spread, u => spread(u) * 0.37], color: 'secondary', color2: 'primary', color3: 'core', glow: 0.32,
      p: { phase, wave: u => 2.2 * u },
    });
    const head = (u: number) => ease.in(clamp01((u - 0.135) / 0.125));
    const tail = (u: number) => ease.in(clamp01((u - 0.606) / 0.133));
    const pour = (s: number, u: number): Vec2 => [
      k * (lip * (1 - s) ** 2 + 0.036 * Math.sin(phase + 11 * s - 23 * u) * Math.sin(Math.PI * s)),
      k * height * (1 - s * (0.56 + 0.44 * s)),
    ];
    const flow = (u: number) => k * width * (1 + 0.12 * Math.sin(phase + 24 * u)) * ease.smooth(clamp01((0.74 - u) / 0.14));
    const taper = (s: number) => 0.72 + 0.37 * (1 - s) + 0.87 * s ** 6;
    fx.ribbon({ name: 'stream', path: pour, head, tail, width: flow, taper, segments: 28,
      color: ['accent', 'primary', 'accent'], glow: 0.45 });
    fx.ribbon({ name: 'stream', head, tail, width: u => flow(u) * 0.34, taper, segments: 28,
      path: (s, u) => {
        const [x, y] = pour(s, u);
        return [x + flow(u) * 0.19 * Math.cos(12*s - 21*u + phase), y];
      }, color: 'core', glow: 0.86 });
    fx.shape(oilLamp, {
      name: 'lamp', size, rot: angle,
      pos: u => {
        const a = angle(u);
        return [lip*k - size(u)*(0.88*Math.cos(a) - 0.22*Math.sin(a)), height*k - size(u)*(0.88*Math.sin(a) + 0.22*Math.cos(a))];
      },
      color: 'secondary', color2: 'accent', color3: 'core', glow: 0.06,
      p: { shine: u => -0.36 + 0.69 * ease.smooth(clamp01(u / 0.53)) },
    });
    const bead = keys([0, 0], [0.09, 0], [0.15, 0.84], [0.21, 0.68], [0.59, 0.68], [0.67, 0]);
    fx.shape(disc, { name: 'bead', pos: [lip*k, height*k], size: u => k * (0.065 + 0.61 * width) * bead(u),
      color: 'primary', color2: 'core', glow: 0.8, p: { hole: -0.1 } });
    fx.sprites({ name: 'splash', at: 0.54, emit: 0.84, count: count * fx.intensity,
      from: { shape: 'disc', r: 0.12*k }, dir: Math.PI / 2, spread: 2.36, speed: [0.85*speed*k, 1.2*speed*k],
      gravity: 11*k, drag: 0.54, life: [0.3, 0.46], sprite: 'mote', size: [0.055*k / fx.look.chunk, 0.1*k / fx.look.chunk],
      sizeOver: keys([0, 0.16], [0.24, 1], [0.58, 0.85], [1, 0]), velocityStretch: 0.19,
      color: ['core', 'accent', 'primary'], glow: 0.74 });
    fx.sound('hit', { at: 0.54, volume: 0.16, pitch: 1.42 });
  },
});
