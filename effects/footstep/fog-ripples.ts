import { defineEffect, ease, keys, ramp, TAU } from '../../core/index.ts';
import { rollingMist, stepTread } from '../../shapes/fog-ripples.ts';

export default defineEffect({
  id: 'footstep.fog-ripples',
  title: 'Footsteps rippling through fog',
  category: 'footstep',
  use: 'Place at the first footfall of an unseen walker moving along +x to part the ground fog in three widening wakes.',
  find: {
    en: ['foggy steps rippling', 'footsteps rippling through fog', 'ghostly tracks in mist', 'walking through low clouds', 'mist rings around footprints'],
    zh: ['雾中脚步涟漪', '脚印荡开薄雾', '幽灵足迹', '踏雾而行', '脚下雾环'],
  },
  events: ['footstep'], elemental: true, kind: 'rings', objects: [],
  timing: 'once', duration: 1.61, center: [0.82, 0.16], extent: 2, extentMax: 2.9,
  params: {
    stride: { default: 0.82, min: 0.57, max: 1.08, about: 'Forward distance between successive prints.' },
    stance: { default: 0.32, min: 0.14, max: 0.58, about: 'Crosswise gap between the left and right tracks.' },
    beat: { default: 0.29, min: 0.19, max: 0.35, about: 'Seconds between the three ground contacts.' },
    radius: { default: 1.07, min: 0.73, max: 1.4, about: 'Reach of the bank pushed out by each step.' },
    depth: { default: 0.68, min: 0.48, max: 0.94, about: 'Front to back proportion of the wakes.' },
    bank: { default: 0.16, min: 0.09, max: 0.21, about: 'Thickness of the rolling mist relative to its reach.' },
    width: { default: 0.048, min: 0.029, max: 0.078, about: 'Width of the luminous ripple behind the fog.' },
    sole: { default: 0.33, min: 0.23, max: 0.42, about: 'Half length of each boot impression.' },
    wisps: { default: 8, min: 3, max: 15, about: 'Loose curls of mist shed at each heel.' },
  },
  variants: {
    tiptoe: { about: 'Tiny prints disturb narrow wisps on a quick stealthy crossing.', speed: 1.16,
      params: { radius: 0.76, sole: 0.23, bank: 0.1, stride: 0.63, stance: 0.18, wisps: 4 } },
    marsh: { about: 'Slow heavy boots push dense green banks across a marsh.', speed: 0.85,
      colors: ['#66c6ad', '#285478', '#d6eca9', '#fffada'], params: { depth: 0.53, bank: 0.21, beat: 0.35, sole: 0.41, wisps: 14 } },
    phantom: { about: 'Wide violet echoes pass through the mist without leaving a solid print.',
      colors: ['#ad8afa', '#5551af', '#7eeafa', '#e9faff'], parts: { prints: { off: true } },
      params: { radius: 1.36, stride: 1.04, depth: 0.87, width: 0.064, wisps: 5 } },
  },
  build(fx) {
    const { stride, stance, beat, radius, depth, bank, width, sole, wisps } = fx.p as Record<
      'stride' | 'stance' | 'beat' | 'radius' | 'depth' | 'bank' | 'width' | 'sole' | 'wisps', number>;
    const k = Math.sqrt(fx.intensity);
    const soft = fx.look.edge > 0.2;
    const calm = fx.reduced;
    for (let i = 0; i < 3; i++) {
      const at = i * beat;
      const side = i === 1 ? 1 : -1;
      const x = i * stride;
      const y = i === 1 ? stance : 0;
      const reach = radius * k * fx.rand.range(0.96, 1.02) * (calm ? 0.76 : 1);
      const phase = fx.rand.range(0, 13);
      const turn = side * fx.rand.range(0.09, 0.24);
      fx.shape(rollingMist, {
        name: 'mist', space: 'ground', at, dur: 0.9, pos: [x, y], size: [reach, reach * depth],
        color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.12,
        alpha: soft ? keys([0, 0.44], [0.19, 1], [0.6, 0.93], [1, 0]) : 1,
        p: { radius: ramp(calm ? 0.48 : 0.24, 0.79, ease.outCubic), bank, phase,
          erosion: keys([0, 0.19], [0.29, 0], [0.6, 0.26], [0.94, 1.25], [1, 1.55]) },
      });

      // The inside of each advancing bank peels into two offset, tapered crests.
      for (let j = 0; j < 2; j++) {
        const start = phase + j * Math.PI;
        const advance = ramp(calm ? 0.36 : 0.21, j ? 0.49 : 0.64, ease.out);
        fx.ribbon({
          name: 'ripples', space: 'ground', at: at + 0.036 + j * 0.065, dur: 0.7,
          path(s, u) {
            const angle = start + s * 5.18 + side * u * (calm ? 0.03 : 0.36);
            const r = reach * advance(u) * (1 + 0.026 * Math.sin(angle * 5 + phase));
            return [x + r * Math.cos(angle), y + r * depth * Math.sin(angle)];
          },
          width: keys([0, 0], [0.16, width * k * 1.45], [0.5, width * k], [0.97, 0]),
          taper: s => Math.sin(Math.PI * s) ** 0.55,
          color: ['primary', 'accent', 'core', 'accent'], glow: 0.42,
          alpha: soft ? keys([0, 0.36], [0.2, 0.98], [0.62, 0.68], [1, 0]) : 1,
        });
      }
      const drift = (calm ? 0.42 : 1) * reach;
      fx.sprites({
        name: 'wisps', sprite: 'puff', at: at + 0.035, space: 'ground', count: wisps * fx.intensity,
        from: { shape: 'ring', at: [x - sole * 0.34, y], r: 0.14 * reach }, emit: 0.075,
        speed: [0.78 * drift, 1.82 * drift], drag: 2.9, gravity: -0.35 * drift, life: [0.42, 0.69],
        size: [bank * reach * 0.52, bank * reach], rot: [0, TAU], spin: [-1.7, 1.7],
        sizeOver: keys([0, 0.24], [0.36, soft ? 1.7 : 0.49], [0.62, soft ? 1.4 : 0.38], [1, 0]),
        color: ['secondary', 'primary', 'accent'], alphaOver: soft ? keys([0, 0.15], [0.3, 0.45], [1, 0]) : 1,
      });
      fx.shape(stepTread, {
        name: 'prints', space: 'ground', at, dur: 0.64, pos: [x, y], rot: turn,
        size: [sole * k, sole * k * 0.64], color: 'accent', color2: 'core', glow: 0.16,
        alpha: soft ? keys([0, 0.78], [0.14, 1], [0.55, 0.78], [1, 0]) : 1,
        p: { side, wear: keys([0, 0.09], [0.1, 0], [0.54, 0.01], [0.95, 0.35]) },
      });
      fx.sound('pop', { at, pitch: 0.59 + side * 0.035, volume: 0.14 });
    }
  },
});
