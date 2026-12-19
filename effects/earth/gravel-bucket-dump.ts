import { defineEffect } from '../../core/index.ts';
import { gravelHeap, tippingPail } from '../../shapes/gravel-bucket-dump.ts';

interface Chip {
  x: number; y: number; vx: number; vy: number;
  age: number; radius: number; spin: number; angle: number;
  tone: 'primary' | 'secondary' | 'accent';
  hit: number; shape: 'diamond' | 'disc' | 'square'; aspect: number;
}

function smooth(x: number) {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
}

export default defineEffect({
  id: 'earth.gravel-bucket-dump',
  title: 'Bucket dumping gravel',
  category: 'earth',
  use: 'Place at the foot of a new gravel pile when a bucket tips out its load at a building site.',
  find: {
    en: ['bucket dumping dusty gravel pile', 'tip a pail of stones', 'gravel cascading into a heap', 'pour crushed rock', 'dusty rubble spill'],
    zh: ['水桶倾倒碎石', '砂石堆扬尘', '碎石落下成堆', '倒出一桶石子'],
  },
  events: ['item.drop', 'break.stone'],
  timing: 'once', duration: 2.35, center: [0, 1.42], extent: 1.85, extentMax: 2.2,
  kind: 'grains', objects: ['bucket'], elemental: true,
  params: {
    bucket: { default: 1.02, min: 0.78, max: 1.22, about: 'Size of the tipping pail around its pouring lip.' },
    drop: { default: 1.82, min: 1.46, max: 2.09, about: 'Height of the pouring lip above the bare ground.' },
    pour: { default: 0.84, min: 0.58, max: 1.02, about: 'Seconds taken to empty the pail.' },
    count: { default: 94, min: 48, max: 148, about: 'Number of tumbling stones in the load.' },
    grain: { default: 0.073, min: 0.047, max: 0.105, about: 'Stone radius in the stream and texture of the heap.' },
    width: { default: 1.29, min: 0.88, max: 1.59, about: 'Half width of the spread at the base of the pile.' },
    height: { default: 0.83, min: 0.56, max: 1.08, about: 'Final height of the crest.' },
    dust: { default: 0.25, min: 0.13, max: 0.38, about: 'Size of dust puffs breaking from the foot of the pile.' },
  },
  variants: {
    quarry: { about: 'A heavy load of large slate chips raises thick dust.', colors: ['#899bad', '#394462', '#edd3a2'], params: { grain: 0.1, bucket: 1.21, count: 69, dust: 0.37, height: 1.04 } },
    fine: { about: 'Fine golden grit sifts slowly into a broad low bank.', colors: ['#e6a557', '#945432', '#ffeaac'], params: { count: 145, grain: 0.048, pour: 1, height: 0.57, width: 1.57 } },
    garden: { about: 'A small low pail quickly drops a narrow mound of garden pebbles.', speed: 1.2, params: { bucket: 0.8, drop: 1.49, width: 0.92, pour: 0.62, count: 52, dust: 0.14 } },
  },
  build(fx) {
    const { bucket, drop, pour, count, grain, width, height, dust } = fx.p as Record<
      'bucket' | 'drop' | 'pour' | 'count' | 'grain' | 'width' | 'height' | 'dust', number>;
    const calm = fx.reduced;
    const start = 0.34;
    const empty = start + pour;
    const impact = start + Math.sqrt(2 * drop / 24) + 0.012;
    const lip = fx.rand.range(-0.34, -0.24);
    const tilt = (t: number) => (calm ? 1.22 : 0.14) + (calm ? 0.55 : 1.63) * smooth(t / 0.42)
      + 0.28 * smooth((t - start) / pour) - (calm ? 0.38 : 1.26) * smooth((t - empty) / 0.42);
    const heap = (t: number) => Math.sqrt(Math.max(0, Math.min(1, (t - impact) / (pour * 0.84))))
      * (1 - smooth((t - 1.87) / 0.39));
    const duration = fx.duration;
    const pailTime = empty + 0.5;
    const scale = (t: number) => bucket * smooth(t / 0.15) * (1 - smooth((t - empty - 0.18) / 0.3));
    fx.shape(tippingPail, {
      name: 'bucket', dur: pailTime, size: u => scale(u * pailTime),
      pos(u) {
        const t = u * pailTime, a = tilt(t), s = scale(t);
        // Rotate about the near lip so the stream leaves the rim even as the pail rolls over.
        return [lip - s * (0.43 * Math.cos(a) + 0.39 * Math.sin(a)), drop + s * (0.43 * Math.sin(a) - 0.39 * Math.cos(a))];
      },
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { tilt: u => tilt(u * pailTime), load: u => 1 - smooth((u * pailTime - start) / pour) },
    });

    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'dust', sprite: 'puff', count: 20 * fx.intensity, at: impact, emit: pour * 0.82,
        from: { shape: 'disc', at: [side * width * 0.32, 0.14], r: 0.1 },
        life: [0.44, 0.73], dir: side === 1 ? 0.51 : Math.PI - 0.51, spread: 0.86,
        speed: calm ? [0.62, 1.4] : [1.1, 2.55], gravity: -0.9, drag: 2.2,
        size: [dust * 0.48, dust * 1.42], sizeOver: u => smooth(u / 0.28) * (1 - smooth((u - 0.44) / 0.56)),
        color: ['secondary', 'primary', 'accent'], alphaOver: u => 0.74 * (1 - u * u), glow: 0,
      });
    }
    fx.shape(gravelHeap, {
      name: 'pile', dur: duration,
      size: [u => width * heap(u * duration), u => height * 0.625 * heap(u * duration)],
      pos: u => [0, height * 0.506 * heap(u * duration)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { columns: width * 0.51 / grain },
    });

    // Stones bounce off the current slope, lose speed and settle into its texture.
    fx.sim({
      name: 'gravel',
      init: () => ({ stones: [] as Chip[], emitted: 0 }),
      step(state, dt, t, rng, io) {
        const target = Math.round(count * io.intensity * io.density * smooth((t - start) / pour));
        while (state.emitted < target) {
          const radius = grain * rng.range(0.55, 1.36);
          state.stones.push({
            x: lip + rng.range(-0.085, 0.095) * bucket, y: drop + rng.range(-0.04, 0.045),
            vx: rng.range(0.34, 1.36), vy: rng.range(-0.64, 0), angle: rng.angle(),
            spin: rng.range(-9, 9) * (calm ? 0.2 : 1), age: 0, hit: -1, radius,
            shape: (['diamond', 'disc', 'square'] as const)[rng.int(3)]!, aspect: rng.range(0.84, 1.42),
            tone: (['primary', 'secondary', 'accent'] as const)[rng.int(3)]!,
          });
          state.emitted++;
        }
        const growth = heap(t);
        for (const s of state.stones) {
          s.age += dt;
          s.vx += io.wind * dt;
          s.vy -= 24 * io.gravity * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.angle += s.spin * dt;
          const slope = height * Math.max(0, growth - Math.abs(s.x) / width);
          const floor = Math.max(slope, io.floor?.y ?? 0);
          if (s.y <= floor + s.radius && s.vy < 0) {
            s.y = floor + s.radius;
            const ground = io.floor && floor === io.floor.y;
            if (s.hit < 0) {
              s.hit = t;
              if (!ground) s.vx = (s.x < 0 ? -1 : 1) * rng.range(0.86, 2.76) * (calm ? 0.42 : 1);
            }
            s.vy *= -(ground ? io.floor!.bounce : calm ? 0.06 : 0.23);
            s.vx *= ground ? 1 - io.floor!.friction : 0.89;
          }
        }
      },
      draw(state, pen, t) {
        for (const s of state.stones) {
          const fade = 1 - smooth((s.hit < 0 ? s.age - 0.49 : t - s.hit - 0.1) / 0.24);
          if (fade > 0) {
            pen.mark({ x: s.x, y: s.y, size: s.radius * fade, rot: s.angle, aspect: s.aspect,
              color: s.tone, sprite: s.shape, glow: 0 });
          }
        }
      },
    });
    fx.sound('hit', { at: start, pitch: 1.4, volume: 0.24 });
    fx.sound('rain', { at: impact, pitch: 1.48, volume: 0.44 });
    fx.sound('hit', { at: impact + pour * 0.39, pitch: 0.74, volume: 0.39 });
    fx.feel({ at: impact + pour * 0.39, shake: 0.08 });
  },
});
