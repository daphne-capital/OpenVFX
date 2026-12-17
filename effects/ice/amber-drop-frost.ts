import { defineEffect, fall, keys } from '../../core/index.ts';
import { amberDropFrost } from '../../shapes/amber-drop-frost.ts';

export default defineEffect({
  id: 'ice.amber-drop-frost',
  title: 'Amber drop freezing with frost',
  category: 'ice',
  use: 'Play over a freezing target as a bead of golden resin turns to ice from the bottom up.',
  find: {
    en: ['amber drop freezing with frost', 'frozen honey droplet', 'rime creeping over resin', 'crystallizing sap'],
    zh: ['琥珀水滴结霜', '蜂蜜凝冰', '树脂冻结', '冰晶蔓延'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 1.55,
  extent: 1.48,
  extentMax: 2.12,
  kind: 'creep',
  objects: ['drop'],
  params: {
    radius: { default: 1.35, min: 0.87, max: 1.8, about: 'Half size of the square around the droplet.' },
    breadth: { default: 1, min: 0.65, max: 1.35, about: 'Width of the rounded shoulders.' },
    freezeTime: { default: 0.66, min: 0.32, max: 0.85, about: 'Seconds for the frost to reach the tip.' },
    spacing: { default: 0.24, min: 0.15, max: 0.4, about: 'Separation between branches in the ice.' },
    vein: { default: 0.026, min: 0.012, max: 0.041, about: 'Thickness of the frost veins.' },
    count: { default: 14, min: 5, max: 28, about: 'Number of ice chips shed as the shell sets.' },
    scatter: { default: 1, min: 0.5, max: 1.4, about: 'Outward speed of the chips.' },
  },
  variants: {
    needle: { about: 'A narrow icicle freezes in a snap.', params: { breadth: 0.65, freezeTime: 0.32, spacing: 0.16 }, speed: 1.3 },
    syrup: { about: 'A broad bead of syrup frosts slowly with chunky veins.', params: { breadth: 1.34, freezeTime: 0.85, vein: 0.041, spacing: 0.38 }, speed: 0.78 },
    sleet: { about: 'A tiny bead sheds a dense spray of blue and violet sleet.', colors: ['#82eaff', '#6941ce', '#f8eaff'], params: { radius: 0.92, count: 28, scatter: 1.4 } },
    tar: {
      about: 'A glossy black drop cools from the base into a dull matte coat.',
      colors: ['#181b22', '#2c2e33', '#33353b'],
      glow: 0,
      speed: 0.85,
      params: { breadth: 1.18, freezeTime: 0.78, spacing: 0.4, vein: 0.012 },
      parts: {
        drop: { colors: { primary: '#181b22', secondary: '#444d5e', core: '#f4f8ff' } },
        frost: { colors: { primary: '#3c3e44', secondary: '#2c2e33', accent: '#33353b' } },
        chips: { off: true },
      },
    },
    sparkingSap: {
      about: 'A glowing amber drop of sap throws off a burst of golden sparks.',
      colors: ['#ff850d', '#ffce42', '#ffdf54'],
      glow: 2.2,
      params: { radius: 1.2, breadth: 1.09, freezeTime: 0.4, count: 21, scatter: 1.35 },
      parts: {
        drop: { colors: { primary: '#ff9609', secondary: '#ffe352', core: '#fff4b1' } },
        frost: { off: true },
        chips: { size: 1.5, colors: { primary: '#ff7408', accent: '#ffca21', core: '#fffacc' } },
      },
    },
    waterFreeze: {
      about: 'A clear water droplet freezes solid white from the base with fine rime veins.',
      colors: ['#f4f8ff', '#d4e2f0', '#ffffff'],
      glow: 0.15,
      params: { radius: 1.08, breadth: 0.94, freezeTime: 0.56, spacing: 0.25, vein: 0.028, count: 14, scatter: 0.9 },
      parts: {
        drop: { colors: { primary: '#54b4e8', secondary: '#c8f0ff', core: '#ffffff' } },
        frost: { colors: { primary: '#ffffff', secondary: '#cfdceb', accent: '#ffffff' } },
      },
    },
  },
  build(fx) {
    const { radius, breadth, freezeTime, spacing, vein, count, scatter } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const dur = 1.44;
    const set = 0.23 + freezeTime;
    const size = keys([0, 0.02], [0.1, 1.04], [0.17, 1], [0.8, 1], [0.93, 0.32], [1, 0.001]);
    const scale = (u: number) => k * radius * size(u);
    fx.shape(amberDropFrost, {
      name: 'drop', dur, size: scale, color: fx.recoloured('drop') ? 'primary' : 'gold',
      color2: fx.recoloured('drop') ? 'secondary' : 'core', color3: 'core', glow: 0.12, p: { breadth },
    });
    fx.shape(amberDropFrost, {
      name: 'frost', dur, size: scale, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.14,
      p: { breadth, frost: 1, spacing, vein, front: keys([0, -1.2], [0.23 / dur, -1.08], [set / dur, 1.08], [1, 1.08]) },
    });
    fx.sprites({
      name: 'chips', at: set - 0.04, sprite: 'shard', count: count * fx.intensity,
      from: { shape: 'ring', r: 0.52 * k * radius }, life: [0.2, 0.43], speed: [1.5 * scatter * k, 3.4 * scatter * k],
      drag: 5, gravity: 3, size: [0.055, 0.1], aspect: [1.2, 2], spin: [-4, 4],
      color: ['core', 'accent', 'primary'], sizeOver: fall(0.18), glow: 0.7,
    });
    fx.sound('sweep', { at: 0.23, volume: 0.22, pitch: 1.5 });
    fx.sound('sparkle', { at: set, volume: 0.42, pitch: 1.3 });
  },
});
