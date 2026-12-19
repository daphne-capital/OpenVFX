import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { brittleCharm } from '../../shapes/crumbling-wand.ts';

type Dial = 'radius' | 'gauge' | 'hoop' | 'breakTime' | 'chips' | 'scatter' | 'rise' | 'curl' | 'thickness';

export default defineEffect({
  id: 'arcane.crumbling-wand',
  title: 'Wand crumbling into grey wisps',
  category: 'arcane',
  use: 'Place at the middle of a spent wand as its star and shaft break into flakes and curling smoke.',
  find: {
    en: ['wand crumbling into grey wisps', 'magic wand disintegrating', 'spent wand turns to ash', 'wand breaking into gray smoke'],
    zh: ['魔杖碎成灰烟', '魔杖化灰', '法杖消散', '魔杖碎裂冒烟'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 2.2, extent: 2.18, extentMax: 3.05, center: [0, 0.35],
  kind: 'vapour', objects: ['charm'],
  params: {
    radius: { default: 1.72, min: 1.15, max: 2.1, about: 'Half the length of the charm including the star.' },
    gauge: { default: 1, min: 0.72, max: 1.55, about: 'Thickness of the shaft or hoop.' },
    hoop: { default: 0, min: 0, max: 1, about: 'Choose a straight wand at 0 or a closed ring above halfway.' },
    breakTime: { default: 1.16, min: 0.76, max: 1.32, about: 'Seconds for the fracture to travel from tip to grip.' },
    chips: { default: 6, min: 3, max: 11, about: 'Flakes shed by each section as it breaks.' },
    scatter: { default: 1.42, min: 0.65, max: 2.15, about: 'Launch speed of the fastest flake in units per second.' },
    rise: { default: 1, min: 0.55, max: 1.32, about: 'Height of the curling smoke above each break.' },
    curl: { default: 0.18, min: 0.055, max: 0.32, about: 'Sideways reach of a twist of smoke.' },
    thickness: { default: 0.19, min: 0.095, max: 0.26, about: 'Width of each grey streamer before it unravels.' },
  },
  variants: {
    coolingRing: {
      about: 'A bright silver hoop cools to graphite and sheds its rim clockwise.',
      colors: ['#a6abb2', '#505566', '#f6f1df', '#ffffff'], params: { hoop: 1, gauge: 1.21, rise: 0.64, chips: 8, thickness: 0.1 },
    },
    cinder: {
      about: 'A charred wand snaps quickly into a shower of hot copper splinters.',
      colors: ['#ff8c43', '#882d43', '#ffdf8e'], params: { breakTime: 0.79, scatter: 2.08, chips: 11, rise: 0.74 },
    },
    ghost: {
      about: 'A slender spirit wand unspools slowly into tall coils of pale blue mist.',
      colors: ['#9deaff', '#5e61bf', '#eaffff'], params: { gauge: 0.74, chips: 3, breakTime: 1.32, curl: 0.29, thickness: 0.2, rise: 1.26 },
    },
  },
  build(fx) {
    const { radius, gauge, hoop, breakTime, chips, scatter, rise, curl, thickness } = fx.p as Record<Dial, number>;
    const closed = hoop > 0.5;
    const soft = fx.look.edge > 0.2;
    const motion = fx.reduced ? 0.54 : 1;
    const weight = Math.sqrt(fx.intensity);
    fx.shape(brittleCharm, {
      name: 'charm', size: radius, dur: breakTime, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { front: ramp(-0.14, 1.10), hoop, gauge, grain: fx.rand.range(0, 12) },
    });

    const steps = closed ? 12 : 10;
    const cuts: { at: number; x: number; y: number; span: number; sway: number }[] = [];
    for (let i = 0; i < steps; i++) {
      const s = (i + fx.rand.range(0.28, 0.72)) / steps;
      const angle = s * Math.PI * 2;
      const axis = (0.92 - 1.84 * s) * radius;
      const x = closed ? Math.sin(angle) * radius * 0.684 : 0.8 * axis;
      const y = closed ? Math.cos(angle) * radius * 0.684 : 0.6 * axis;
      const at = breakTime * (s + 0.14) / 1.24;
      const phase = fx.rand.angle();
      const height = rise * fx.rand.range(0.72, 1.16) * motion;
      const sway = curl * fx.rand.range(0.74, 1.1) * motion;
      const span = thickness * weight * fx.rand.range(0.78, 1.32);
      const dur = fx.rand.range(0.68, 0.91);
      // A strand peels away from the cut, then opens in the middle and frays at the crown.
      fx.ribbon({
        name: 'wisps', at, dur, segments: 22,
        path: (t, u) => [x + sway * (-1.15 * t + Math.sin(8.5*t + phase - 3*u) * Math.sqrt(t)), y + height*t],
        head: ramp(0.035, 1, ease.out), tail: u => u*u,
        width: u => span * (1 - u*u*u) * (0.76 + 0.44 * Math.sin(Math.PI*u)),
        taper: t => Math.sin(Math.PI*t) ** 0.62,
        material: 'smoke', color: ['secondary', 'primary', 'accent'],
        alpha: soft ? keys([0, 0.5], [0.16, 0.93], [0.56, 0.78], [1, 0]) : 1,
      });
      cuts.push({ at, x, y, span, sway });
    }
    // Keep the loose material in a single foreground batch above the smoke.
    for (const { at, x, y, span, sway } of cuts) {
      fx.sprites({
        name: 'ash', at, sprite: 'puff', count: 3 * fx.intensity, emit: 0.08, life: [0.39, 0.76],
        from: { shape: 'disc', r: span*0.54, at: [x, y] }, dir: Math.PI/2, spread: 1.6,
        speed: [0.16, 0.58 * motion], gravity: -2.1 * rise * motion, drag: 1.3, wobble: { amp: sway * 0.52, freq: 7 },
        size: [span * 0.59, span * 1.18], sizeOver: keys([0, 0.24], [0.32, 1.15], [1, 0]),
        material: 'smoke', color: ['secondary', 'primary', 'accent'], alpha: soft ? 0.58 : 0.81, alphaOver: u => 1 - u*u,
      });
      const flake = weight * (soft ? 1.45 : 1);
      fx.sprites({
        name: 'chips', at: at - 0.035, sprite: 'shard', count: chips * fx.intensity, emit: 0.085,
        from: { shape: 'disc', r: radius * 0.055 * gauge, at: [x, y] }, life: [0.32, 0.65],
        speed: [0.28 * scatter * motion, scatter * motion], gravity: 3.7 * motion, drag: 1.8,
        size: [0.036*flake, 0.088*flake], sizeOver: keys([0, 0.44], [0.13, 1], [0.52, 0.81], [1, 0]),
        aspect: [1, 1.82], rot: [-3, 3], spin: [-8*motion, 8*motion], color: ['accent', 'primary', 'secondary'],
      });
    }
    fx.sound('hit', { at: 0.14 * breakTime, volume: 0.44, pitch: 1.54 });
    fx.sound('hit', { at: 0.78 * breakTime, volume: 0.21, pitch: 0.77 });
  },
});
