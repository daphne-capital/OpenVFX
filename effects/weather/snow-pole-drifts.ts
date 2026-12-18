import { defineEffect, keys } from '../../core/index.ts';

const turn = 2 * Math.PI;
const settle = {
  size: keys([0, 1], [0.26, 0.78], [0.72, 0], [1, 0]),
  alpha: keys([0, 1], [0.43, 1], [0.72, 0], [1, 0]),
};
const pointed = (s: number) => Math.sin(Math.PI * s) ** 0.64;

function drifts(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return fx => {
    const { span, height, spacing, crest, depth, speed, flakes, grain } = fx.p as Record<
      'span' | 'height' | 'spacing' | 'crest' | 'depth' | 'speed' | 'flakes' | 'grain', number>;
    const phase = fx.rand.range(0, 1) * turn;
    const strength = Math.sqrt(fx.intensity);
    const size = Math.min(1.3, strength);
    const flat = fx.look.solid > 0;
    const travel = (u: number) => calm ? 0.22 * Math.sin(turn * u) : turn * u;

    // Two trains of wind-packed snow straddle the marker line. A steep lee face
    // and a long windward slope keep the peaks pointing downwind.
    function bank(near: boolean) {
      const reach = span * (near ? 1 : 0.92);
      const level = near ? -0.4 : 0.025;
      const thickness = depth * (near ? 1 : 0.74) * size;
      const wave = (s: number, u: number) => {
        const a = turn * s * (near ? 1.95 : 2.45) - travel(u) * (near ? 2 : 1) + phase + (near ? 0 : 2);
        const scallop = 0.09 * Math.sin(4 * a + s * 7) + 0.055 * Math.cos(7 * a - s * 9);
        const ridge = Math.sin(a - 0.39 * Math.cos(a)) + 0.19 * Math.sin(2 * a + 0.6) + scallop;
        return level + (0.33 - s) * 0.32 + pointed(s) * crest * (near ? 1 : 0.73) * ridge;
      };
      fx.ribbon({
        name: near ? 'drift' : 'farDrift', color: near ? ['primary', 'core', 'primary'] : ['secondary', 'primary', 'secondary'],
        width: thickness, segments: 64, taper: pointed, glow: 0, close: settle,
        path: (s, u) => [(2 * s - 1) * reach, wave(s, u)],
      });
      fx.ribbon({
        name: 'snowCaps', color: near ? 'core' : 'accent', width: thickness * 0.34,
        segments: 64, taper: pointed, glow: flat ? 0 : 0.12, close: settle,
        path: (s, u) => [(2 * s - 1) * reach, wave(s, u) + thickness * 0.36 * pointed(s)],
      });
    }
    bank(false);
    for (let i = -1; i <= 1; i++) {
      const x = spacing * i;
      const foot = -0.55 - i * 0.17;
      const h = height * (1 + i * 0.14 + 0.05 * (fx.rand.range(0, 1) - 0.5));
      const lean = h * (0.026 + fx.rand.range(0, 1) * 0.032);
      const w = (0.19 + 0.021 * i) * size;
      function stripe(bottom: number, top: number, width: number, color: 'secondary' | 'accent' | 'core') {
        fx.ribbon({
          name: 'poles', color, width: w * width, segments: 2, taper: () => 1, glow: 0, close: settle,
          path: (s, u) => {
            const t = bottom + (top - bottom) * s;
            const flex = (calm ? 0.003 : 0.022) * h * Math.sin(2 * turn * u - i + phase);
            return [x + lean * t + flex * t * t, foot + h * t];
          },
        });
      }
      stripe(0, 1, 1, 'secondary');
      stripe(0.54, 0.68, 1.03, 'core');
      stripe(0.68, 0.82, 1.04, 'accent');
      stripe(0.82, 0.91, 1.03, 'core');
      stripe(0.91, 1.02, 1.32, 'accent');
      // Powder peels off the lee side of each stake just above the snow line.
      fx.sprites({
        name: 'eddies', sprite: 'puff', rate: flakes * 0.23 * fx.intensity, life: [0.31, 0.5],
        from: { shape: 'point', at: [x, foot + 0.61] },
        dir: 0.62, spread: 0.38, speed: [0.28 * speed, 0.58 * speed], gravity: 3.8,
        size: [grain * 1.18, grain * 2.45], sizeOver: keys([0, 0], [0.22, 1], [0.58, 0.72], [1, 0]),
        color: ['primary', 'core', 'accent'], glow: 0, close: { size: u => Math.max(0, 1 - 3 * u) },
      });
    }
    bank(true);

    // Loose spindrift is free to blow away from the shaped banks.
    const velocity = speed * (calm ? 0.23 : 1);
    fx.sprites({
      name: 'powder', sprite: 'mote', rate: flakes * fx.intensity, life: [0.32, 0.5],
      from: { shape: 'line', from: [-span * 0.93, 0.87], to: [span * 0.93 - velocity * 0.5, 0.58] },
      dir: 0, spread: 0.68, speed: [velocity * 0.54, velocity], gravity: calm ? 0.8 : 4.6,
      size: [grain * 0.5, grain], sizeOver: keys([0, 0], [0.16, 1], [0.62, 0.87], [1, 0]),
      color: ['accent', 'core', 'primary'], glow: 0.14, close: { size: u => Math.max(0, 1 - 3 * u) },
    });
    fx.sound('whoosh', { loop: true, volume: 0.18, pitch: 0.72 });
  };
}

export default defineEffect({
  id: 'weather.snow-pole-drifts',
  title: 'Snow waves drifting past poles',
  category: 'weather',
  use: 'Place the origin on a snowbound trail where crosswinds sweep powder past striped route markers.',
  find: {
    en: ['snow waves drifting past poles', 'blowing snow around ski markers', 'spindrift crossing a trail', 'windblown snowbanks', 'snow stakes in a blizzard'],
    zh: ['雪浪掠过标杆', '风吹积雪', '滑雪道标杆', '风卷雪粉', '路标旁的飞雪'],
  },
  events: ['weather.storm'],
  timing: 'loop', duration: 4, release: 0.55,
  extent: 3.45, extentMax: 4.4, center: [0, 0.55],
  kind: 'sweep', objects: ['poles'], elemental: true,
  params: {
    span: { default: 3.2, min: 2.65, max: 4.15, about: 'Half the width of the drifting snow.' },
    height: { default: 2.45, min: 1.85, max: 3.25, about: 'Height of the middle trail marker.' },
    spacing: { default: 1.65, min: 1.05, max: 2.04, about: 'Distance between neighbouring poles.' },
    crest: { default: 0.39, min: 0.16, max: 0.62, about: 'How high each wave rolls above the drift.' },
    depth: { default: 0.72, min: 0.46, max: 1, about: 'Thickness of the moving banks of snow.' },
    speed: { default: 2.6, min: 1.1, max: 3.7, about: 'Crosswind speed of the loose powder.' },
    flakes: { default: 65, min: 24, max: 125, about: 'Number of loose snow grains blown across the trail each second.' },
    grain: { default: 0.067, min: 0.04, max: 0.1, about: 'Radius of the largest airborne flake.' },
  },
  variants: {
    groundFog: { about: 'A low skim of powder moves slowly across widely spaced markers.', speed: 0.65, params: { depth: 0.46, crest: 0.17, spacing: 2, flakes: 28 } },
    whiteout: { about: 'High banks and dense spray almost bury a line of short poles.', params: { height: 1.92, depth: 1, flakes: 125, grain: 0.092, crest: 0.57, speed: 3.6 }, speed: 1.35 },
    twilight: { about: 'Lilac shadows and peach caps catch the last light on a long ridge.', colors: ['#a9c4ef', '#53467e', '#ff906c', '#fff4ee'], params: { span: 4.1, height: 3, spacing: 1.35 } },
  },
  build: drifts(false),
  reduced: drifts(true),
});
