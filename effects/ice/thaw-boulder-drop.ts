import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { thawShelf, thawStone } from '../../shapes/ice-thaw-boulder-drop.ts';

type Param = 'radius' | 'height' | 'shelfWidth' | 'thaw' | 'fallTime' | 'drops' | 'spray' | 'grain';

export default defineEffect({
  id: 'ice.thaw-boulder-drop',
  title: 'Melting ice releases a boulder',
  category: 'ice',
  use: 'Place at the landing point when a frozen ledge melts under a heavy stone and drops it into the meltwater.',
  find: {
    en: ['melting ice dropping heavy boulder', 'thawing ice shelf', 'frozen rock trap', 'icicles dripping', 'rock falls into puddle', 'boulder splash'],
    zh: ['冰融化后巨石坠落', '冰台融化', '落石陷阱', '冰柱滴水', '巨石砸入水坑'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.2, extent: 2.12, extentMax: 2.95, center: [0, 1.46],
  kind: 'drops', objects: ['boulder'], elemental: true,
  params: {
    radius: { default: 0.84, min: 0.58, max: 1.02, about: 'Half-size of the block of stone.' },
    height: { default: 1.88, min: 1.28, max: 2.38, about: 'Height of the ledge above the landing point.' },
    shelfWidth: { default: 1.48, min: 1.13, max: 1.88, about: 'Half-width of the ice shelf before it melts.' },
    thaw: { default: 0.78, min: 0.54, max: 0.96, about: 'Seconds of dripping before the ice lets go.' },
    fallTime: { default: 0.43, min: 0.32, max: 0.54, about: 'Seconds from release to contact at normal gravity.' },
    drops: { default: 22, min: 8, max: 40, about: 'Number of water beads shed by the melting ice.' },
    spray: { default: 1.62, min: 1.12, max: 2.26, about: 'Spread of the splash and its outward ripple.' },
    grain: { default: 1, min: 0.35, max: 1.7, about: 'Roughness of the stone edges and mineral grain.' },
  },
  variants: {
    avalanche: { about: 'A wide shelf gives way abruptly under an oversized rock and throws a broad spray.', params: { radius: 1.02, thaw: 0.55, fallTime: 0.34, shelfWidth: 1.86, spray: 2.24 }, colors: ['#60caff', '#354667', '#959db8'] },
    springThaw: { about: 'A long, dripping thaw frees a smaller mossy rock over a shallow pool.', params: { thaw: 0.96, height: 1.4, drops: 40, radius: 0.64, spray: 1.28 }, colors: ['#46ddc9', '#385b66', '#97b564'] },
    obsidian: { about: 'A dark volcanic stone plunges from high violet ice with only a few drips.', params: { height: 2.35, grain: 1.66, drops: 9, shelfWidth: 1.21, fallTime: 0.51 }, colors: ['#bf96ff', '#483655', '#97698d'] },
  },
  build(fx) {
    const { radius, height, shelfWidth, thaw, fallTime, drops, spray, grain } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const h = height * k;
    const w = shelfWidth * k;
    const reach = spray * k;
    const gravity = fx.look.gravity;
    const flight = gravity > 0 ? fallTime / Math.sqrt(gravity) : Infinity;
    const impact = thaw + flight;
    const lands = impact < fx.duration - 0.15;
    const end = fx.duration - 0.09;
    const tilt = (fx.rand.next() - 0.5) * 0.18;
    const shrink = (t: number) => 1 - ease.smooth(clamp01((t - end + 0.48) / 0.48));
    const lip = (t: number) => h + k * 0.14 * (1 - clamp01(t / thaw) ** 2);
    const iceWidth = (u: number) => w * (1 - 0.34 * u - 0.66 * u ** 7);
    const iceDepth = (u: number) => 0.66 * k * (1 - 0.45 * u - 0.55 * u ** 5);
    const fallFraction = (t: number) => Math.min(1, gravity * (Math.max(0, t - thaw) / fallTime) ** 2);
    const rockSize = (u: number) => r * shrink(u * end);
    const pool = (u: number) => ease.outCubic(clamp01(u * 1.9)) * shrink(u * end);
    const mark = k / Math.sqrt(fx.look.chunk);
    const water = fx.look.solid > 0 && !fx.look.element && !fx.recoloured() ? 'accent' : 'primary';
    const iceTone = fx.recoloured('ice', true) ? 'primary' : water;
    const poolTone = fx.recoloured('pool', true) ? 'primary' : water;

    fx.shape(disc, {
      name: 'pool', dur: end, space: 'ground', size: [u => reach * 0.86 * pool(u), u => 0.23 * k * pool(u)],
      color: poolTone, color2: water === 'accent' ? poolTone : 'secondary', p: { radius: 0.9, hole: -0.1, bloom: 0.08 },
    });
    fx.shape(thawShelf, {
      name: 'ice', dur: thaw, pos: u => [0, lip(u * thaw) - 0.45 * iceDepth(u)],
      size: [iceWidth, iceDepth], color: iceTone, color2: water === 'accent' ? iceTone : 'secondary', color3: 'core', glow: 0.14,
      p: { melt: u => u },
    });
    // Successive drips start farther in as the overhang recedes. Flight is left to the particle integrator.
    for (let i = 0; i < 4; i++) {
      const u = 0.1 + i * 0.22;
      const x = 0.78 * iceWidth(u);
      const y = lip(u * thaw) - 0.94 * iceDepth(u);
      const life = Math.sqrt(2 * y / (14 * k));
      fx.sprites({
        name: 'drips', at: thaw * (u - 0.08), emit: thaw * 0.2, count: drops * fx.intensity / 4,
        from: { shape: 'line', from: [-x, y], to: [x, y] }, sprite: 'mote', life, gravity: 14 * k,
        size: [0.045 * mark, 0.088 * mark], aspect: [1.25, 1.9], rot: Math.PI / 2,
        sizeOver: keys([0, 0.3], [0.24, 1], [0.86, 0.93], [1, 0]), color: ['core', water, 'accent'], glow: 0.32,
      });
    }
    fx.shape(thawStone, {
      name: 'boulder', dur: end, size: rockSize,
      pos: u => {
        const t = u * end;
        const rebound = clamp01((t - impact) / 0.16);
        return [0, lip(t) - h * fallFraction(t) + 0.735 * rockSize(u) + k * 0.21 * rebound * (1 - rebound)];
      },
      rot: u => tilt * (1 - fallFraction(u * end)) + 0.1 * Math.sin(Math.PI * fallFraction(u * end)),
      color: 'secondary', color2: water === 'accent' ? 'primary' : 'accent', color3: water === 'accent' ? 'core' : 'primary', p: { grain },
    });
    fx.signal('release', thaw);
    fx.sound('hit', { at: thaw, pitch: 1.65, volume: 0.3 });
    if (!lands) return;
    fx.signal('impact', impact);
    fx.feel({ at: impact, shake: 0.38, hitstop: 42 });
    fx.sound('hit', { at: impact, pitch: 0.61, volume: 0.94 });
    const tail = Math.min(0.56, end - impact);
    fx.shape(ring, {
      name: 'ripple', at: impact, dur: tail, space: 'ground', size: [reach, 0.23 * reach],
      color: water, color2: 'core', alpha: fall(0.46), glow: 0.26,
      p: { radius: ramp(0.25, 0.93, ease.outCubic), width: ramp(0.19, 0.018, ease.out), bloom: 0.4 },
    });
    for (const sign of [-1, 1]) {
      fx.ribbon({
        name: 'splash', at: impact, dur: 0.74 * tail,
        path: (s, u) => [sign * (0.48 * r + reach * 0.67 * s),
          k * (0.05 + (1.11 - 0.49 * u) * s + 0.26 * Math.sin(Math.PI * s) - 0.52 * u * u)],
        head: ramp(0.04, 1, ease.outCubic), tail: u => ease.in(clamp01((u - 0.12) / 0.88)),
        width: u => k * 0.27 * (1 - u * u), taper: s => 1.16 - 1.07 * s,
        color: [water, water, 'core'], glow: 0.18,
      });
      fx.sprites({
        name: 'splash', at: impact, sprite: 'shard', count: 0.56 * drops * fx.intensity,
        from: { shape: 'point', at: [sign * r * 0.71, 0.07 * k] }, dir: sign === 1 ? 0.91 : Math.PI - 0.91,
        spread: 0.53, speed: [2.35 * reach, 3.5 * reach], drag: 2.4, gravity: 10 * k,
        life: [0.52 * tail, tail], size: [0.055 * mark, 0.115 * mark], aspect: [1.2, 2.5],
        sizeOver: fall(0.28), color: ['core', water, 'accent'], glow: 0.3,
      });
    }
  },
});
