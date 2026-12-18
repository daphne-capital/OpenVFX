import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';

type Controls = 'radius' | 'height' | 'sway' | 'curl' | 'width' | 'folds' | 'motes' | 'lift';

function field(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { radius, height, sway, curl, width, folds, motes, lift } = fx.p as Record<Controls, number>;
    const phase = fx.rand.angle();
    const flat = fx.look.solid > 0;
    const weight = Math.sqrt(fx.intensity);
    const bend = sway * (calm ? 0.18 : 1);
    const close = {
      size: keys([0, 1], [0.18, 0.8], [0.65, 0]),
      alpha: keys([0, 1], [flat ? 0.5 : 0.16, 1], [0.65, 0]),
    };
    const breath = (u: number) => 1 + (calm ? 0.015 : 0.055) * Math.cos(2 * TAU * u + phase);

    // A quiet pool under the feet. The elliptical lip doubles as the roots of the two veils.
    if (!flat) {
      fx.shape(glow, {
        name: 'halo', size: [1.48 * radius, 0.43 * radius], color: 'secondary', color2: 'accent',
        glow: 0.65, alpha: u => 0.65 * breath(u), p: { power: 1.6 }, close,
      });
    }
    fx.shape(ring, {
      name: 'halo', size: [1.18 * radius, (flat ? 0.34 : 0.28) * radius], color: 'primary', color2: 'accent',
      p: { radius: u => 0.73 * breath(u), width: (flat ? 0.19 : 0.115) * width, bloom: 0.8 }, glow: 0.52,
      close: { size: keys([0, 1], [0.46, 0.95], [0.74, 0]), p: { width: keys([0, 1], [0.52, 0.56], [0.69, 0]) } },
    });

    // Each side has a broad backing fold and progressively shorter, finer folds.
    // A common wave reaches the tips late; the counter-wave keeps the centre clear for a character.
    const count = Math.round(folds);
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const depth = i / (count - 1);
        const offset = phase + side * 0.47 + depth * 2.7 + fx.rand.range(-0.17, 0.17);
        const reach = height * (1 - 0.43 * depth) * fx.rand.range(0.92, 1.04);
        const base = radius * (0.56 + 0.29 * depth);
        const path = (s: number, u: number): [number, number] => {
          const t = TAU * u;
          const altitude = s * reach / height;
          const wind = bend * altitude * Math.sin(t + phase - curl * altitude);
          const fold = bend * 0.31 * Math.sin(Math.PI * s) * Math.sin(2 * t + offset - 5 * s);
          const arch = radius * (0.26 * Math.sin(Math.PI * s) - (0.54 - 0.63 * depth) * s * s);
          return [side * (base + arch + fold) + wind, s * reach * (1 + (calm ? 0.01 : 0.06) * Math.cos(2 * t + offset))];
        };
        const band = width * (0.31 - 0.165 * depth) * weight;
        const taper = (s: number) => Math.pow(Math.sin(Math.PI * s), 0.75) * (1.3 - 0.7 * s);
        fx.ribbon({
          name: i === 0 ? 'veil' : 'wisps', path, taper, segments: 32,
          width: u => band * breath(u), color: i % 2 ? ['secondary', 'accent', 'primary'] : ['primary', 'secondary', 'accent'],
          alpha: flat ? 1 : 0.78, glow: 0.48, close,
        });
        if (i === 0) {
          fx.ribbon({
            name: 'thread', segments: 32, taper, width: band * 0.26,
            path: (s, u) => {
              const [x, y] = path(s, u);
              return [x - side * 0.34 * band * taper(s), y];
            },
            color: ['accent', 'core', 'primary'], glow: 0.77, close,
          });
        }
      }
    }
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: motes * fx.intensity, life: [0.7, 1],
      from: { shape: 'line', from: [-radius, 0.04], to: [radius, 0.04] },
      gravity: -lift * height * (calm ? 0.42 : 1), size: [0.038, 0.083], sizeOver: fade(0.16, 0.48),
      color: ['primary', 'accent', 'core'], glow: 0.85, close: { size: keys([0, 1], [0.33, 0]) },
    });
    fx.sound('charge', { loop: true, volume: 0.24, pitch: 0.82 });
  };
}

export default defineEffect({
  id: 'aura.swaying-violet', title: 'Swaying violet aura field', category: 'aura', kind: 'glow', objects: [],
  use: 'Anchor the field at a caster’s feet while channeling a spell and choose the violet variant for amethyst light.',
  find: {
    en: ['swaying violet aura field', 'purple aura', 'undulating magical veil', 'swaying energy field', 'amethyst wisps'],
    zh: ['摇曳的紫色气场', '紫罗兰光环', '摆动的能量场', '施法灵气', '紫色光幕'],
  },
  events: ['charge.gather'], timing: 'sustained', duration: 3, attack: 0.24, release: 0.56,
  elemental: true, center: [0, 1.03], extent: 1.55, extentMax: 2.12,
  params: {
    radius: { default: 0.96, min: 0.72, max: 1.22, about: 'Half span of the aura at the feet.' },
    height: { default: 2.28, min: 1.65, max: 2.8, about: 'Height of the tallest tips above the feet.' },
    sway: { default: 0.41, min: 0.13, max: 0.65, about: 'Sideways travel of the tips as the field sways.' },
    curl: { default: 2.6, min: 0.8, max: 5.4, about: 'Phase lag from roots to tips in radians.' },
    width: { default: 1, min: 0.62, max: 1.36, about: 'Thickness of the folds and the luminous lip.' },
    folds: { default: 3, min: 2, max: 5, about: 'Number of overlapping folds on either side.' },
    motes: { default: 18, min: 7, max: 36, about: 'Specks emitted across the pool each second.' },
    lift: { default: 1.55, min: 0.7, max: 2, about: 'Buoyancy of the motes in field heights per second squared.' },
  },
  variants: {
    violet: {
      about: 'Tall violet silk with lilac edges sways around a channeling mage.',
      colors: ['#a252ff', '#6425cc', '#e590ff', '#f9eaff'], params: { height: 2.48, sway: 0.52, folds: 4 },
    },
    sanctuary: {
      about: 'A low jade field moves slowly around a resting character.',
      colors: ['#25deab', '#137b88', '#cbff98'], speed: 0.68, params: { radius: 1.19, height: 1.69, sway: 0.18, folds: 2 },
    },
    surging: {
      about: 'Narrow gold streamers curl sharply in a shower of sparks during a power surge.',
      colors: ['#ffad24', '#dc412d', '#fff082'], speed: 1.3, params: { width: 0.7, curl: 5.1, motes: 34, lift: 1.93 },
    },
  },
  build: field(false), reduced: field(true),
});
