import { defineEffect, fade } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

interface Sample { x: number; y: number; age: number }

function build(fx: Fx) {
  const { count, spread, drop, size, cut, drift, linger, scatter, powder, ribbon } = fx.p as Record<
    'count' | 'spread' | 'drop' | 'size' | 'cut' | 'drift' | 'linger' | 'scatter' | 'powder' | 'ribbon', number>;
  const calm = fx.reduced;
  const height = drop * (calm ? 0.4 : 1);
  const n = Math.max(2, Math.round(count * Math.sqrt(fx.intensity)));
  const soft = fx.look.solid === 0;
  const scale = Math.pow(fx.intensity, 0.24) * (soft ? 1.38 : 0.84);
  const grow = fade(0.13, 0.19);
  const start = fx.rand.next();
  const seeds = Array.from({ length: n }, (_, i) => {
    const lane = (start + i * 0.618034) % 1;
    const life = fx.rand.range(0.92, 1.14);
    return {
      at: (i + fx.rand.range(0, 0.6)) * 0.62 / n, life,
      x: (lane - 0.5) * spread, y: height * fx.rand.range(0.38, 0.56),
      vx: fx.rand.range(-1, 1) * drift * (calm ? 0.2 : 1),
      width: size * scale * fx.rand.range(0.78, 1.14), aspect: cut * fx.rand.range(0.84, 1.13),
      lean: fx.rand.range(-0.55, 0.55), phase: fx.rand.angle(), flash: fx.rand.range(0.31, 0.77),
    };
  });

  // Replay the same flight for each independently styleable part. A wake is a
  // short history of actual positions, including turns at a game's floor.
  for (const name of ['wake', 'shards', 'facets', 'glints']) {
    fx.sim({
      name,
      init: () => seeds.map(seed => ({ ...seed, vy: 0, history: [] as Sample[] })),
      step(drops, dt, t, _rng, io) {
        drops.forEach(d => {
          const age = t - d.at;
          if (age < 0 || age >= d.life) return;
          d.vx += io.wind * dt;
          d.vy -= 2 * height * io.gravity * dt / (d.life * d.life);
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (io.floor && d.y < io.floor.y) {
            d.y = io.floor.y;
            d.vy = Math.abs(d.vy) * io.floor.bounce;
            d.vx *= 1 - io.floor.friction;
          }
          if (name === 'wake') d.history.push({ x: d.x, y: d.y, age });
        });
      },
      draw(drops, pen, t, io) {
        if (io.density <= 0) return;
        const visible = Math.max(1, Math.round(n * io.density));
        drops.forEach((d, i) => {
          const age = t - d.at;
          if (i >= visible || age <= 0 || age >= d.life + linger) return;
          const u = age / d.life;
          if (name === 'wake') {
            let last: Sample | undefined;
            const release = Math.max(0, (age - d.life) / linger);
            for (let j = d.history.length - 1; j >= 0 && d.history[j]!.age > age - linger; j--) {
              const p = d.history[j]!;
              const s = (age - p.age) / linger;
              const weight = grow(p.age / d.life) * (1 - s * s) * Math.max(0, 1 - 1.65 * release);
              const phase = d.phase + j * 2.4 + 1.5 * Math.sin(j * 4.72 + d.phase);
              if (ribbon > 0) {
                const x = p.x + s * 0.13 * Math.sin(11 * p.age + d.phase);
                if (last) {
                  const dx = last.x - x, dy = last.y - p.y;
                  const w = ribbon * scale * weight * (0.7 + 0.3 * Math.sin(17 * p.age + d.phase));
                  const length = Math.hypot(dx, dy);
                  if (length > 0.001 && w > 0.001) pen.mark({
                    x: x + dx / 2, y: p.y + dy / 2, sprite: 'square', size: w,
                    aspect: (length * 0.75 + w * 0.34) / w, rot: Math.atan2(dy, dx),
                    color: s > 0.64 ? 'secondary' : i % 2 ? 'primary' : 'accent', glow: 0.24,
                  });
                }
                last = { x, y: p.y, age: p.age };
              }
              if (powder > 0 && weight > 0) {
                const radius = scatter * (0.15 + s) * (0.95 + 0.45 * Math.sin(j * 1.87)) * (calm ? 0.5 : 1);
                const x = p.x + radius * Math.cos(phase);
                const y = p.y + radius * 0.46 * Math.sin(phase * 1.7);
                const grain = powder * scale * weight * (0.86 + 0.32 * Math.cos(phase * 1.3));
                pen.mark({ x, y: io.floor ? Math.max(io.floor.y, y) : y, sprite: j % 3 ? (soft ? 'disc' : 'mote') : 'puff',
                  size: grain * (j % 3 ? 0.66 : soft ? 2.25 : 1.52), color: j % 3 ? 'accent' : 'secondary',
                  alpha: soft ? (1 - s * s) * (j % 3 ? 0.92 : 0.7) : 1, glow: 0.32 });
              }
            }
            return;
          }
          if (u >= 1) return;
          const turn = d.phase + u * (calm ? 0.5 : 4.1);
          const rot = Math.PI / 2 + d.lean + 0.24 * Math.sin(turn);
          const width = d.width * grow(u);
          const { x, y, aspect } = d;
          if (name === 'shards') {
            pen.mark({ x, y, sprite: 'diamond', size: width, aspect, rot, color: 'secondary', glow: 0.08 });
          } else if (name === 'facets') {
            const offset = width * 0.24 * Math.cos(turn);
            pen.mark({ x: x - Math.sin(rot) * offset, y: y + Math.cos(rot) * offset,
              sprite: 'diamond', size: width * 0.65, aspect: aspect * 1.44, rot: rot + 0.11,
              color: 'primary', glow: 0.2 });
            pen.mark({ x: x + Math.sin(rot) * width * 0.32, y: y - Math.cos(rot) * width * 0.32,
              sprite: 'diamond', size: width * 0.28, aspect: aspect * 2.45, rot: rot - 0.15,
              color: 'accent', glow: 0.28 });
          } else {
            const shine = Math.max(0, 1 - Math.abs(u - d.flash) / 0.2);
            if (shine > 0) pen.mark({ x: x + Math.cos(rot) * width * aspect * 0.46,
              y: y + Math.sin(rot) * width * aspect * 0.46, sprite: 'star', size: width * 1.16 * shine,
              rot: 0.22, color: 'core', glow: 0.85 });
          }
        });
      },
    });
  }
  fx.sound('sparkle', { at: 0.14, volume: 0.32, pitch: 1.36 });
  fx.sound('sparkle', { at: 0.65, volume: 0.2, pitch: 0.96 });
}

export default defineEffect({
  id: 'ice.crystal-dustfall', title: 'Falling crystals with dust trails', category: 'ice',
  use: 'Place at the centre of a crystal shower to leave a separate plume of powder behind each falling shard.',
  find: {
    en: ['falling crystal shards trailing dust', 'powder trails behind falling gems', 'dusty crystal rain'],
    zh: ['下落的水晶碎片拖着粉尘', '带尘尾的冰晶雨', '宝石坠落粉尘轨迹'],
  },
  events: ['spell.cast'], elemental: true, timing: 'once', duration: 2.24,
  extent: 2.6, extentMax: 3.45, kind: 'drops', objects: [],
  params: {
    count: { default: 8, min: 4, max: 12, about: 'Number of separately falling crystals.' },
    spread: { default: 3.8, min: 2.6, max: 4.6, about: 'Width of the shower at its source.' },
    drop: { default: 3.65, min: 2.6, max: 4.5, about: 'Distance a shard falls under normal gravity.' },
    size: { default: 0.16, min: 0.115, max: 0.21, about: 'Half width of a crystal at full size.' },
    cut: { default: 2.25, min: 1.45, max: 2.9, about: 'Length of a cut shard relative to its width.' },
    drift: { default: 0.43, min: 0.08, max: 0.68, about: 'Sideways speed of separating shards.' },
    linger: { default: 0.34, min: 0.2, max: 0.46, about: 'Seconds a track hangs in the air.' },
    scatter: { default: 0.18, min: 0.07, max: 0.32, about: 'How far the powder spreads from the path.' },
    powder: { default: 0.09, min: 0, max: 0.14, about: 'Size of the powder grains, 0 for none.' },
    ribbon: { default: 0, min: 0, max: 0.105, about: 'Half width of a twisting ribbon in the wake, 0 for none.' },
  },
  variants: {
    ribbons: { about: 'Each falling shard pulls a broad twisting silk ribbon instead of dust.',
      params: { powder: 0, ribbon: 0.09, linger: 0.46, count: 6, size: 0.19 }, colors: ['#58dbff', '#584bc9', '#ff8bca'] },
    boulders: { about: 'Four broad, heavy gemstones shed coarse mineral flour.',
      params: { count: 4, cut: 1.55, powder: 0.14, size: 0.21, scatter: 0.29 }, speed: 0.82 },
    needles: { about: 'A quick shower of thin golden splinters leaves fine straight tracks.',
      colors: ['#ffba43', '#bf5023', '#fff4ad'], params: { count: 12, size: 0.12, cut: 2.9, scatter: 0.08, drift: 0.1 }, speed: 1.25 },
  },
  build, reduced: build,
});
