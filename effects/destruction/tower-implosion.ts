import { defineEffect, ease, fall } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';
import { towerCourse } from '../../shapes/tower-course.ts';

const phase = (t: number, start: number, span: number) => ease.smooth(Math.max(0, Math.min(1, (t - start) / span)));

export default defineEffect({
  id: 'destruction.tower-implosion',
  title: 'Stone towers imploding inward',
  category: 'destruction',
  use: 'Place at ground level between two gate towers as a siege brings their cracked walls down into the gateway.',
  find: {
    en: ['cracking stone towers implode inward', 'castle turrets folding together', 'gatehouse implosion', 'masonry buckling toward the centre', 'inward fortress collapse'],
    zh: ['石塔开裂向内坍塌', '城堡双塔内爆', '城门楼倒塌', '石墙向中心折断'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.3, center: [0, 1.48], extent: 2.18, extentMax: 2.65,
  kind: 'debris', objects: ['towers'],
  params: {
    height: { default: 3.42, min: 2.65, max: 3.9, about: 'Height of the battlements above the gateway.' },
    spacing: { default: 1.33, min: 1.04, max: 1.64, about: 'Distance from the gateway centre to either tower axis.' },
    width: { default: 0.7, min: 0.52, max: 0.89, about: 'Half width of the stepped plinth and crown.' },
    fracture: { default: 0.065, min: 0.033, max: 0.12, about: 'Width of the fault through the dressed stone.' },
    warning: { default: 0.48, min: 0.32, max: 0.65, about: 'Seconds for the split to climb up to the battlements.' },
    fold: { default: 1.16, min: 0.8, max: 1.48, about: 'Angle in radians the broken crowns turn into the gap.' },
    chips: { default: 13, min: 5, max: 25, about: 'Number of fragments drawn in from each broken wall.' },
    cloud: { default: 0.83, min: 0.5, max: 1.05, about: 'Radius of the dust bank where the two towers meet.' },
  },
  variants: {
    sandstone: { about: 'Broad sandstone guard towers buckle slowly into a thick bank of dust.', colors: ['#e5ad72', '#814539', '#ffdc94'], speed: 0.82, params: { width: 0.88, height: 2.83, cloud: 1.05, warning: 0.62 } },
    frostKeep: { about: 'Tall slender ice turrets snap shut with a flurry of splinters.', colors: ['#8ccffe', '#3852a1', '#d9fffa'], speed: 1.22, params: { height: 3.83, width: 0.53, fold: 1.45, warning: 0.33, chips: 24 } },
    rift: { about: 'A wide violet rift pulls the two walls together without a dust cloud.', colors: ['#a076dc', '#46396f', '#fc71b1'], parts: { impactSmoke: { off: true } }, params: { fracture: 0.118, spacing: 1.63, chips: 8 } },
  },
  build(fx) {
    const { height, spacing, width, fracture, warning, fold, chips, cloud } = fx.p as Record<'height' | 'spacing' | 'width' | 'fracture' | 'warning' | 'fold' | 'chips' | 'cloud', number>;
    const calm = fx.reduced;
    const slam = warning + 0.72;
    const power = Math.sqrt(fx.intensity);
    const turn = fold * (calm ? 0.52 : 1);
    for (const side of [-1, 1]) {
      const lag = fx.rand.range(0, 0.062);
      const unit = height * fx.rand.range(0.95, 1.02) / 3;
      const start = warning + lag;
      for (let tier = 0; tier < 3; tier++) {
        const grain = fx.rand.range(0, 11);
        const dur = start + 0.98 - tier * 0.046;
        // Upper sections swing first. Once the crowns touch, the two feet shear inward as well.
        const lean = (u: number) => phase(u * dur, start - 0.075 * tier, 0.76);
        const crush = (u: number) => phase(u * dur, start + 0.32 - tier * 0.045, 0.61);
        const size = (u: number) => 1 - phase(u * dur, start + 0.49 - 0.045 * tier, 0.48);
        const travel = (u: number) => Math.min(1.2, (u * dur - lag) * 3 / warning - tier);
        // Retain a soft-edge gutter around the rotating blocks even as they break into small pieces.
        const margin = (u: number) => 1.2 + 0.85 * crush(u);
        const joint = {
          dur,
          pos: (u: number): [number, number] => {
            const hinge = lean(u) * (0.07 + 0.35 * tier);
            const sink = crush(u);
            const x = spacing * (1 - hinge) * (1 - 0.87 * sink);
            const y = (tier + 0.5) * unit * (1 - 0.36 * hinge) * (1 - 0.92 * sink);
            return [side * x, y];
          },
          rot: (u: number) => side * turn * (0.21 + 0.395 * tier) * lean(u),
          size: [(u: number) => margin(u) * width * size(u), (u: number) => margin(u) * unit * 0.51 * size(u)] as const,
        };
        const stone = { side, tier, grain, travel, margin, vein: fracture, split: (u: number) => fracture * 2.3 * lean(u) };
        fx.shape(towerCourse, { name: 'towers', ...joint, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: stone });
      }
      fx.sprites({ name: 'rubble', at: start + 0.18, emit: 0.19, count: chips * fx.intensity,
        from: { shape: 'line', from: [side * spacing * 0.79, unit * 0.78], to: [side * spacing * 0.56, unit * 1.92] },
        sprite: 'shard', dir: side < 0 ? 0 : Math.PI, spread: 0.56, speed: [spacing * 1.55, spacing * 2.8],
        life: [0.32, 0.54], gravity: 6.8, drag: 1.8, spin: calm ? [-2, 2] : [-8, 8],
        size: [0.047 * power, 0.109 * power], aspect: [1.1, 1.8], sizeOver: fall(0.54),
        color: ['accent', 'primary', 'secondary'], glow: 0 });
    }
    // Two low wakes follow the feet inward, then a taller dust bank boils up between them.
    for (const side of [-1, 1, 0]) {
      const r = cloud * (side === 0 ? 1.02 : 0.79);
      const swell = (u: number) => r * (0.28 + 0.94 * ease.outCubic(u));
      fx.shape(billow, { name: 'impactSmoke', at: slam - (side === 0 ? 0.15 : 0.29), dur: side === 0 ? 1.02 : 0.9,
        pos: u => [side * cloud * (0.78 - 0.35 * ease.out(u)), 0.19 + r * (side === 0 ? 0.59 : 0.29) * u],
        size: [swell, u => swell(u) * (side === 0 ? 0.78 : 0.57)], color: 'secondary', color2: 'primary', color3: 'accent',
        p: { age: u => u, light: u => 1.3 * (1 - u) }, alpha: u => 0.88 * phase(u, 0, 0.19) * (1 - phase(u, 0.46, 0.52)), glow: 0 });
    }
    fx.sprites({ name: 'rubble', at: slam - 0.12, emit: 0.15, count: chips * 1.4 * fx.intensity,
      from: { shape: 'box', w: 1.18 * cloud, h: 0.18, at: [0, 0.19] },
      sprite: 'shard', dir: Math.PI / 2, spread: 2.14, speed: [0.62, calm ? 1.2 : 1.85],
      life: [0.36, 0.56], gravity: 4.1, drag: 1.7, spin: [-4, 4], size: [0.064 * power, 0.143 * power],
      aspect: [1, 1.48], sizeOver: fall(0.45), color: ['primary', 'secondary', 'accent'], glow: 0 });
    fx.sound('hit', { at: 0.07, pitch: 1.34, volume: 0.38 });
    fx.sound('hit', { at: slam, pitch: 0.58, volume: 0.95 });
    fx.feel({ at: slam, shake: 0.28, hitstop: 32 });
  },
});
