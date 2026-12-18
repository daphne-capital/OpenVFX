import { defineEffect, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'weather.steaming-downpour',
  title: 'Steaming downpour',
  category: 'weather',
  use: 'Place at ground level where a downpour strikes hot dust and sends twisting plumes of steam back through the rain.',
  find: {
    en: ['heavy rain steaming on dust', 'downpour on hot dirt', 'steam rising from rain soaked ground', 'rain kicking up dust', 'steaming desert rain'],
    zh: ['大雨落在尘土上蒸汽升腾', '暴雨浇在滚烫的地面', '雨打尘土', '沙地冒水汽'],
  },
  events: ['weather.rain', 'weather.storm'],
  timing: 'loop', duration: 2, release: 0.7,
  extent: 3.25, extentMax: 4.05, center: [0, 2.05],
  kind: 'drops', objects: [],
  params: {
    span: { default: 4.7, min: 3, max: 5.7, about: 'Width of the strip of hot ground struck by rain.' },
    rate: { default: 148, min: 76, max: 215, about: 'Number of rain streaks crossing the strip each second.' },
    length: { default: 5.4, min: 3, max: 7, about: 'Length of the streaks relative to their thickness.' },
    slant: { default: 0.13, min: -0.22, max: 0.22, about: 'Sideways travel per unit of fall, negative for rain driving left.' },
    steamHeight: { default: 1.65, min: 0.9, max: 2.4, about: 'Height where the last curls of steam disappear.' },
    curl: { default: 0.17, min: 0.06, max: 0.28, about: 'How far the steam snakes sideways on its way up.' },
    dustSize: { default: 0.27, min: 0.16, max: 0.37, about: 'Size of the low rolling puffs of disturbed dust.' },
    spray: { default: 2.1, min: 1.2, max: 3.1, about: 'Launch speed of the bouncing grit and splash beads.' },
  },
  variants: {
    redClay: { about: 'Cool blue rain churns a thick bank of red clay dust on a dry track.',
      colors: ['#77c6ff', '#a4462e', '#f19a54', '#fff2cf'], params: { dustSize: 0.37, steamHeight: 1.1, spray: 2.9 } },
    cloudburst: { about: 'Long slanting sheets of rain batter a wide stretch of ground.',
      params: { rate: 215, slant: -0.22, length: 6.7, span: 5.6, curl: 0.09 }, speed: 1.15 },
    hotSpring: { about: 'Tall milky steam swirls through a lighter shower over a narrow vent.',
      colors: ['#5ecacb', '#38828e', '#addbd1', '#ebfffd'], params: { span: 3.2, rate: 82, steamHeight: 2.4, curl: 0.27, dustSize: 0.19 }, speed: 0.78 },
  },
  build(fx) {
    const { span, rate, length, slant, steamHeight, curl, dustSize, spray } = fx.p as Record<
      'span' | 'rate' | 'length' | 'slant' | 'steamHeight' | 'curl' | 'dustSize' | 'spray', number>;
    const flat = fx.look.solid > 0;
    const k = fx.intensity;
    const ground = { shape: 'line' as const, from: [-span / 2, 0] as [number, number], to: [span / 2, 0] as [number, number] };
    const snap = { size: keys([0, 1], [0.3, 0], [1, 0]) };
    const disperse = { size: keys([0, 1], [0.25, 0.8], [0.83, 0], [1, 0]) };
    // Aim the two curtains at the same strip despite their different fall times.
    for (const near of [false, true]) {
      const height = near ? 4.35 : 4.1;
      const life = near ? 0.4 : 0.5;
      const vx = height * slant / life;
      const vy = height / life - 4 * life;
      const start = -height * slant;
      const width = fx.look.theme.pixel > 0 ? 0.031 : flat ? 0.052 : 0.071;
      fx.sprites({ name: near ? 'rain' : 'farRain', sprite: 'spark', rate: rate * k * (near ? 0.55 : 0.45), life,
        from: { shape: 'line', from: [start - span / 2, height], to: [start + span / 2, height] },
        dir: Math.atan2(-vy, vx), spread: 0, speed: Math.hypot(vx, vy), gravity: 8,
        size: [width * (near ? 0.85 : 0.6), width * (near ? 1.35 : 0.92)], aspect: [length * 0.72, length * 1.25],
        color: near ? ['primary', 'core', 'primary'] : 'secondary', glow: near ? 0.36 : 0.09,
        sizeOver: keys([0, 0], [0.09, 1], [0.94, 1], [1, 0]), close: snap });
    }
    // Broken, rising folds: the tip lags the foot and the wave travels up the band.
    for (let i = 0; i < 6; i++) {
      const x = ((i + fx.rand.range(0.08, 0.92)) / 6 - 0.5) * span;
      const h = steamHeight * fx.rand.range(0.52, 1.08);
      const phase = fx.rand.range(0, Math.PI * 2);
      const turn = i % 2 ? -1 : 1;
      fx.ribbon({ name: 'steam', dur: 2, color: ['accent', 'core', 'primary'],
        path: (s, u) => {
          const wave = phase + u * Math.PI * 2;
          const drift = turn * curl * (Math.sin(s * 8 - wave) + 0.45 * Math.sin(s * 11 - wave * 2));
          return [x + drift * s + slant * s * h, 0.04 + s * h * (0.86 + 0.14 * Math.sin(wave))];
        },
        width: u => (flat ? 0.18 : 0.23) * (1 + 0.36 * Math.sin(phase + u * Math.PI * 2)),
        taper: s => Math.sin(Math.PI * s) * (1.35 - s), alpha: flat ? 1 : 0.72, glow: 0.15,
        close: { size: disperse.size, alpha: keys([0, 1], [0.35, 0.9], [0.8, 0], [1, 0]) } });
    }
    fx.sprites({ name: 'steam', sprite: 'puff', from: ground, rate: 23 * k, life: [0.7, 1],
      speed: [0.1, 0.33], dir: Math.PI / 2, spread: 0.7, gravity: -2 * steamHeight,
      size: [0.12, 0.28], sizeOver: keys([0, 0], [0.38, 1], [0.72, 0.83], [1, 0]),
      color: ['accent', 'core', 'primary'], alpha: flat ? 0.6 : 0.4, glow: 0.12, close: disperse });
    fx.sprites({ name: 'dust', sprite: 'puff', from: ground, rate: 46 * k, life: [0.29, 0.5],
      speed: [0.38, 1.1], dir: Math.PI / 2, spread: 1.35, gravity: 1.7,
      size: [dustSize * 0.8, dustSize * (flat ? 1 : 1.45)], aspect: [1.1, 1.6], rot: [-0.3, 0.3],
      sizeOver: keys([0, 0.08], [0.31, 1], [0.65, 0.86], [1, 0]),
      color: ['secondary', 'accent', 'secondary'], alpha: flat ? 0.84 : 0.72, close: disperse });
    fx.sprites({ name: 'spatter', sprite: 'mote', from: ground, rate: 92 * k, life: [0.17, 0.25],
      speed: [spray * 0.7, spray], dir: Math.PI / 2, spread: 1.05, gravity: spray * 6.4,
      size: [0.032, 0.066], sizeOver: keys([0, 0.5], [0.2, 1], [0.74, 0.75], [1, 0]),
      color: ['core', 'primary', 'accent'], glow: 0.27, close: snap });
    fx.sound('rain', { loop: true, volume: 0.65 });
  },
});
