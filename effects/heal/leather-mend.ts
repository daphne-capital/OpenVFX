import { defineEffect, keys, fall } from '../../core/index.ts';
import { hidePanel, closingSplit } from '../../shapes/leather-mend.ts';

export default defineEffect({
  id: 'heal.leather-mend',
  title: 'Glowing leather repair',
  category: 'heal',
  use: 'Play over worn armour when a repair spell draws the cracks in the leather shut.',
  find: {
    en: ['leather cracks closing glowing', 'mend torn hide', 'repair armour', 'seal a split seam'],
    zh: ['皮革裂纹发光愈合', '修复皮甲', '缝合裂口'],
  },
  events: ['ui.ready'],
  timing: 'once',
  duration: 1.6,
  extent: 1.72,
  kind: 'rim',
  objects: ['leather'],
  params: {
    gap: { default: 0.103, min: 0.055, max: 0.16, about: 'Half the open split width relative to the patch.' },
    bend: { default: 0.14, min: 0.04, max: 0.21, about: 'Sideways deflection of the broken edges.' },
    reach: { default: 0.36, min: 0.18, max: 0.46, about: 'Length of the forked tears.' },
    sealTime: { default: 0.94, min: 0.63, max: 1.08, about: 'Seconds for the repair to travel up the crack.' },
    grain: { default: 22, min: 7, max: 38, about: 'Number of leather grains per half width.' },
    stitches: { default: 11, min: 0, max: 18, about: 'Stitches per edge, 0 for an unstitched panel.' },
    count: { default: 16, min: 6, max: 32, about: 'Number of flecks shed as the seam seals.' },
  },
  variants: {
    emberCut: {
      about: 'A curved cut glows amber as it closes in dark chestnut leather.',
      colors: ['#b66335', '#ffb337', '#ffdf73'],
      parts: { leather: { colors: ['#783a22', '#4e2417', '#d49958'] }, flecks: { off: true } },
      params: { gap: 0.055, bend: 0.105, reach: 0.18, sealTime: 1.08, grain: 36, stitches: 13 },
      intensity: 1.15, glow: 2, speed: 0.75,
    },
    wall: {
      about: 'Seal a wall crack into a thin line on a slab of grey plaster.',
      params: { stitches: 0, grain: 8, bend: 0.19, gap: 0.14, sealTime: 1.08 },
      colors: ['#bfa582', '#5b5760', '#ffd682'],
      parts: { leather: { colors: ['#b9b5ae', '#84858e', '#d5d3d0'] }, flecks: { off: true } },
    },
    saddle: {
      about: 'Close a wide split in a chestnut saddle with warm brass stitching.',
      colors: ['#d77e41', '#712e26', '#ffcb66'],
      params: { stitches: 15, gap: 0.155, reach: 0.44, count: 24 },
    },
    frost: {
      about: 'Quickly reseal a narrow cut in a blue ice drake hide.',
      colors: ['#479dd4', '#353661', '#94fff2'],
      params: { sealTime: 0.67, count: 30, bend: 0.08, reach: 0.24, grain: 12 },
      speed: 1.25,
    },
  },
  build(fx) {
    const { gap, bend, reach, sealTime, grain, stitches, count } = fx.p;
    const size = keys([0, 0], [0.08, 1.69], [0.14, 1.63], [0.76, 1.63], [0.85, 1.11], [0.92, 0.29], [0.97, 0]);
    const front = (u: number) => -1 + 2 * (u * 1.6 - 0.16) / sealTime;
    fx.shape(hidePanel, {
      name: 'leather', dur: 1.6, size, color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0, p: { grain, stitches: Math.round(stitches) },
    });
    fx.shape(closingSplit, {
      name: 'crack', dur: 1.6, size, color: 'secondary', color2: 'accent', color3: 'core',
      glow: 0.12, p: { gap, bend, reach, front, heat: Math.sqrt(fx.intensity) },
    });
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6;
      fx.sprites({
        name: 'flecks', sprite: 'spark', at: 0.16 + (0.16 + 0.68 * t) * sealTime,
        count: (Math.round(count * (i + 1) / 6) - Math.round(count * i / 6)) * fx.intensity,
        from: { shape: 'point', at: [0, 2.1 * t - 1.05] }, dir: 0, spread: Math.PI * 2,
        life: [0.18, 0.34], speed: [1.6, 3.9], drag: 5, gravity: -1.2,
        size: [0.052, 0.092], aspect: [1.3, 2.7], sizeOver: fall(0.14),
        color: ['core', 'accent', 'primary'], glow: 0.75,
      });
    }
    fx.sound('heal', { at: 0.08, pitch: 0.8, volume: 0.55 });
    fx.sound('sparkle', { at: 0.14 + sealTime * 0.88, pitch: 1.3, volume: 0.38 });
  },
});
