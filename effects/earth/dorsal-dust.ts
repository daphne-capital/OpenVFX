import { defineEffect, fade, keys } from '../../core/index.ts';
import { dorsalHorn } from '../../shapes/earth-dorsal-dust.ts';

type Control = 'spikes' | 'span' | 'height' | 'rake' | 'rate' | 'speed' | 'spread' | 'grain' | 'settle';

export default defineEffect({
  id: 'earth.dorsal-dust',
  title: 'Dust streaming off back spikes',
  category: 'earth', kind: 'grains', objects: ['ridge', 'spines'],
  use: 'Place along the back of a running creature facing left and stop when the dust stops peeling off its spines.',
  find: {
    en: ['dust streaming off back spikes', 'dorsal spikes shedding sand', 'trails of grit behind a spiny creature', 'windblown dust off a row of spines'],
    zh: ['背刺拖出尘流', '背脊尖刺扬沙', '背刺上的尘土随风飘散', '巨兽背棘沙尘尾迹'],
  },
  events: ['slide'], timing: 'loop', duration: 2, release: 0.64,
  center: [0.53, 0.52], extent: 2.08, extentMax: 3.05,
  params: {
    spikes: { default: 5, min: 3, max: 7, about: 'Number of spines feeding separate streams.' },
    span: { default: 2.35, min: 1.75, max: 2.95, about: 'Distance along the back from first spine to last.' },
    height: { default: 0.95, min: 0.65, max: 1.28, about: 'Height of the leading spines above the hide.' },
    rake: { default: 0.65, min: 0.2, max: 0.98, about: 'Backward sweep of each hooked tip in horn half-widths.' },
    rate: { default: 36, min: 18, max: 54, about: 'Fine grains leaving each tip per second.' },
    speed: { default: 2.05, min: 1.35, max: 2.7, about: 'Speed of the slipstream carrying the dust backward.' },
    spread: { default: 0.34, min: 0.14, max: 0.58, about: 'Fan angle of the airborne grit in radians.' },
    grain: { default: 0.048, min: 0.034, max: 0.066, about: 'Radius of a large sand grain, also scaling the powder tufts.' },
    settle: { default: 1.2, min: 0.35, max: 2.4, about: 'Downward acceleration of heavier grains below the powder.' },
  },
  variants: {
    sandstorm: { about: 'A long ochre wake streams from a high desert crest.', colors: ['#e7aa55', '#794332', '#ffe8a3'], params: { speed: 2.65, rate: 51, height: 1.18, spread: 0.47 } },
    ash: { about: 'Three broad charcoal horns trail slow, widely scattered flecks of ash.', colors: ['#a49b98', '#494257', '#f3dcc0'], params: { spikes: 3, speed: 1.46, grain: 0.062, spread: 0.56, settle: 0.52 } },
    sawback: { about: 'A low serrated ridge sheds fine, tightly spaced streamers at speed.', params: { spikes: 7, height: 0.68, span: 2.8, rake: 0.94, speed: 2.4, spread: 0.16, grain: 0.036 } },
  },
  build(fx) {
    const { spikes, span, height, rake, rate, speed, spread, grain, settle } = fx.p as Record<Control, number>;
    const count = Math.round(spikes);
    const spacing = span / (count - 1);
    const width = Math.min(0.49, spacing * 0.59);
    const calm = fx.reduced ? 0.51 : 1;
    const flat = fx.look.solid > 0;
    const radius = grain / Math.sqrt(fx.look.chunk);
    const shed = { size: keys([0, 1], [0.18, 0.62], [0.48, 0]) };
    const fold = { size: keys([0, 1], [0.53, 1], [0.87, 0]), alpha: keys([0, 1], [0.66, 1], [0.86, 0]) };
    const back = (t: number) => 0.11 - 0.45 * t * t - 0.07 * t;
    const edge = 0.5 + width * 0.89 / span;
    for (const side of [0, 1]) {
      fx.ribbon({
        name: 'ridge', width: side ? 0.07 : 0.32, segments: 24, close: fold,
        path: (s, u) => {
          const t = (2 * s - 1) * edge + 0.5;
          const flex = 0.024 * calm * Math.sin(2 * Math.PI * (s - u));
          return [(t - 0.5) * span, back(t) + (side ? -0.06 : -0.12) + flex];
        },
        taper: s => Math.pow(Math.sin(Math.PI * s), 0.52),
        color: side ? ['primary', 'accent', 'primary'] : ['secondary', 'primary', 'secondary'], glow: 0,
      });
    }
    for (let i = 0; i < count; ++i) {
      const t = i / (count - 1);
      const x = (t - 0.5) * span;
      const y = back(t);
      const tall = height * (1 - 0.56 * t) * fx.rand.range(0.94, 1.06);
      const lean = rake * (0.8 + 0.2 * t);
      fx.shape(dorsalHorn, {
        name: 'spines', pos: [x + 0.16 * width, y + tall * 0.68 / 1.5], size: [width, tall / 1.5],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { rake: lean, rise: u => 1 + 0.024 * calm * Math.sin(2 * Math.PI * (t - u)) / tall },
        close: { p: { rise: keys([0, 1], [0.18, 1], [0.55, 0]) }, size: keys([0, 1], [0.55, 1], [0.62, 0]) },
      });
      // Each nozzle follows its own horn. The air scrubs the leading tips hardest.
      const from = { shape: 'disc' as const, r: grain * 0.64, at: [x + lean * width, y + tall] as const };
      const flow = speed * (1 - 0.28 * t) * calm * fx.rand.range(0.94, 1.04);
      const dir = 0.21 + fx.rand.range(-0.055, 0.055);
      const amount = rate * fx.intensity;
      // Leave gaps between wakes even when the crest carries a dense coat of fine powder.
      const tuft = radius * (flat ? 1.85 : 4.4) / Math.sqrt(Math.max(1, rate * grain / (36 * 0.048)));
      fx.sprites({
        name: 'powder', sprite: 'puff', from, rate: amount * 0.44, life: [0.68, 1],
        dir, speed: [flow * 0.74, flow], spread: spread * 0.62, gravity: -0.44 * calm, drag: 0.46,
        size: [tuft * 0.63, tuft], sizeOver: keys([0, 0.19], [0.27, 0.81], [0.59, 1.16], [1, 0]),
        aspect: [1.1, 1.8], rot: [dir - 0.24, dir + 0.24], spin: [-0.58, 0.58],
        alpha: flat ? 0.83 : 0.81, alphaOver: fade(0.04, 0.59), color: ['accent', 'primary', 'secondary'], glow: 0, close: shed,
      });
      fx.sprites({
        name: 'grit', sprite: 'mote', from, rate: amount, life: [0.58, 1], dir, spread,
        speed: [flow * 0.85, flow * 1.18], gravity: settle * calm, drag: 0.24,
        size: [radius * 0.48, radius], aspect: [1, 1.7], rot: 'velocity',
        sizeOver: keys([0, 0.5], [0.16, 1], [0.68, 0.86], [1, 0]), alphaOver: fade(0.04, 0.4),
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0.06, close: shed,
      });
    }
    fx.sound('rain', { loop: true, volume: 0.14, pitch: 1.35 });
  },
});
