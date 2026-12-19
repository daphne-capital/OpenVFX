import { defineEffect, keys } from '../../core/index.ts';

const tau = 2 * Math.PI;
const life = 2.4;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

export default defineEffect({
  id: 'ambient.stair-dust-coil',
  title: 'Dust ribbon coiling up stairs',
  category: 'ambient',
  use: 'Place at the middle of a staircase when a passing draft carries loose dust up the steps to the right.',
  find: {
    en: ['dust ribbon coiling up stairs', 'dust curling up a staircase', 'swirls of grit on steps', 'stairwell draft'],
    zh: ['沿楼梯盘旋上升的尘带', '台阶上的尘土旋涡', '楼梯间的穿堂风', '拾级而上的扬尘'],
  },
  events: ['footstep', 'dash'],
  timing: 'once', duration: life, extent: 2.6, extentMax: 3.45,
  kind: 'vapour', objects: ['stairs'], elemental: true,
  params: {
    steps: { default: 5, min: 3, max: 6, about: 'Number of treads and revolutions in the climb.' },
    run: { default: 0.76, min: 0.58, max: 0.92, about: 'Horizontal length of one tread.' },
    rise: { default: 0.61, min: 0.46, max: 0.74, about: 'Vertical distance between successive treads.' },
    curl: { default: 0.43, min: 0.3, max: 0.54, about: 'Sideways roll of the dust around the rising draft.' },
    width: { default: 0.14, min: 0.08, max: 0.22, about: 'Thickness of the dusty band.' },
    travel: { default: 1.6, min: 1.18, max: 1.78, about: 'Seconds for the gust to reach the landing.' },
    grains: { default: 14, min: 5, max: 26, about: 'Loose grains swept from each step.' },
    scatter: { default: 1.3, min: 0.62, max: 2.1, about: 'Speed of the grit thrown off the coil.' },
  },
  variants: {
    attic: { about: 'A narrow, slow curl in the dust on steep attic stairs.', params: { run: 0.6, rise: 0.74, travel: 1.78, width: 0.09, grains: 8 } },
    sandstorm: { about: 'A thick ochre gust scours the treads and flings sand over the edges.', colors: ['#d79547', '#855431', '#ffdf9c'], params: { width: 0.21, grains: 26, scatter: 2, travel: 1.24 } },
    porch: { about: 'Three broad, shallow steps catch a quick skipping breeze.', params: { steps: 3, run: 0.92, rise: 0.46, curl: 0.36, travel: 1.2 }, speed: 1.25 },
  },
  build(fx) {
    const { steps, run, rise, curl, width, travel, grains, scatter } = fx.p as Record<
      'steps' | 'run' | 'rise' | 'curl' | 'width' | 'travel' | 'grains' | 'scatter', number>;
    const n = Math.round(steps);
    const calm = fx.reduced;
    const weight = width * Math.sqrt(fx.intensity) * (fx.look.theme.pixel > 0 ? 1.7 : 1.42);
    const phase = tau * fx.rand.next();
    const flat = fx.look.solid > 0;
    const speed = scatter * (calm ? 0.32 : 1);
    for (let i = 0; i < n; i++) {
      const stairLife = life * (0.91 - (calm ? 0 : 0.22 * (1 - i / (n - 1))));
      const stepWidth = (u: number) => smooth(u * stairLife / 0.3) * smooth((1 - u) * stairLife / 0.37);
      const x = (i - n / 2) * run;
      const y = (i - n / 2) * rise;
      fx.ribbon({
        name: 'stairs', dur: stairLife, segments: 2, path: s => [x + run * (s * 1.16 - 0.08), y],
        width: u => 0.24 * rise * stepWidth(u), taper: () => 1, color: 'secondary', glow: 0,
      });
      if (i + 1 < n) fx.ribbon({
        name: 'stairs', dur: stairLife, segments: 2, path: s => [x + run, y + rise * s],
        width: u => 0.16 * run * stepWidth(u), taper: () => 1, color: ['secondary', 'primary'], glow: 0,
      });
      fx.ribbon({
        name: 'stairs', dur: stairLife, segments: 2, path: s => [x + run * (s * 0.86 - 0.08), y + rise * 0.09],
        width: u => 0.095 * rise * stepWidth(u), taper: s => 1 - s * s, color: 'accent', glow: 0,
      });
    }

    // Project one turn per tread. The low side of each turn brushes the middle of the step.
    const track = (t: number, offset: number): [number, number] => {
      const angle = t * tau;
      const r = curl * (1 + 0.09 * Math.sin(3.7 * t + phase)) + offset;
      return [run * (t - n / 2) + r * Math.sin(angle),
        rise * (t - n / 2 + 0.24) + r * 0.63 * Math.cos(angle)];
    };
    const ribbonLife = life * 0.95;
    const envelope = (u: number) => smooth(u * 5.7) * smooth((1 - u) * 3.8);
    for (let j = 0; j < 3; j++) {
      const offset = [0, -0.66, 0.85][j]! * weight;
      fx.ribbon({
        name: j === 0 ? 'ribbon' : 'wisps', dur: ribbonLife, segments: n * 24,
        path: (s, u) => {
          const front = calm ? 1 : clamp((u * ribbonLife - 0.03 * j) / travel);
          const back = calm ? 0 : smooth((u * ribbonLife - travel * 0.4) / (ribbonLife - travel * 0.4));
          const t = n * (back + (front - back) * s);
          return track(t, offset * (1 + 0.23 * Math.cos(t * 9 + phase)));
        },
        width: u => weight * (j === 0 ? 1 : 0.32) * envelope(u),
        taper: s => Math.sin(Math.PI * s) ** 0.55 * (0.8 + 0.2 * Math.cos(32 * s + phase + j)),
        color: j === 0 ? ['secondary', 'primary', 'primary', 'accent'] : j === 1 ? 'accent' : 'primary',
        alpha: flat ? 1 : j === 0 ? 0.82 : 0.52, glow: 0.06,
      });
    }

    for (let i = 0; i < n; i++) {
      const at = travel * (i + 0.43) / n;
      const point = track(i + 0.5, 0);
      const crest = track(i + 0.91, 0);
      if (!calm) fx.sprites({
        name: 'grit', at: travel * (i + 0.84) / n, emit: 0.07,
        count: grains * 0.65 * fx.intensity, sprite: 'mote',
        from: { shape: 'disc', at: crest, r: curl * 0.44 }, life: [0.22, 0.43],
        dir: 0.28, spread: 2.3, speed: [0.24 * speed, 0.81 * speed], gravity: 1.8, drag: 1.7,
        size: [0.029, 0.066], sizeOver: keys([0, 0.25], [0.26, 1], [1, 0]),
        color: ['accent', 'primary', 'secondary'], glow: 0.12,
      });
      fx.sprites({
        name: 'powder', at, emit: 0.11, count: 6 * fx.intensity, sprite: 'puff',
        from: { shape: 'disc', r: 0.32 * curl, at: point }, life: [0.31, 0.58],
        dir: Math.PI * 0.81, spread: 1.8, speed: [0.14 * speed, 0.48 * speed], gravity: -1.2, drag: 1.5,
        size: [width * 0.49, width * 1.32], sizeOver: keys([0, 0.2], [0.34, 1], [1, 0]),
        color: ['accent', 'primary', 'secondary'], alpha: flat ? 0.69 : 0.5, glow: 0,
      });
      fx.sprites({
        name: 'grit', at, emit: 0.1, count: grains * fx.intensity, sprite: 'mote',
        from: { shape: 'disc', r: curl * 0.55, at: point }, life: [0.28, 0.57],
        dir: 1.15, spread: 3.9, speed: [speed * 0.44, speed * 1.25], gravity: 2.9, drag: 1.9,
        size: [0.035, 0.075], sizeOver: keys([0, 0.45], [0.22, 1], [1, 0]),
        color: ['core', 'accent', 'primary'], glow: 0.15,
      });
    }
    fx.sound('rise', { at: 0.04, volume: 0.32, pitch: 0.76 });
  },
});
