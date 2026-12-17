import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { mooncap, sporeVeil, sporeLight } from '../../shapes/mushroom-mist.ts';

type GroveParam = 'height' | 'breadth' | 'spacing' | 'lift' | 'density' | 'lights' | 'radius' | 'spark';

function grove(fx: Fx<GroveParam>, calm: boolean) {
  const p = fx.p;
  const start = fx.rand.next() * TAU;
  const phase = (u: number) => start + (calm ? 0 : u * TAU);
  const close = { size: keys([0, 1], [0.48, 0.32], [0.69, 0]) };
  const energy = Math.sqrt(fx.intensity);
  function fog(front: boolean) {
    fx.shape(sporeVeil, {
      name: front ? 'wisps' : 'mist', dur: fx.duration,
      size: [front ? 1.85 : 2.28, front ? 0.53 : 0.97],
      pos: [0, p.height * (front ? 0.82 : 1.42) + p.lift],
      color: front ? 'accent' : 'primary', color2: 'secondary', color3: 'accent',
      p: {
        phase: u => front ? -phase(u)+1 : phase(u),
        depth: p.density * (front ? 0.52 : 1),
      },
      glow: 0.5, close: { size: keys([0, 1], [0.46, 0.56], [0.78, 0]) },
    });
  }
  fog(false);
  for (const [x, scale, lean] of [[0, 1, -0.055], [0.87, 0.71, 0.13], [-0.96, 0.57, -0.12], [0.34, 0.37, 0.11]] as const) {
    const h = p.height * scale;
    fx.shape(mooncap, {
      name: 'mushrooms', dur: fx.duration, size: [1.14 * scale, h],
      pos: [x * p.spacing, 0.78*h], color: 'primary', color2: 'secondary', color3: 'accent',
      p: { breadth: p.breadth, lean, gleam: u => 0.8+0.18*Math.sin(phase(u)*2+4*x) },
      glow: 0.16, close,
    });
  }
  fog(true);
  const count = Math.min(10, Math.max(2, Math.round(p.lights * energy)));
  for (let i = 0; i < count; i++) {
    const a = i*TAU/count;
    const angle = (u: number) => phase(u)+a;
    fx.shape(sporeLight, {
      name: 'lights', dur: fx.duration,
      pos: u => [p.radius*Math.cos(angle(u)), p.height*1.22+0.48*Math.sin(angle(u))+0.15*Math.sin(a*3)],
      size: u => p.spark * (1.25 + 0.4 * energy) * (1-0.28*Math.sin(angle(u))),
      color: 'accent', color2: fx.recoloured('lights', true) ? 'primary' : 'core', glow: 1,
      close: { size: keys([0, 1], [0.39, 0]) },
    });
  }
  fx.sound('whoosh', { loop: true, volume: 0.12, pitch: 0.68 });
}

export default defineEffect({
  id: 'ambient.mushroom-mist',
  title: 'Glowing mist over mushrooms',
  category: 'ambient',
  use: 'Place at the base of a glowing mushroom patch in a cave or enchanted forest.',
  find: {
    en: ['glowing mist over mushrooms', 'bioluminescent fungi', 'toadstool fog', 'circling fairy lights'],
    zh: ['蘑菇上方的发光薄雾', '发光菌群', '蘑菇环绕光点'],
  },
  events: ['weather.fog', 'ambient.dust'],
  timing: 'loop', duration: 6, release: 0.75,
  extent: 2.32, extentMax: 2.5, center: [0, 1.1],
  elemental: true, kind: 'vapour', objects: ['mushrooms'],
  params: {
    height: { default: 1.1, min: 0.85, max: 1.35, about: 'Height scale of the mushrooms and their lights.' },
    breadth: { default: 1, min: 0.75, max: 1.15, about: 'Width of the spotted caps.' },
    spacing: { default: 1, min: 0.8, max: 1.28, about: 'Spacing between mushroom stems.' },
    lift: { default: 0.32, min: 0.1, max: 0.54, about: 'Height of the mist above the caps.' },
    density: { default: 1, min: 0.4, max: 1.35, about: 'Thickness of the mist banks.' },
    lights: { default: 6, min: 3, max: 10, about: 'Number of lights circling the cluster.' },
    radius: { default: 1.48, min: 1, max: 1.83, about: 'Horizontal reach of the orbit.' },
    spark: { default: 0.16, min: 0.09, max: 0.22, about: 'Size of each orbiting light.' },
  },
  variants: {
    circlingLights: {
      about: 'Bright golden lights circle the mushrooms in clear air for a fairy gathering.',
      colors: ['#54dbce', '#503991', '#ffe471'], speed: 1.45,
      params: { lights: 10, spark: 0.2 }, parts: { mist: { off: true }, wisps: { off: true } },
    },
    poison: {
      about: 'Thick green fumes hang low over broad caps to warn of poison.',
      colors: ['#85dc59', '#274768', '#ffeb52'], params: { breadth: 1.13, density: 1.35, lift: 0.1 },
    },
    frost: {
      about: 'A slow veil of silver mist hangs over tall blue mushrooms in frozen caves.',
      colors: ['#58ccff', '#4347ad', '#ceffff'], speed: 0.65, params: { height: 1.3, breadth: 0.82, lights: 4 },
    },
  },
  build(fx) { grove(fx, false); },
  reduced(fx) { grove(fx, true); },
});
