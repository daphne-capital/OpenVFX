import { defineEffect } from '../../core/index.ts';

const close = { size: (u: number) => Math.max(0, 1 - u * 2.8) ** 2 };
const bead = (u: number) => Math.min(1, u * 14, (1 - u) * 8);

export default defineEffect({
  id: 'ambient.sunlit-fountain',
  title: 'Sunlit fountain',
  category: 'ambient',
  use: 'Place at a fountain nozzle for a continuous fan of water with sunlight glancing off individual drops.',
  find: {
    en: ['fountain droplets flickering in sunlight', 'sparkling water jets', 'sun glints on fountain spray', 'garden fountain', 'backlit water beads'],
    zh: ['阳光下闪烁的喷泉水滴', '喷泉水花', '水珠反光', '花园喷泉', '逆光水雾'],
  },
  events: [],
  kind: 'spray', objects: [], elemental: true,
  timing: 'loop', duration: 2, release: 0.6,
  center: [0, 0.86], extent: 2.16, extentMax: 2.85,
  params: {
    height: { default: 2.05, min: 1.35, max: 2.65, about: 'Height of the tallest stream above the nozzle.' },
    spread: { default: 1.3, min: 0.65, max: 1.95, about: 'Distance the outer drops travel out to either side.' },
    rate: { default: 90, min: 42, max: 142, about: 'Number of water beads sprayed each second.' },
    radius: { default: 0.064, min: 0.042, max: 0.09, about: 'Half width of a full sized bead.' },
    glint: { default: 0.16, min: 0.09, max: 0.25, about: 'Reach of the rays on a sunlit drop.' },
    sparkle: { default: 2.2, min: 1, max: 3.5, about: 'Number of sunlight catches during a drop’s flight.' },
    jetWidth: { default: 0.085, min: 0.05, max: 0.14, about: 'Thickness of the rising jet before it breaks up.' },
  },
  variants: {
    courtyard: { about: 'Low, wide fans of large beads for a shallow courtyard pool.', params: { height: 1.4, spread: 1.85, radius: 0.08, rate: 64 }, speed: 0.82 },
    spire: { about: 'A narrow silver plume for a tall single nozzle.', params: { height: 2.55, spread: 0.7, jetWidth: 0.115, glint: 0.1 }, colors: ['#79dcff', '#397cc4', '#e5fbff'] },
    goldenHour: { about: 'Slow copper spray with long flashes of gold at sunset.', colors: ['#ffaf56', '#db665b', '#ffe799', '#fff8db'], params: { sparkle: 1.3, glint: 0.24, rate: 56 }, speed: 0.75 },
  },
  build(fx) {
    const { height, spread, rate, radius, glint, sparkle, jetWidth } = fx.p;
    const flat = fx.look.solid > 0;
    const r = radius * (flat ? 0.72 : 1.15);
    const up = Math.PI / 2;
    // Each stream has a one-second flight. Solve launch velocity and gravity
    // together so changing the fan width doesn't move the landing plane.
    for (const lane of [-1, -0.48, 0, 0.48, 1]) {
      const vy = 4 * height * (1 - 0.39 * Math.abs(lane));
      const vx = lane * spread;
      const v = Math.hypot(vx, vy);
      const arc = { dir: Math.atan2(vy, vx), gravity: 2 * vy, spread: 0.042 * spread,
        life: 1, close };
      fx.sprites({
        ...arc, name: 'droplets', sprite: 'mote', rate: 0.2 * rate * fx.intensity,
        speed: [v * 0.976, v * 1.006], size: [r * 0.7, r * 1.12],
        sizeOver: u => bead(u) * (0.9 + 0.38 * u),
        velocityStretch: { amount: 0.12, max: 1.9 }, color: ['secondary', 'primary', 'accent', 'primary', 'primary'], glow: 0.32,
      });
      fx.sprites({
        ...arc, name: 'sunlight', sprite: 'flare', rate: 0.052 * rate * fx.intensity,
        speed: [v * 0.975, v], size: [glint * 0.8, glint * 1.45], rot: 0.17,
        color: ['primary', 'core', 'core', 'accent'], glow: 0.95,
        sizeOver: u => {
          const angle = (u - 0.5) * sparkle + 0.39 * lane;
          const glancing = Math.max(0, Math.cos(2 * Math.PI * angle));
          return bead(u) * (0.15 + 0.85 * glancing ** 4);
        },
      });
    }
    fx.sprites({
      name: 'jet', sprite: 'spark', rate: 0.63 * rate * fx.intensity, life: 0.25,
      dir: up, spread: 0.12 * spread, speed: [3.3 * height, 4 * height], gravity: 8 * height,
      size: [jetWidth * 0.55, jetWidth], aspect: [2.2, 3.5],
      sizeOver: u => Math.min(1, 0.24 + 5 * u) * (1 - u ** 2) * 0.9,
      color: ['secondary', 'primary', 'core'], glow: 0.22, close,
    });
    fx.sound('rain', { loop: true });
  },
  reduced(fx) {
    const { height, spread, rate, radius, glint, jetWidth } = fx.p;
    for (const lane of [-1, 0, 1]) {
      const vy = 1.65 * height * (1 - Math.abs(lane) * 0.3);
      const vx = lane * spread * 0.45;
      fx.sprites({
        name: 'droplets', sprite: 'mote', rate: rate * fx.intensity / 4, life: 2,
        dir: Math.atan2(vy, vx), spread: 0.06, speed: Math.hypot(vx, vy), gravity: vy,
        size: [radius, radius * 1.22], sizeOver: bead, close,
        color: ['secondary', 'primary', 'accent', 'primary', 'secondary'], glow: 0.3,
      });
    }
    fx.sprites({ name: 'jet', sprite: 'spark', life: 0.5, rate: 0.35 * rate * fx.intensity,
      dir: Math.PI / 2, spread: 0.06, speed: 1.65 * height, gravity: 1.65 * height,
      size: jetWidth, aspect: 3, color: ['secondary', 'primary'], sizeOver: bead, close });
    fx.sprites({ name: 'sunlight', sprite: 'flare', life: 2, rate: 0.1 * rate * fx.intensity,
      dir: Math.PI / 2, spread: 0.15 * spread, speed: 1.65 * height, gravity: 1.65 * height,
      size: glint, sizeOver: u => Math.sin(Math.PI * u) ** 6, color: 'core', close });
    fx.sound('rain', { loop: true });
  },
});
