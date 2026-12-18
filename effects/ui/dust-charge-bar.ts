import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { dustChargeCells, dustChargeTrack } from '../../shapes/dust-charge-bar.ts';

function draw(fx: Fx, calm: boolean) {
  const { width, height, steps, chargeTime, grains, grainSize, drift, spread } = fx.p as Record<'width' | 'height' | 'steps' | 'chargeTime' | 'grains' | 'grainSize' | 'drift' | 'spread', number>;
  const k = Math.sqrt(fx.intensity);
  const w = width * k / 2;
  const h = height * k / 2;
  const ratio = w / h;
  const dur = fx.duration;
  const ready = chargeTime / dur;
  const open = keys([0, 0], [0.065, 1], [0.83, 1], [0.91, 0.52], [0.965, 0]);
  const progress = (u: number) => {
    const t = Math.min(1, Math.max(0, (u - 0.04) / (ready - 0.04)));
    return t * (0.65 + t * (1.45 - 1.1 * t));
  };
  const shine = keys([0, 0], [ready, 0], [ready + 0.03, calm ? 0.12 : 0.55], [ready + 0.11, 0]);
  const size = [w, (u: number) => h * open(u)] as const;
  fx.shape(dustChargeTrack, {
    name: 'track', dur, size: [w * 1.2, u => h * 1.2 * open(u)], color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: { ratio },
  });
  fx.shape(dustChargeCells, {
    name: 'charge', dur, size, color: 'primary', color2: 'accent', color3: 'core', glow: 0.26,
    p: { ratio, progress, steps: Math.round(steps), shine },
  });

  // A travelling contact rides the slant of the cells, independent of wind on the grit.
  const contactEnd = ready + 0.09;
  fx.ribbon({
    name: 'contact', dur: dur * contactEnd, segments: 4, taper: () => 1, glow: 0.45, color: ['accent', 'core', 'accent'],
    path: (s, u) => {
      const t = u * contactEnd;
      const y = (s - 0.5) * 1.64;
      return [(2 * progress(t) - 1) * (w - 0.86 * h) + y * h * 0.36, y * h * open(t)];
    },
    width: u => h * open(u * contactEnd) * (0.19 + 0.24 * shine(u * contactEnd)) * Math.min(1, (1 - u) * 14),
  });

  // Overlapping veils: slow fines occupy more height; nearer grit crosses the face faster.
  const breeze = drift * k * (calm ? 0.25 : 1);
  const dustLife = keys([0, 0], [0.2, 1], [0.62, 0.9], [1, 0]);
  for (const near of [false, true]) {
    const speed = breeze * (near ? 1 : 0.6);
    const r = grainSize * k * (near ? 1.3 : 0.82) * (1 + fx.look.edge * (near ? 0.95 : 0.48));
    const density = fx.look.theme.pixel > 0 ? 0.5 : 1;
    fx.sprites({
      name: near ? 'grit' : 'dust', sprite: near ? 'puff' : 'mote',
      count: grains * density * fx.intensity * (near ? 0.42 : 1),
      at: near ? 0.19 : 0, emit: near ? 1.1 : 1.04, life: near ? [0.72, 0.85] : [0.65, 1.04],
      from: { shape: 'box', w: width * k * 0.85, h: spread * k * (near ? 0.7 : 1), at: [-0.42 * speed, 0] },
      dir: 0, spread: 0.48, speed: [speed * 0.62, speed * 1.25], gravity: (near ? 0.34 : -0.21) * k,
      wobble: { amp: (calm ? 0.018 : 0.09) * k, freq: 1.1 },
      size: [r * 0.64, r * 1.32], sizeOver: dustLife, spin: [-1.8, 1.8],
      color: near ? ['secondary', 'accent', 'secondary'] : ['primary', 'core', 'accent'],
      glow: near ? 0 : 0.3, alpha: near ? 0.72 : 0.94,
    });
  }
  fx.sound('charge', { volume: 0.42 });
  fx.sound('pop', { at: chargeTime, pitch: 1.35, volume: 0.36 });
  fx.signal('ready', chargeTime);
}

export default defineEffect({
  id: 'ui.dust-charge-bar',
  title: 'Charging bar behind drifting dust',
  category: 'ui',
  use: 'Centre this on an ability slot or above a tool as it charges through blowing dust, then listen for ready.',
  find: {
    en: ['charging bar behind drifting dust', 'dusty charge meter', 'power gauge filling under blowing grit', 'segmented loading bar with motes'],
    zh: ['浮尘后的蓄力条', '沙尘飘过充能进度条', '带尘埃的能量槽', '分段加载条'],
  },
  events: ['ui.ready'],
  timing: 'once', duration: 2.2, extent: 2.65, extentMax: 3.65,
  kind: 'hud', objects: ['track'],
  params: {
    width: { default: 4.6, min: 3.3, max: 5.8, about: 'Length of the meter between its terminals.' },
    height: { default: 0.84, min: 0.56, max: 1.12, about: 'Height of the bevel and charge cells together.' },
    steps: { default: 10, min: 5, max: 16, about: 'Number of slanted cells in the gauge.' },
    chargeTime: { default: 1.53, min: 0.88, max: 1.76, about: 'Seconds until the last cell lights and the ready cue sounds.' },
    grains: { default: 98, min: 40, max: 160, about: 'Number of fine dust grains, with extra coarse flecks in front.' },
    grainSize: { default: 0.085, min: 0.055, max: 0.13, about: 'Radius of the drifting flecks.' },
    drift: { default: 0.88, min: 0.32, max: 1.45, about: 'Speed of dust travelling across the gauge.' },
    spread: { default: 1.75, min: 0.95, max: 2.45, about: 'Vertical span of the drifting dust sheet.' },
  },
  variants: {
    sandstorm: {
      about: 'A broad amber meter under a fast, dense veil of sand.',
      colors: ['#ffab38', '#813523', '#ffe588'], params: { grains: 155, drift: 1.4, width: 5.5, grainSize: 0.11 },
    },
    quickLoad: {
      about: 'A short five-cell gauge for a quick reload with sparse grit.',
      colors: ['#9dff91', '#147f69', '#ffed73'], params: { steps: 5, width: 3.4, grains: 48, chargeTime: 0.91 }, speed: 1.45,
    },
    moonDust: {
      about: 'A slim violet gauge with slow drifting fines for a long channel.',
      colors: ['#ba90ff', '#514396', '#65eaff'], params: { height: 0.61, steps: 14, drift: 0.4, spread: 2.3, chargeTime: 1.74 },
      parts: { grit: { off: true } }, speed: 0.78,
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
