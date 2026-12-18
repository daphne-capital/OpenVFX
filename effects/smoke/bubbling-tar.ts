import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { tarBlister, tarFume, tarSlick } from '../../shapes/smoke-bubbling-tar.ts';

type Params = 'radius' | 'bubbles' | 'bubbleSize' | 'swell' | 'height' | 'curl' | 'width' | 'vents';

function boil(fx: Fx<Params>, calm: boolean): void {
  const { radius, bubbles, bubbleSize, swell, height, curl, width, vents } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const motion = calm ? 0 : 1;
  const dye = (name: string): number => fx.recoloured(name) ? 1 : 0;
  const sink = { size: keys([0, 1], [0.3, 0.86], [0.85, 0]) };
  fx.shape(tarSlick, {
    name: 'pool', space: 'ground', size: [radius*k, 0.4*radius*k], dur: 3,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { motion, dye: dye('pool') }, close: sink,
  });

  // A tall central vent and shorter plumes fed from opposite edges of the slick.
  const n = Math.max(1, Math.round(vents));
  for (let i = 0; i < n; i++) {
    const side = i === 0 ? 0 : (i % 2 ? -1 : 1);
    const h = height*k*[1, 0.68, 0.8, 0.48][i]!;
    const x = side*radius*k*(i === 3 ? 0.66 : i === 1 && n === 4 ? 0.32 : 0.4);
    fx.shape(tarFume, {
      name: 'smoke', dur: 3, pos: [x, h*0.5 - 0.06*k], size: [0.9*k, h*0.5],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { phase: i*2.11, bend: curl, breadth: width*(i === 0 ? 1 : 0.78), dye: dye('smoke'), motion },
      close: { size: keys([0, 1], [0.25, 0.7], [0.69, 0]) },
    });
  }

  // Back vents first so the smaller blisters in front cut into the larger silhouettes.
  const spots = [[-0.27, 0.09, 0.82], [0.42, 0.07, 0.68], [0.04, -0.02, 1.1],
    [-0.55, -0.03, 0.55], [0.32, -0.11, 0.55], [-0.22, -0.15, 0.46], [0.58, -0.05, 0.42]];
  for (let i = 0; i < Math.round(bubbles); i++) {
    const [x, y, r] = spots[i] as [number, number, number];
    fx.shape(tarBlister, {
      name: 'bubbles', dur: 3, pos: [x*radius*k, y*radius*k], size: r*bubbleSize*k,
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { phase: i*0.37, swell, dye: dye('bubbles'), motion },
      close: { size: keys([0, 1], [0.36, 0]) },
    });
  }
  fx.sound('rain', { loop: true, pitch: 0.42, volume: 0.15 });
  fx.sound('pop', { when: 'stop', pitch: 0.55, volume: 0.24 });
}

export default defineEffect({
  id: 'smoke.bubbling-tar',
  title: 'Bubbling tar smoke',
  category: 'smoke',
  use: 'Place at the centre of a tar pit to show black blisters bursting under ribbons of oily smoke.',
  find: {
    en: ['bubbling black tar smoke ribbons', 'boiling pitch pool', 'smoking oil slick', 'tar pit fumes', 'oily black bubbles'],
    zh: ['沥青池冒泡', '黑色焦油烟带', '沸腾的油污', '油池冒烟'],
  },
  events: ['debuff.poison'], kind: 'vapour', objects: [],
  timing: 'loop', duration: 3, release: 0.75,
  center: [0, 1.05], extent: 1.8, extentMax: 2.4,
  params: {
    radius: { default: 1.52, min: 1.1, max: 2, about: 'Half-width of the tar pool and spacing of its vents.' },
    bubbles: { default: 6, min: 3, max: 7, about: 'Number of staggered blisters breaking the surface.' },
    bubbleSize: { default: 0.48, min: 0.32, max: 0.62, about: 'Size of the swelling domes and their ripples.' },
    swell: { default: 0.68, min: 0.45, max: 0.8, about: 'Fraction of each cycle spent swelling before the skin breaks.' },
    height: { default: 2.74, min: 1.7, max: 3.4, about: 'Height reached by the longest smoke ribbon.' },
    curl: { default: 0.43, min: 0.18, max: 0.62, about: 'Sideways bend of the rising folds of smoke.' },
    width: { default: 0.21, min: 0.13, max: 0.29, about: 'Breadth of the smoke as it rolls over itself.' },
    vents: { default: 3, min: 1, max: 4, about: 'Number of smoking vents along the pool.' },
  },
  variants: {
    seep: { about: 'A small slow seep with one narrow thread of smoke.', scale: 0.72, speed: 0.64,
      params: { vents: 1, width: 0.14, bubbles: 3, bubbleSize: 0.36, curl: 0.24 } },
    caustic: { about: 'A wide acid spill spits green fumes from four low vents.', colors: ['#50c834', '#123425', '#d2ff72'],
      params: { radius: 1.95, vents: 4, height: 1.85, swell: 0.47 }, speed: 1.3 },
    hotPitch: { about: 'Copper reflections and thick smoke mark a hot pitch spring.', colors: ['#bc5723', '#310d25', '#ffca71'],
      params: { vents: 2, width: 0.28, height: 3.25, bubbleSize: 0.6, bubbles: 5 } },
  },
  build(fx) { boil(fx, false); },
  reduced(fx) { boil(fx, true); },
});
