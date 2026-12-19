import { clamp01, defineEffect, ease, fall } from '../../core/index.ts';
import { circlingFoot } from '../../shapes/circling-foot.ts';

export default defineEffect({
  id: 'footstep.fading-circle',
  title: 'Tiny fading footprints in a circle',
  category: 'footstep',
  use: 'Play at the centre of a patch of ground to reveal where tiny bare feet circled before disappearing.',
  find: {
    en: ['tiny fading footprints in circle', 'little bare feet walking in a ring', 'vanishing circular tracks', 'footprint trail around a point'],
    zh: ['一圈渐隐的小脚印', '绕圈的足迹', '环形赤脚脚印', '逐渐消失的脚印'],
  },
  events: ['footstep'],
  timing: 'once', duration: 2.4, extent: 2, extentMax: 2.95,
  kind: 'deform', objects: [], elemental: true,
  params: {
    radius: { default: 1.32, min: 0.93, max: 1.93, about: 'Radius of the walk in ground units.' },
    count: { default: 10, min: 6, max: 14, about: 'Number of alternating steps on the path.' },
    arc: { default: 1, min: 0.46, max: 1, about: 'Fraction of a full turn covered by the trail.' },
    length: { default: 0.52, min: 0.31, max: 0.59, about: 'Length of a bare foot as a fraction of the path radius.' },
    stance: { default: 0.103, min: 0.04, max: 0.19, about: 'Distance of each foot from the centre line in path radii.' },
    walk: { default: 1.02, min: 0.62, max: 1.25, about: 'Seconds between the first and final heel strikes.' },
    hold: { default: 0.72, min: 0.17, max: 0.93, about: 'Share of the time after each step to keep the print intact.' },
    powder: { default: 5, min: 2, max: 15, about: 'Grains shaken loose at each toe.' },
  },
  variants: {
    dustyArc: { about: 'A quick turn scatters ochre dust as the tracks crumble behind the walker.',
      colors: ['#e7b67c', '#a36a46', '#ffdf9a'], speed: 1.65,
      params: { arc: 0.64, count: 8, walk: 1.2, hold: 0.17, powder: 15, length: 0.49 } },
    tiptoe: { about: 'A tight flurry of small mint prints hugs the centre line.',
      colors: ['#27bfaa', '#166c7f', '#9be573'], params: { count: 14, stance: 0.046, length: 0.38, radius: 1.27, walk: 0.74, powder: 2 } },
    giantSteps: { about: 'Six broad violet tracks take a wide, slow stride around the target.',
      colors: ['#cd97ff', '#8353d5', '#ffcfeb'], speed: 0.82,
      params: { radius: 1.69, count: 6, length: 0.58, stance: 0.18, walk: 1.25, hold: 0.85 } },
  },
  build(fx) {
    const { radius, count, arc, length, stance, walk, hold, powder } = fx.p as Record<
      'radius' | 'count' | 'arc' | 'length' | 'stance' | 'walk' | 'hold' | 'powder', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const steps = Math.round(count);
    const start = fx.rand.range(-1.86, -1.26);
    const stride = Math.PI * 2 * arc / steps;
    const half = r * Math.min(length * 0.54, stride * 0.47);
    const contacts = [];
    for (let i = 0; i < steps; i++) {
      const side = i % 2 ? 1 : -1;
      const a = start + i * stride;
      const rot = a - side * fx.rand.range(0.065, 0.19);
      const distance = r * (1 + side * stance + fx.rand.range(-0.014, 0.014));
      const x = Math.cos(a) * distance, y = Math.sin(a) * distance;
      const t = i / (steps - 1);
      const at = walk * t;
      const size = half * fx.rand.range(0.96, 1.04);
      // Keep the first steps longer so the whole ring can be read before it unravels.
      const dur = (2.25 - at) * (0.69 + 0.31 * t);
      const fade = (u: number) => clamp01((u - hold * 0.85) / (1 - hold * 0.85));
      fx.shape(circlingFoot, {
        name: side < 0 ? 'leftPrints' : 'rightPrints', space: 'ground', pos: [x, y], rot, at, dur,
        size: u => size * (1 - 0.62 * fade(u) ** 3),
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.13,
        alpha: u => 1 - ease.inOut(fade(u)),
        p: { side, press: u => ease.outCubic(clamp01(u * dur / 0.105)), wear: u => fade(u) ** 2 },
      });
      contacts.push({ x, y, rot, size, at, side });
    }
    // Draw loose material in one batch above all the pressed soles.
    for (const { x, y, rot, size, at, side } of contacts) {
      const drift = size * (fx.reduced ? 0.38 : 1);
      fx.sprites({
        name: 'heelDust', space: 'ground', at, sprite: 'puff', count: Math.ceil(powder / 4) * fx.intensity,
        from: { shape: 'disc', r: size * 0.21, at: [x + Math.sin(rot) * size * 0.57, y - Math.cos(rot) * size * 0.57] },
        dir: rot - Math.PI / 2, spread: 1.28, speed: [drift * 1.5, drift * 3.9], drag: 3,
        life: [0.16, 0.32], size: [size * 0.19, size * 0.36], sizeOver: u => (1 - u * u) * (0.6 + u),
        alpha: 0.54, alphaOver: fall(0.08), color: ['primary', 'secondary'], glow: 0,
      });
      fx.sprites({
        name: 'powder', space: 'ground', at: at + 0.063, sprite: 'mote', count: powder * fx.intensity,
        from: { shape: 'disc', r: size * 0.32, at: [x - Math.sin(rot) * size * 0.46, y + Math.cos(rot) * size * 0.46] },
        speed: [size * 2.4, size * 5.8], drag: 4, life: [0.18, 0.38],
        size: [size * 0.085, size * 0.185], sizeOver: fall(0.08), color: ['accent', 'primary', 'secondary'], glow: 0.18,
      });
      fx.sound('step', { at, volume: 0.16, pitch: side < 0 ? 1.23 : 1.34 });
    }
  },
});
