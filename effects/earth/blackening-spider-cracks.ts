import { defineEffect } from '../../core/index.ts';
import { splitSlate } from '../../shapes/split-slate.ts';

export default defineEffect({
  id: 'earth.blackening-spider-cracks',
  title: 'Spider cracks turning stone black',
  category: 'earth',
  use: 'Place at the center of a cursed paving stone as spider cracks open and the stone blackens along each fork.',
  find: {
    en: ['spider cracks turning stone black', 'blackening stone', 'cursed ground cracks', 'branching fractures', 'corruption spreading through slate'],
    zh: ['蛛网裂纹使石头变黑', '石板开裂', '诅咒地面', '黑色裂痕蔓延', '岩石腐化'],
  },
  events: ['hit.heavy'],
  kind: 'branch',
  objects: ['stone'],
  timing: 'once',
  duration: 1.65,
  extent: 2.2,
  extentMax: 3,
  params: {
    radius: { default: 2.15, min: 1.3, max: 2.95, about: 'Half span of the fracture field in ground units.' },
    branches: { default: 7, min: 4, max: 11, about: 'Number of primary fissures radiating from the strike.' },
    width: { default: 0.026, min: 0.014, max: 0.045, about: 'Opening of the central fissures relative to the stone.' },
    roughness: { default: 0.085, min: 0.025, max: 0.15, about: 'How far fractures deflect around grains of rock.' },
    spread: { default: 0.62, min: 0.34, max: 0.91, about: 'Seconds for the main fractures to reach the edge.' },
    stain: { default: 1.18, min: 0.62, max: 1.52, about: 'Reach of the black stain as it seeps away from the cracks.' },
    chips: { default: 13, min: 4, max: 26, about: 'Number of stone splinters dislodged at the first split.' },
  },
  variants: {
    hairline: { about: 'A tight web of fine splits leaves the outer stone untouched.', params: { branches: 11, width: 0.014, stain: 0.72, chips: 5 }, scale: 0.8 },
    fault: { about: 'Four deep faults quickly cut a large slab into quarters.', params: { branches: 4, width: 0.045, spread: 0.36, roughness: 0.14, chips: 24 }, scale: 1.15 },
    blight: { about: 'A slow violet blight takes over the entire stone.', speed: 0.75, params: { spread: 0.89, stain: 1.52 }, parts: { stain: { colors: ['#341747', '#0c071a', '#ac6acd'] } } },
  },
  build(fx) {
    const { radius, branches, width, roughness, spread, stain, chips } = fx.p as Record<'radius' | 'branches' | 'width' | 'roughness' | 'spread' | 'stain' | 'chips', number>;
    const salt = fx.rand.range(1, 15);
    const rot = fx.rand.range(-0.14, 0.14);
    const size = radius * Math.sqrt(fx.intensity);
    const dur = 1.56;
    const slab = {
      space: 'ground' as const, dur, rot, glow: 0,
      size: (u: number) => {
        const exit = Math.max(0, (u - 0.69) / 0.31);
        return size * (1 - Math.pow(Math.max(0, 1 - u * 10), 3)) * (1 - exit * exit * (3 - 2 * exit));
      },
    };
    const pattern = { rays: Math.round(branches), jag: roughness, gap: width, salt };
    fx.shape(splitSlate, {
      ...slab, name: 'stone', color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...pattern, pass: 0, tone: fx.recoloured('stone') ? 0 : 1 },
    });
    fx.shape(splitSlate, {
      ...slab, name: 'stain', color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...pattern, pass: 1, tone: fx.recoloured('stain') ? 0 : 1,
        soak: u => stain * Math.min(1, (u*dur - 0.16) / (spread*0.65 + 0.48)) },
    });
    fx.shape(splitSlate, {
      ...slab, name: 'fractures', color: 'accent', color2: 'secondary', color3: 'core',
      p: { ...pattern, pass: 2, tone: fx.recoloured('fractures') ? 0 : 1,
        front: u => 1.21 * (1 - Math.pow(1 - Math.min(1, Math.max(0, u*dur - 0.08) / spread), 1.5)) },
    });
    fx.sprites({
      name: 'splinters', sprite: 'shard', count: chips * fx.intensity, at: 0.1, emit: 0.15,
      from: { shape: 'disc', r: size*0.16 }, life: [0.22, 0.49], speed: [1.6, 4.4], drag: 3, gravity: 5,
      size: [0.045, 0.092], aspect: [1.1, 1.85], sizeOver: u => 1-u*u, color: ['core', 'accent', 'secondary'], glow: 0,
    });
    fx.feel({ shake: 0.09 });
    fx.sound('hit', { at: 0.1, volume: 0.65 });
  },
});
