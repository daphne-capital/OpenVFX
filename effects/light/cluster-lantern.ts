import { defineEffect, keys } from '../../core/index.ts';
import { lanternCage, lanternCluster, lanternLight } from '../../shapes/cluster-lantern.ts';

type Painter = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function illuminate(fx: Painter, calm: boolean) {
  const p = fx.p;
  const body = p.radius! * Math.sqrt(fx.intensity);
  const cycles = calm ? 1 : Math.round(p.beats!);
  const pulse = (u: number) => {
    const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * (cycles * u + 0.12));
    return 0.54 + (wave * wave - 0.4) * p.depth! * (calm ? 0.23 : 1);
  };
  const echo = (u: number) => pulse(u - 0.047 / cycles);
  const close = { size: keys([0, 1], [0.18, 1.03], [0.72, 0], [1, 0]) };
  const flat = fx.look.solid > 0;
  const warm = fx.recoloured() ? 'primary' : 'gold';
  const life = { dur: 3, close };

  fx.shape(lanternLight, {
    ...life, name: 'halo', size: u => body * p.reach! * (flat ? 0.58 : 0.64 + 0.36 * echo(u)),
    color: flat ? 'secondary' : warm, color2: flat ? 'accent' : 'secondary', color3: flat ? warm : 'primary', glow: flat ? 0 : 0.85,
    alpha: flat ? 1 : u => 0.34 + 0.51 * echo(u),
    p: { light: echo, softness: flat ? 0 : 1 },
  });
  fx.shape(lanternCluster, {
    ...life, name: 'cluster', size: body, color: 'secondary', color2: 'accent', color3: warm,
    glow: 0, p: { count: Math.round(p.count!), depth: p.cut!, roundness: p.roundness!, light: echo },
  });
  fx.shape(lanternLight, {
    ...life, name: 'heart', size: u => body * p.lamp! * (0.55 + 0.2 * pulse(u)),
    color: warm, color2: warm, color3: 'core', glow: 0.15,
    p: { light: pulse, softness: 0, aspect: 0.55 / p.breadth!, taper: 1 - p.roundness! },
  });
  fx.shape(lanternCage, {
    ...life, name: 'lantern', size: body * p.lamp!, color: 'secondary', color2: 'accent', color3: warm,
    glow: 0, p: { breadth: p.breadth!, light: pulse },
  });
  fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.12 });
}

export default defineEffect({
  id: 'light.cluster-lantern',
  title: 'Cluster lantern',
  category: 'light',
  use: 'Place at the heart of a crystal cluster to make a sheltered lantern pulse and light the facets from within.',
  find: {
    en: ['warm lantern pulsing inside cluster', 'crystal lantern', 'breathing lamp', 'glowing geode', 'pulsing warm light inside shell'],
    zh: ['晶簇中的暖光灯笼', '水晶灯笼', '暖光呼吸灯', '壳内脉动的光'],
  },
  events: ['objective'],
  timing: 'loop', duration: 3, release: 0.45,
  extent: 1.85, extentMax: 2.75,
  kind: 'glow', objects: ['cluster', 'lantern'],
  params: {
    radius: { default: 1.42, min: 0.9, max: 1.78, about: 'Radius of the crystal housing in world units.' },
    count: { default: 9, min: 5, max: 15, about: 'Number of crystals framing the light.' },
    cut: { default: 0.27, min: 0.11, max: 0.34, about: 'Depth of the notches between crystal points.' },
    roundness: { default: 0.08, min: 0, max: 1, about: 'Round the tips into a scalloped shell, with 0 for sharp facets.' },
    lamp: { default: 0.57, min: 0.44, max: 0.68, about: 'Size of the lamp relative to the cluster.' },
    breadth: { default: 0.46, min: 0.35, max: 0.56, about: 'Width of the lantern and its glowing chamber.' },
    beats: { default: 2, min: 1, max: 4, about: 'Number of light pulses in a three second cycle.' },
    depth: { default: 0.88, min: 0.35, max: 1, about: 'Contrast between the low ember and the full glow.' },
    reach: { default: 1.3, min: 0.95, max: 1.55, about: 'Reach of reflected light beyond the lantern.' },
  },
  variants: {
    shell: {
      about: 'A slow amber light pulses inside a rounded shell without a metal cage.',
      colors: ['#ffb334', '#aa4933', '#ffd683', '#fff6cb'],
      params: { roundness: 1, count: 13, beats: 1, lamp: 0.68, breadth: 0.5 },
      parts: { lantern: { off: true } },
    },
    frost: {
      about: 'A narrow ice lantern shines through long blue crystal points.',
      colors: ['#67edff', '#2d509a', '#a6cafa', '#f2ffff'],
      params: { cut: 0.34, count: 6, breadth: 0.36, roundness: 0, reach: 1.53 },
    },
    firefly: {
      about: 'A small lantern beats quickly in a five-pointed green seed pod.',
      colors: ['#ffe95c', '#276657', '#96d249', '#fffdd3'],
      params: { count: 5, beats: 4, lamp: 0.64, radius: 0.95, roundness: 0.47 },
    },
  },
  build(fx) { illuminate(fx, false); },
  reduced(fx) { illuminate(fx, true); },
});
