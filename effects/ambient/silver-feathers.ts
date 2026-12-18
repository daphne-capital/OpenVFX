import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { silverPlume, breathingVeil } from '../../shapes/silver-feathers.ts';

function draw(fx: Fx, calm: boolean) {
  const p = fx.p;
  const tau = Math.PI * 2;
  const k = Math.sqrt(fx.intensity);
  const strength = calm ? 0.18 : 1;
  const breath = (u: number) => 0.5 - 0.5 * strength * Math.cos(tau * u);
  const drift = (u: number) => 0.5 + 0.5 * strength * Math.sin(tau * u);
  const silver = (name: string) => fx.recoloured(name) ? 0 : 0.96;
  const close = { size: keys([0, 1], [0.3, 0.86], [0.78, 0], [1, 0]) };
  const flat = fx.look.solid > 0;
  fx.shape(breathingVeil, {
    name: 'mist', size: u => k * p.haze! * (0.86 + 0.14 * breath(u)),
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: u => (flat ? 0.58 : 0.23) + p.pulse! * breath(u) * (flat ? 0.36 : 0.5),
    glow: 0.55, p: { breath, drift, silver: silver('mist') }, close,
  });
  // The tall central plume is flanked by two staggered pairs of shorter feathers.
  const n = Math.round(p.count!);
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? -1 : 1;
    const rank = Math.ceil(i / 2);
    const offset = rank * side;
    const phase = fx.rand.range(0, tau);
    const sway = (u: number) => strength * Math.sin(tau * u + phase);
    const height = k * p.length! * (1 - 0.135 * rank);
    fx.shape(silverPlume, {
      name: 'feathers',
      pos: u => [k * (p.spread! * offset * (0.94 + 0.1 * breath(u)) + 0.045 * sway(u)),
        k * (0.14 - 0.16 * rank + p.bob! * (breath(u) - 0.5 + 0.25 * sway(u)))],
      size: u => height * (0.95 + 0.08 * breath(u)),
      rot: u => -offset * p.fan! + 0.1 * sway(u) - (i ? 0 : 0.14),
      color: 'primary', color2: 'secondary', color3: 'core',
      p: { width: p.width!, bend: -side * 0.17, breath, silver: silver('feathers') },
      glow: 0.04, close,
    });
  }
  fx.sprites({
    name: 'glints', sprite: 'flare', rate: p.glints! * fx.intensity, life: [0.58, 1],
    from: { shape: 'disc', r: k * p.haze! * 0.55 }, gravity: calm ? -0.04 : -0.32,
    size: [0.055 * k, 0.11 * k], sizeOver: keys([0, 0], [0.42, 1], [1, 0]),
    color: ['accent', 'core', 'primary'], glow: 0.85,
    close: { size: keys([0, 1], [0.32, 0], [1, 0]) },
  });
  fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true });
}

export default defineEffect({
  id: 'ambient.silver-feathers', title: 'Silver feathers breathing glow', category: 'ambient',
  use: 'Place a fan of floating silver feathers over a shrine or resting character to mark a gentle healing pulse.',
  find: {
    en: ['silver feathers breathing glow', 'pulsing feather light', 'floating silver plumes', 'luminous down', 'angel feather aura'],
    zh: ['银色羽毛呼吸光', '悬浮银羽', '天使羽毛光晕', '羽毛脉动微光'],
  },
  events: ['buff.regen'], timing: 'loop', duration: 4, release: 0.8,
  extent: 1.85, extentMax: 2.7, kind: 'glow', objects: ['feathers'],
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of feathers suspended in the fan.' },
    length: { default: 1.06, min: 0.72, max: 1.32, about: 'Half-length of the central plume before tapering the side feathers.' },
    width: { default: 0.25, min: 0.17, max: 0.34, about: 'Width of the vanes relative to the feather length.' },
    spread: { default: 0.51, min: 0.38, max: 0.64, about: 'Spacing between neighbouring shafts.' },
    fan: { default: 0.31, min: 0.12, max: 0.48, about: 'Extra outward tilt in radians for each successive pair.' },
    bob: { default: 0.24, min: 0.09, max: 0.42, about: 'Vertical travel of each quill during a breath.' },
    haze: { default: 1.85, min: 1.25, max: 2.55, about: 'Radius of the bank of luminous mist.' },
    pulse: { default: 0.88, min: 0.22, max: 1, about: 'Amount of light gained at the crest of a breath.' },
    glints: { default: 9, min: 3, max: 22, about: 'Number of glints appearing in the haze each second.' },
  },
  variants: {
    roomMist: {
      about: 'A wide bank of silver and lilac mist breathes across a quiet room without the feathers.',
      colors: ['#dce1ee', '#8576b4', '#d5aaf7'], parts: { feathers: { off: true } },
      params: { haze: 2.55, glints: 4, pulse: 1 }, stretch: [1.55, 0.84], speed: 0.72,
    },
    dawn: {
      about: 'Three broad golden feathers rise together in a warm restorative light.',
      colors: ['#ffc260', '#bc5236', '#ffecaa'], params: { count: 3, width: 0.33, length: 1.28, bob: 0.39 },
    },
    frostFan: {
      about: 'A wide seven-feather fan scatters icy blue glints around a winter blessing.',
      colors: ['#9ceafa', '#4867cd', '#b0faff'], params: { count: 7, fan: 0.45, width: 0.18, glints: 20 },
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
