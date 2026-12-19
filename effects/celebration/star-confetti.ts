import { defineEffect } from '../../core/index.ts';

export default defineEffect({
  id: 'celebration.star-confetti',
  title: 'Star confetti',
  category: 'celebration',
  use: 'Play at the centre of a victory banner to shower it with tumbling paper stars.',
  find: {
    en: ['confetti in the shape of stars', 'star confetti', 'star-shaped confetti', 'falling paper stars', 'fluttering star cutouts'],
    zh: ['星形彩纸', '五角星彩纸雨', '飘落的纸星星', '星星礼花'],
  },
  events: ['victory', 'levelup'],
  timing: 'once', duration: 2.6, extent: 2.7, extentMax: 3.6,
  kind: 'debris', objects: [],
  params: {
    count: { default: 30, min: 15, max: 48, about: 'Number of paper stars in the shower.' },
    radius: { default: 0.32, min: 0.23, max: 0.42, about: 'Tip radius of the nearest stars.' },
    spread: { default: 1.9, min: 1, max: 2.45, about: 'Half width of the curtain of confetti.' },
    flutter: { default: 0.9, min: 0.4, max: 1.6, about: 'How often the paper turns over per second.' },
    sway: { default: 0.22, min: 0.05, max: 0.34, about: 'Sideways drift as a star rocks in the air.' },
    weight: { default: 5, min: 3.8, max: 5.8, about: 'Downward acceleration of the cutouts.' },
    release: { default: 0.58, min: 0.22, max: 0.72, about: 'Seconds over which each handful scatters.' },
  },
  variants: {
    tickerTape: { about: 'A crowded curtain of tiny bright stars for a parade.', params: { count: 48, radius: 0.23, spread: 2.4, release: 0.72 }, colors: ['#ff4585', '#26acff', '#ffdc40'] },
    foldedGold: { about: 'Large slow gold stars drift over a prize.', params: { count: 18, radius: 0.42, flutter: 0.55, sway: 0.28 }, speed: 0.8, colors: ['#ffb52c', '#ed7425', '#ffe578'] },
    cascade: { about: 'A narrow, quick spill of stars for a streak bonus.', params: { spread: 1, weight: 5.8, release: 0.3, flutter: 1.5 }, speed: 1.3 },
  },
  build(fx) {
    const { count, radius, spread, flutter, sway, weight, release } = fx.p as Record<
      'count' | 'radius' | 'spread' | 'flutter' | 'sway' | 'weight' | 'release', number>;
    const calm = fx.reduced;
    const phase = fx.rand.range(0, Math.PI * 2);
    const drift = sway * (calm ? 0.2 : 1);
    const gravity = weight * (calm ? 0.32 : 1);
    for (const [name, color, scale, delay, share] of [
      ['farStars', 'secondary', 0.61, 0, 0.4],
      ['paperStars', 'primary', 0.82, 0.08, 0.33],
      ['nearStars', 'accent', 1, 0.15, 0.27],
    ] as const) {
      const amount = Math.max(1, Math.round(count * share * fx.intensity));
      fx.sim({
        name,
        init(rng) {
          return Array.from({ length: amount }, (_, i) => ({
            birth: delay + ((i * 0.279 + rng.next() * 0.36) % 1) * release, life: rng.range(1.42, 1.72),
            x: spread * (2 * ((i * 0.618034 + phase + 1 + delay * 2.25 + rng.range(-0.04, 0.04)) % 1) - 1),
            y: (calm ? 0.56 : 1.54) + rng.range(-0.43, 0.43), vx: 0, vy: 0,
            angle: rng.range(0, Math.PI * 2), spin: rng.range(-2.3, 2.3) * (calm ? 0.12 : 1),
            size: radius * scale * rng.range(0.81, 1.07), phase: rng.range(0, Math.PI * 2),
            roll: flutter * Math.PI * rng.range(0.75, 1.25) * (calm ? 0.14 : 1),
          }));
        },
        step(stars, dt, t, _rng, io) {
          for (const s of stars) {
            const age = t - s.birth;
            if (age >= 0 && age <= s.life) {
              const lift = Math.sin(s.phase + s.roll * age);
              s.vx += (io.wind - 1.65 * s.vx) * dt;
              s.vy -= (gravity * io.gravity + (1.42 - lift * 0.4) * s.vy) * dt;
              s.x += (s.vx + drift * s.roll * lift) * dt;
              s.y += s.vy * dt;
              if (io.floor && s.y < io.floor.y) {
                s.y = io.floor.y;
                s.vy = Math.abs(s.vy) * io.floor.bounce;
                s.vx *= 1 - io.floor.friction;
              }
            }
          }
        },
        draw(stars, pen, t, io) {
          const n = Math.round(stars.length * io.density);
          for (let i = 0; i < n; ++i) {
            const s = stars[i]!;
            const age = t - s.birth;
            if (age > 0 && age < s.life) {
              const r = s.size * Math.min(1, age * 8, (s.life - age) * 2.6);
              const tilt = Math.sin(s.phase + s.roll * age);
              const face = calm ? 0.95 : 1 - 0.83 * tilt ** 6;
              // Five kite folds share the centre. Project each axis as the paper tips away.
              for (let j = 0; j < 5; ++j) {
                const a = s.angle + s.spin * age + j * (Math.PI * 2 / 5);
                const x = Math.cos(a) * face, y = Math.sin(a);
                const length = Math.hypot(x, y);
                const width = 0.42 * face / length;
                pen.mark({ sprite: 'diamond', color, x: s.x + 0.24 * r * x, y: s.y + 0.24 * r * y,
                  rot: Math.atan2(y, x), size: r * width, aspect: 0.84 * length / width, glow: 0 });
              }
            }
          }
        },
      });
    }
    fx.sound('pop', { volume: 0.38, pitch: 1.24 });
    fx.sound('sparkle', { at: 0.22, volume: 0.2 });
  },
});
