import { defineEffect, ease, keys } from '../../core/index.ts';
import { summitBank, vaultRim } from '../../shapes/cloud-dome-breach.ts';

const span = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => span(x) ** 2 * (3 - 2 * span(x));

export default defineEffect({
  id: 'weather.cloud-dome-breach',
  title: 'Cloud peak piercing a luminous dome',
  category: 'weather',
  use: 'Place at the centre of a sky barrier when a towering cloud breaks through its crown.',
  find: {
    en: ['cloud peak piercing luminous dome', 'cumulus rising through a glowing shell', 'cloud summit breaks sky barrier', 'storm tower punching through a force field'],
    zh: ['云峰刺穿发光穹顶', '积云冲破光罩', '云塔穿透天幕', '云团向上突破屏障'],
  },
  events: ['shield.break'], timing: 'once', duration: 2.4, elemental: true,
  extent: 2.95, extentMax: 3.95, kind: 'vapour', objects: ['dome'],
  params: {
    radius: { default: 2.4, min: 1.8, max: 3, about: 'Radius of the dome and its cloud bank.' },
    height: { default: 1.46, min: 1.05, max: 1.85, about: 'Height the cloud crest gains above the shell.' },
    breadth: { default: 1, min: 0.72, max: 1.25, about: 'Width of the rising column relative to the dome.' },
    breach: { default: 0.86, min: 0.62, max: 1.14, about: 'Seconds before the cloud touches the roof.' },
    rim: { default: 0.042, min: 0.023, max: 0.082, about: 'Thickness of the luminous shell edge.' },
    count: { default: 22, min: 8, max: 42, about: 'Number of light chips cast off by the opening.' },
    aperture: { default: 0.38, min: 0.27, max: 0.5, about: 'Radius of the hole as a fraction of the dome radius.' },
  },
  variants: {
    thunderhead: { about: 'A wide violet storm front pushes through a heavy rim.', colors: ['#928ced', '#35336a', '#63d8fc'], params: { breadth: 1.24, rim: 0.075, aperture: 0.48, breach: 1.1 } },
    sunspire: { about: 'A tall narrow tower bursts through a gold shell in a spray of sparks.', colors: ['#ffb235', '#b74650', '#fff4a2'], params: { height: 1.85, breadth: 0.74, count: 41, breach: 0.64 } },
    pearl: { about: 'A small pale cloud rises slowly through a fine ring of light.', scale: 0.76, speed: 0.78, params: { rim: 0.025, count: 8, height: 1.08, aperture: 0.3 }, colors: ['#7ce7de', '#34798d', '#d9ffd4'] },
  },
  build(fx) {
    const { radius, height, breadth, breach, rim, count, aperture } = fx.p as Record<'radius' | 'height' | 'breadth' | 'breach' | 'rim' | 'count' | 'aperture', number>;
    const R = radius * Math.sqrt(fx.intensity);
    const top = R * 0.38;
    const flat = fx.look.solid > 0;
    const drift = (fx.rand.next() - 0.5) * 0.16;
    const stage = (u: number) => u * fx.duration;
    const open = (t: number) => ease.outCubic(span((t - breach) / 0.36));
    const crest = (t: number) => top - R * (fx.reduced ? 0.36 : 0.78) * (1 - span(t / breach) ** 1.45)
      + height * Math.sqrt(fx.intensity) * (fx.reduced ? 0.68 : 1) * ease.out(span((t - breach) / 0.85));

    const shell = (u: number) => smooth(stage(u) / 0.29) * (1 - smooth((stage(u) - 1.63) / 0.52));
    const dome = (rear: number) => fx.shape(vaultRim, {
      name: 'dome', size: [u => R / 0.74 * shell(u), u => R / 1.12 * shell(u)],
      pos: u => [0, top - R * 0.64 / 1.12 * shell(u)],
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0.68,
      p: { rear, flat: flat ? 1 : 0, rim, gap: u => (aperture + 0.05) * open(stage(u)) - 0.05 },
    });
    dome(1);
    // The upper lobes reach the pole first. Successive shelves travel a smaller fraction of the distance.
    for (let i = 0; i < 5; i++) {
      const level = i / 4;
      const phase = fx.rand.next() * 6.28;
      const shoulder = i === 0 || i === 4 ? 0 : (i % 2 === 0 ? 1 : -1) * (0.07 + fx.rand.next() * 0.08);
      const width = R * (0.38 + 0.39 * level ** 2) * breadth;
      const rise = R * (0.48 - 0.085 * level) + height * Math.sqrt(fx.intensity) * 0.095;
      const grow = (u: number) => smooth(stage(u) / 0.33) * (1 - smooth((stage(u) - 1.72 + 0.22 * level) / 0.63));
      fx.shape(summitBank, {
        name: i < 3 ? 'summit' : 'cloudBase',
        size: [u => width * grow(u) * (0.88 + 0.12 * open(stage(u))), u => rise * grow(u)],
        pos: u => [R * (shoulder + drift * (1 - level) * open(stage(u))),
          (crest(stage(u)) - rise * 0.74) * (1 - level) - R * 0.5 * level + 0.22 * R * (1 - grow(u))],
        color: i % 2 === 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
        p: { phase, roll: u => u * (fx.reduced ? 0.6 : 3.4) }, glow: 0.09,
      });
    }

    dome(0);
    // The near lip of the opening rides down the curved shell as the hole widens.
    const life = 2.12 - breach;
    const lipWidth = keys([0, 0], [0.13, 1.7], [0.46, 0.92], [0.78, 0.76], [1, 0]);
    fx.ribbon({
      name: 'lip', at: breach, dur: life, segments: 36,
      path: (s, u) => {
        const t = breach + u * life;
        const a = (aperture + 0.05) * open(t) - 0.05;
        const r = R * shell(t / fx.duration);
        return [r * Math.max(0, a) * Math.cos(Math.PI * s), top + r * (Math.sqrt(1 - a*a) - 1 - a * 0.19 * Math.sin(Math.PI * s))];
      },
      width: u => R * rim * lipWidth(u) * shell((breach + u * life) / fx.duration),
      taper: s => 0.45 + 0.55 * Math.sin(Math.PI * s), color: ['accent', 'core', 'accent'], glow: 0.95,
    });
    fx.sprites({
      name: 'chips', sprite: 'spark', at: breach, emit: 0.16, life: [0.35, 0.76], count: count * fx.intensity,
      from: { shape: 'point', at: [0, top] }, dir: Math.PI / 2, spread: 3.65,
      speed: [R * 0.8, R * (fx.reduced ? 1.35 : 2.4)], gravity: R * 2.1, drag: 2.5,
      size: [0.021 * R, 0.038 * R], aspect: [1.4, 3.4], sizeOver: u => 1 - u * u,
      color: ['core', 'accent', 'primary'], glow: 0.9,
    });
    fx.sound('hit', { at: breach, volume: 0.42, pitch: 0.74 });
    fx.signal('breach', breach);
  },
});
