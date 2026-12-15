import { clamp01, defineEffect, ease, pulse } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { channelArms } from '../../shapes/nature-persian.ts';

type Params = 'poolRadius' | 'channelLength' | 'channelWidth' | 'flowRate' | 'poolDepth' | 'sparkle' | 'sheen' | 'ripple';

/** Padding past the channel's own reach left in the quad, so the glassy sheet at each wall has room to glow. */
const PAD = 0.18;
/** The ripple ring's own period: two breaths a loop, so it still reads at the shortest duration. */
const RIPPLE_CYCLES = 2;

function build(fx: Fx<Params>): void {
  const reach = fx.p.channelLength + PAD;
  const poolR = fx.p.poolRadius;
  const armStart = clamp01(poolR * 0.55 / reach);
  const armW = fx.p.channelWidth / reach;
  const cycles = Math.max(2, Math.round(fx.p.flowRate * 2.5));
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const closeShut = { size: (e: number): number => 1 - ease.in(e) };

  // The four stone channels, each carrying its own band of water out to a glassy sheet at the wall.
  fx.shape(channelArms, {
    name: 'channels', space: 'ground', size: reach, color: 'secondary', color2: 'primary', color3: 'core', glow: 0.25,
    p: { armStart, armW, sheen: fx.p.sheen, phase: (u) => u, cycles, flow: 1 },
    close: closeShut,
  });

  // The round pool the channels leave from: darker and stiller the deeper it is set.
  const depth = fx.p.poolDepth;
  fx.shape(disc, {
    name: 'pool', space: 'ground', size: poolR, color: 'secondary', color2: 'core', glow: soft ? 0.25 : 0.15,
    alpha: 1 - 0.18 * clamp01(depth - 1),
    p: { radius: 0.8, hole: 0, bloom: flat ? 0 : 0.35 - 0.12 * clamp01(depth / 2) },
    close: closeShut,
  });

  // Rings spreading from the pool's centre, slower and further apart the deeper (stiller) the water.
  if (fx.p.ripple > 0) {
    const period = fx.duration / RIPPLE_CYCLES;
    const settle = 1 / (0.6 + 0.4 * depth);
    fx.shape(ring, {
      name: 'ripples', space: 'ground', dur: period, loop: true, size: poolR * 1.05,
      color: 'core', color2: 'secondary', glow: 0.4,
      alpha: (u) => fx.p.ripple * 0.5 * (1 - ease.out(u)) * settle,
      p: { radius: (u) => 0.15 + 0.85 * ease.out(u) * (0.7 + 0.3 * settle), width: (u) => 0.1 * (1 - 0.6 * u), bloom: 0.5 },
      close: { alpha: (e) => 1 - ease.in(e) },
    });
  }

  // Glints: a few drifting on the pool's own surface, and more carried outward along each channel by the current.
  if (fx.p.sparkle > 0) {
    fx.sprites({
      name: 'glints', sprite: 'mote', rate: 3 * fx.p.sparkle * fx.intensity, life: [0.5, 1.1],
      from: { shape: 'disc', r: poolR * 0.85 }, speed: [0.01, 0.06], size: [0.025, 0.05], aspect: 1,
      alphaOver: pulse(1), color: ['core', 'primary', 'secondary'], glow: 1,
      close: { size: (e) => 1 - ease.in(e) },
    });
    const dirs: readonly number[] = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    const inner = armStart * reach;
    const outer = reach - PAD * 0.6;
    for (const dir of dirs) {
      fx.sprites({
        name: 'glints', sprite: 'mote', rate: 2.2 * fx.p.sparkle * fx.intensity, life: [0.6, 1.2],
        from: { shape: 'line', from: [Math.cos(dir) * inner, Math.sin(dir) * inner], to: [Math.cos(dir) * outer, Math.sin(dir) * outer] },
        dir, spread: 0.05, speed: [0.12 * Math.sqrt(fx.p.flowRate), 0.3 * Math.sqrt(fx.p.flowRate)], drag: 3,
        size: [0.02, 0.045], aspect: [1.5, 2.4],
        rot: 'velocity', alphaOver: pulse(1), color: ['core', 'primary', 'secondary'], glow: 1,
        close: { size: (e) => 1 - ease.in(e) },
      });
    }
  }

  fx.sound('rain', { loop: true, volume: 0.3 + 0.2 * Math.min(1, fx.p.flowRate / 2) });
}

export default defineEffect({
  id: 'nature.persian',
  title: 'Quartered garden pool',
  category: 'nature',
  use: 'A chahar-bagh water feature: a round pool feeding four straight stone channels out to the walls of a quartered garden. Play it flat on the ground at the pool\'s centre; stop it when the camera leaves the garden.',
  find: {
    en: ['persian garden', 'chahar bagh', 'garden pool', 'water channel', 'quartered garden', 'fountain pool', 'courtyard water'],
    zh: ['波斯花园', '四分园', '水渠', '庭院水池', '喷泉水池'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: 2,
  release: 0.6,
  extent: 2.5,
  extentMax: 4.3,
  params: {
    poolRadius: { default: 0.9, min: 0.5, max: 1.6, about: 'Radius of the round pool at the centre.' },
    channelLength: { default: 2.2, min: 1.2, max: 4, about: 'How far each channel runs out to the wall.' },
    channelWidth: { default: 0.32, min: 0.18, max: 0.6, about: 'Width of the stone channels.' },
    flowRate: { default: 1, min: 0.3, max: 2.5, about: 'How fast the water and its glints travel.' },
    poolDepth: { default: 1, min: 0.3, max: 2, about: 'How deep and still the pool is set: shallow and bright, or deep, darker and slower to ripple.' },
    sparkle: { default: 1, min: 0, max: 2.5, about: 'Glints drifting on the water and riding the current; 0 for none.' },
    sheen: { default: 1, min: 0, max: 2, about: 'Brightness of the glassy sheet where each channel settles against the wall; 0 leaves it a plain channel.' },
    ripple: { default: 1, min: 0, max: 2, about: 'Rings spreading from the pool; 0 for a still, unrippled surface.' },
  },
  variants: {
    moonlit: { about: 'A cool, moonlit pool at night: pale silver water and a slow, quiet current.', colors: ['#8fb6d9', '#3d5a80', '#eaf4ff'], params: { flowRate: 0.6, sparkle: 0.6 } },
    springFed: { about: 'A brisk spring-fed pool: fast water, a lively ripple and a bright sheet at every wall.', params: { flowRate: 2, ripple: 1.6, sheen: 1.8, sparkle: 1.8 } },
    dryStone: { about: 'The channels alone, dry and still: no pool, no ripples, no current, just carved stone.', parts: { pool: { off: true }, ripples: { off: true }, glints: { off: true } }, params: { sheen: 0.3 } },
    courtyard: { about: 'A small courtyard basin: a tight pool and short channels, quick to settle.', params: { poolRadius: 0.6, channelLength: 1.4, channelWidth: 0.22 } },
  },
  source: 'persian/quartered-flow',
  build,
});
