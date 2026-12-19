import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { quiverGlass, quiverPearls, quiverRay } from '../../shapes/light-shivering-mirrors.ts';

type Controls = 'height' | 'gap' | 'tremor' | 'rate' | 'rim' | 'band' | 'count' | 'radius';

function mirrors(calm: boolean) {
  return function build(fx: Fx) {
    const { height, gap, tremor, rate, rim, band, count, radius } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, TAU);
    const drift = (u: number) => (calm ? 0.012 : 0.075) * Math.sin(TAU * u + phase);
    const lamps = { count: Math.round(count), radius, spread: 0.325 };
    const close = { size: keys([0, 1], [0.24, 0.89], [0.72, 0], [1, 0]) };
    const cycles = Math.round(rate);
    for (const side of [-1, 0, 1]) {
      const offset = fx.rand.range(0, TAU);
      const w = k * (side === 0 ? 0.87 : 0.76);
      const shake = (u: number) => {
        const t = TAU * u;
        if (calm) return tremor * 0.06 * Math.sin(t + offset);
        // Two close frequencies beat against one another, producing short rattles and rests.
        const buzz = 0.7 * Math.sin(cycles * t + offset) + 0.3 * Math.sin((cycles + 3) * t + phase);
        return tremor * buzz * (0.7 + 0.3 * Math.cos(2 * t + side));
      };
      const pos = (u: number): [number, number] => [k * (side * gap + 0.064 * shake(u)),
        k * (side === 0 ? 0.42 : 0.12) + w * 0.06 * shake(u)];
      const rot = (u: number) => -0.095 * side + 0.082 * shake(u);
      const shift = (u: number) => (calm ? 0.05 : 0.32) * Math.sin(TAU * u + phase + side * 0.87) - 0.24 * shake(u);
      const pose = { pos, rot, size: [w, w * (height + 0.14)] as const, close };
      const face = { height, rim, shift };
      fx.shape(quiverGlass, { ...pose, name: 'mirrors', color: 'secondary', color2: 'primary', color3: 'accent',
        p: face, glow: 0 });
      fx.shape(quiverRay, { ...pose, name: 'gleam', color: 'primary', color2: 'accent',
        color3: fx.recoloured('gleam') ? 'core' : 'light',
        p: { ...face, band, shine: u => 0.66 + (calm ? 0.04 : 0.32) * Math.cos(2 * TAU * u + phase + side * 1.7) },
        glow: 0.48 });
      fx.shape(quiverPearls, { ...pose, name: 'reflections', color: 'accent', color2: 'primary', color3: 'core',
        p: { ...lamps, mirror: -1, aspect: height + 0.14, rise: u => -0.42 * height + 0.1 * shake(u),
          drift: u => drift(u) - 0.056 * shake(u) }, glow: 0.38 });
    }
    // The larger foreground source stays still when the mounts vibrate. Each virtual copy reverses its taper.
    fx.shape(quiverPearls, { name: 'beads', size: [1.56 * k, 0.72 * k], pos: [0, -k * (height * 0.84 + 0.33)],
      color: 'accent', color2: 'primary', color3: 'core', p: { ...lamps, aspect: 0.72 / 1.56, drift },
      glow: 0.48, close });
    fx.sound('shield', { volume: 0.23 });
  };
}

export default defineEffect({
  id: 'light.shivering-mirrors', category: 'light', title: 'Shivering mirrors reflecting light',
  use: 'Place at the centre of a magic mirror puzzle to make three panes shudder and scatter moving glints.',
  find: {
    en: ['shivering mirrors reflecting light', 'trembling mirror reflections', 'shaking glass catching light', 'vibrating mirrors', 'mirror triptych'],
    zh: ['颤动的镜子反光', '抖动的镜面', '三面镜子反射光线', '镜面闪光'],
  },
  events: ['shield.on', 'buff.defense'], kind: 'glow', objects: ['mirrors'], elemental: true,
  timing: 'loop', duration: 3, release: 0.45, extent: 2.55, extentMax: 3.05,
  params: {
    height: { default: 1.58, min: 1.14, max: 2.05, about: 'Height of each cut pane relative to its width.' },
    gap: { default: 1.68, min: 1.56, max: 2.02, about: 'Distance from the centre mirror to each wing.' },
    tremor: { default: 1, min: 0.12, max: 1.48, about: 'Strength of the jitter in the glass and its reflected light.' },
    rate: { default: 13, min: 6, max: 17, about: 'Number of short vibrations in one light sweep.' },
    rim: { default: 0.115, min: 0.072, max: 0.165, about: 'Thickness of the polished bevel around each mirror.' },
    band: { default: 0.112, min: 0.035, max: 0.21, about: 'Breadth of the slanting light reflected by the glass.' },
    count: { default: 2, min: 1, max: 4, about: 'Number of bright beads in front and in each reflection.' },
    radius: { default: 0.114, min: 0.085, max: 0.17, about: 'Size of the brightest bead and its reflected copies.' },
  },
  variants: {
    brightBeads: { about: 'Three steady mirrors repeat a curved row of glowing golden beads.',
      colors: ['#68c7ef', '#353579', '#ffbd39', '#fff8d6'], params: { count: 4, radius: 0.166, band: 0.042, tremor: 0.16, rate: 6 } },
    cathedral: { about: 'Tall narrow mirrors catch a broad violet shaft in a slow shudder.',
      colors: ['#b091ff', '#41236d', '#ffacd3'], speed: 0.72, params: { height: 2.04, gap: 1.94, rim: 0.08, band: 0.2, count: 1 } },
    rattle: { about: 'Short thick-framed mirrors vibrate hard around a single white light.',
      params: { height: 1.17, tremor: 1.45, rate: 16, count: 1, radius: 0.16, rim: 0.16, band: 0.07 } },
  },
  build: mirrors(false), reduced: mirrors(true),
});
