import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { sunkenBronzeBell } from '../../shapes/sunken-bronze-bell.ts';

type BellFx = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];
const duration = 2.2;

function toll(fx: BellFx, calm: boolean) {
  const { size, swing, tempo, flare, radius, width, depth, bubbles, grit, buoyancy } = fx.p as Record<'size' | 'swing' | 'tempo' | 'flare' | 'radius' | 'width' | 'depth' | 'bubbles' | 'grit' | 'buoyancy', number>;
  const k = Math.sqrt(fx.intensity);
  const arm = k * size;
  const angle = (t: number) => swing * (calm ? 0.18 : 1) * Math.sin(8.5 * t * tempo) * Math.exp(-1.52 * t);
  const strikes = [0.18, 0.55, 0.92].map(t => t / tempo);
  const swell = keys([0, 0.1], [0.07, 1.04], [0.14, 1], [0.69, 1], [0.77, 0.97], [0.9, 0.42], [0.96, 0]);
  const naturalMetal = !fx.recoloured('bell');

  // Separate the back of each ellipse from its near crest so the casting sits in the water.
  function waves(front: boolean) {
    for (const [i, at] of strikes.entries()) {
      const centre = arm * 0.92 * Math.sin(angle(at));
      const reach = radius * k * (1 - 0.105 * i) * (calm ? 0.78 : 1);
      const dur = Math.min(1.24 - i * 0.084, duration - at - 0.12);
      fx.ribbon({
        name: 'ripples', at, dur, segments: 32,
        path(s, u) {
          const a = Math.PI * (s + (front ? 1 : 0));
          const r = (0.22 * arm + (reach - 0.22 * arm) * ease.out(u));
          const drift = r * (1 + 0.018 * Math.sin(5 * a + 7 * u + i));
          return [centre * (1 - u) + drift * Math.cos(a), -0.42 * arm + depth * drift * Math.sin(a)];
        },
        width: u => width * k * (1 - 0.1 * i) * Math.min(1, 12 * u) * (1 - u * u),
        taper: s => 0.78 + 0.22 * Math.cos(6 * Math.PI * s),
        color: front ? ['secondary', 'accent', 'core', 'accent', 'secondary'] : ['secondary', 'primary', 'secondary'],
        glow: 0.32,
      });
    }
  }
  waves(false);
  fx.shape(sunkenBronzeBell, {
    name: 'bell', dur: duration, size: u => arm * swell(u),
    color: naturalMetal ? 'gold' : 'primary', color2: 'secondary', color3: naturalMetal ? 'core' : 'accent', glow: 0,
    p: {
      swing: u => angle(u * duration), flare,
      lag: u => -0.45 * angle(u * duration - 0.09 / tempo),
      glint: u => Math.abs(angle(u * duration)) / swing,
    },
  });
  waves(true);
  for (const [i, at] of strikes.entries()) {
    const sign = i === 1 ? -1 : 1;
    const theta = angle(at);
    const x = arm * (0.96 * Math.sin(theta) + sign * 0.46 * Math.cos(theta));
    const y = arm * (0.55 - 0.96 * Math.cos(theta) + sign * 0.46 * Math.sin(theta));
    const life = Math.min(0.88, duration - at - 0.24);
    fx.sprites({
      name: 'bubbles', at, emit: 0.14, sprite: 'mote', from: { shape: 'point', at: [x, y] },
      count: bubbles * fx.intensity * (1 - 0.2 * i), life: [0.62 * life, life],
      gravity: -buoyancy, speed: [0.35, 1.12], dir: i === 1 ? Math.PI : 0, spread: 0.72,
      size: [0.063 * k, 0.14 * k], sizeOver: keys([0, 0.4], [0.23, 1], [0.75, 0.93], [1, 0]),
      color: ['secondary', 'primary', 'core'], glow: 0.45,
    });
    // Grains break free across the lip rather than leaving as one pellet.
    const grains = Math.round(grit * fx.intensity * (1 - i * 0.18));
    for (let j = 0; j < 3; j++) {
      const rim = sign * (0.44 - j * 0.32);
      const ox = arm * (0.96 * Math.sin(theta) + rim * Math.cos(theta));
      const oy = arm * (0.55 - 0.96 * Math.cos(theta) + rim * Math.sin(theta));
      fx.sprites({
        name: 'grit', at: at + j * 0.033, emit: 0.1, sprite: 'shard', from: { shape: 'point', at: [ox, oy] },
        count: Math.floor((grains + 2 - j) / 3), life: [0.44, 0.74],
        gravity: 5.3, dir: sign * (1 - j) > 0 ? 0 : Math.PI, spread: 1.6, speed: [0.18, 1.05],
        size: [0.046 * k, 0.089 * k], sizeOver: fall(0.38), aspect: [1, 1.65],
        color: fx.recoloured('grit') ? 'primary' : 'gold', glow: 0,
      });
    }
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { at, pitch: 0.64 + 0.06 * i, volume: 0.79 - 0.24 * i });
  }
}

export default defineEffect({
  id: 'ambient.sunken-bronze-bell',
  title: 'Underwater bronze bell ripple',
  category: 'ambient',
  use: 'Play at the centre of a submerged bell when it tolls, sending out rings of water and releasing trapped air.',
  find: {
    en: ['underwater bronze bell ripple', 'sunken temple bell', 'submerged bell toll', 'bubbles and pressure waves'],
    zh: ['水下铜钟涟漪', '沉没的寺钟', '水底钟声', '气泡波纹'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 2.12, extentMax: 2.65,
  kind: 'rings', objects: ['bell'],
  params: {
    size: { default: 1.31, min: 1, max: 1.5, about: 'Size of the casting and distance from its eye to the lip.' },
    swing: { default: 0.34, min: 0.1, max: 0.58, about: 'Angle in radians of the initial pull on the bell.' },
    tempo: { default: 1, min: 0.82, max: 1.32, about: 'Rate of the three tolls and their ripples.' },
    flare: { default: 1, min: 0.58, max: 1.23, about: 'How widely the bronze skirt flares at the mouth.' },
    radius: { default: 2, min: 1.44, max: 2.52, about: 'Reach of the first pressure wave in water.' },
    width: { default: 0.119, min: 0.066, max: 0.18, about: 'Thickness of a newly formed ripple crest.' },
    depth: { default: 0.32, min: 0.2, max: 0.54, about: 'Vertical depth of the water ellipses viewed from above.' },
    bubbles: { default: 9, min: 3, max: 18, about: 'Air bubbles escaping on the first stroke.' },
    grit: { default: 4, min: 2, max: 19, about: 'Grains of sediment dislodged by each stroke.' },
    buoyancy: { default: 4.65, min: 2.8, max: 5.6, about: 'Upward acceleration of the escaping bubbles.' },
  },
  variants: {
    gritShower: {
      about: 'A dry bronze bell swings hard and sheds a shower of grit from its rim.',
      params: { swing: 0.58, grit: 19, tempo: 1.13, flare: 1.2 },
      parts: { ripples: { off: true }, bubbles: { off: true }, bell: { colors: ['#cf853d', '#7c482a', '#ffe598'] }, grit: { colors: '#bd8c54' } },
    },
    deepEcho: {
      about: 'A slow verdigris bell sends wide turquoise rings across a flooded cavern.',
      colors: ['#48dbbb', '#216392', '#bbfff6'], params: { swing: 0.15, radius: 2.49, depth: 0.5, tempo: 0.84, width: 0.16 },
    },
    silverChime: {
      about: 'A small silver chime releases quick, narrow ripples and a flurry of bubbles.',
      params: { size: 1, tempo: 1.31, radius: 1.55, width: 0.075, bubbles: 17 },
      parts: { bell: { colors: ['#b1d5ff', '#577eb3', '#faffff'] }, grit: { off: true } },
    },
  },
  build(fx) { toll(fx, false); },
  reduced(fx) { toll(fx, true); },
});
