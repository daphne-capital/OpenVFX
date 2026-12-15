import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { merTail } from '../../shapes/ambient-merfolk.ts';
import { ring } from '../../shapes/basic.ts';

const UP = Math.PI / 2;
/** Seconds the whole thing takes. */
const DURATION = 2.6;
/** When the first wave reaches the tail, when the split starts and how long each foot takes to come down. */
const WAVE = 0.4;
const SPLIT = 0.75;
const STEP = 0.55;

export default defineEffect({
  id: 'ambient.merfolk',
  title: 'Tail parts at the surf',
  category: 'ambient',
  use: 'A sea creature comes ashore and its tail becomes legs, or any body changes at the water line. Play it with the origin at the feet, on the beach where the first wave reaches.',
  find: {
    en: ['mermaid', 'merfolk', 'tail to legs', 'tail splits', 'transformation', 'shapeshift', 'beach', 'surf', 'scales', 'sea folk', 'siren'],
    zh: ['美人鱼', '人鱼', '鱼尾变腿', '变身', '海浪', '鳞片', '海滩'],
  },
  events: ['teleport.in', 'water.splash', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 3,
  center: [0, 1],
  // Height 1.5 lifts the hip to 2.8 units; the widest wave reaches 3.6 to each side and the spray flies out above it.
  extentMax: 4.3,
  source: 'merfolk/tail-parts-at-the-surf',
  params: {
    splitDepth: { default: 1, min: 0.4, max: 1.5, about: 'How far apart the feet land: 0.4 a short step, 1.5 a wide stance.' },
    stagger: { default: 0.3, min: 0, max: 0.6, about: 'Seconds between the first foot landing and the second; 0 puts both down together.' },
    scaleFade: { default: 22, min: 0, max: 48, about: 'How many scales peel off the tail as it splits; 0 for none.' },
    surfSpray: { default: 16, min: 0, max: 40, about: 'How many drops the wave throws up round the feet; 0 for none.' },
    height: { default: 1, min: 0.6, max: 1.5, about: 'Size of the figure: 1 stands about two and a half units tall at the hip.' },
    waveReach: { default: 1, min: 0.5, max: 1.8, about: 'How wide the wave is and how far up the sand its wash runs.' },
    finSpread: { default: 1, min: 0.3, max: 1, about: 'How wide the tail flukes fan out before they fold away.' },
    scaleRows: { default: 6, min: 4, max: 11, about: 'Rows of scales up the tail: few is large scales, many is fine skin.' },
  },
  variants: {
    siren: {
      about: 'A deep-sea siren: violet scales, a wide stance, a late second step and many drifting scales.',
      colors: ['#8b5cff', '#3a1fa8', '#7df9ff', '#e8dcff'], params: { splitDepth: 1.4, stagger: 0.5, scaleFade: 40, scaleRows: 9 },
    },
    nymph: {
      about: 'A small, quick river nymph: green and gold, a short light step and little spray.',
      scale: 0.7, speed: 1.25, colors: ['#5de08a', '#1f8f5a', '#ffe27a', '#f4fff0'], params: { splitDepth: 0.6, stagger: 0.1, surfSpray: 6, scaleFade: 12 },
    },
    storm: {
      about: 'A storm-wave landing: a huge grey surf, heavy spray and a slow, wide stagger with the scales torn off.',
      colors: ['#9fc4d8', '#3d6a85', '#e8f6ff', '#ffffff'], params: { waveReach: 1.7, surfSpray: 38, stagger: 0.55, scaleFade: 44, height: 1.25 },
      parts: { prints: { delay: 0.1 } },
    },
    dry: {
      about: 'A dry landing far from the sea: no wave and no spray, just the scales parting and the footprints.',
      params: { scaleFade: 30 }, parts: { surf: { off: true }, spray: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const D = fx.duration;
    const H = 1.7 * fx.p.height;
    const reach = fx.p.waveReach;
    const spread = 0.55 * fx.p.splitDepth;
    // Foot x in units where each foot lands, and the times each comes down.
    const footX = spread * H;
    const tL = SPLIT + STEP;
    const tR = SPLIT + STEP + fx.p.stagger;
    // A foot's share of its step, 0 before it starts, 1 once it is down.
    const stepOf = (t: number, t0: number): number => ease.outCubic(clamp01((t - t0) / STEP));
    const liftOf = (t: number, t0: number): number => 0.2 * Math.sin(Math.PI * clamp01((t - t0) / STEP));
    const tail = (u: number): number => u * D;
    const flat = fx.look.solid > 0;

    // The silver tail, standing in the surf, then parting into two legs that step down one after the other.
    fx.shape(merTail, {
      name: 'tail', pos: [0, 0.55 * H], size: (u) => H * (0.9 + 0.1 * ease.outCubic(clamp01(u * D / 0.25)) - 0.1 * ease.in(clamp01((u * D - 2.0) / 0.6))),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5,
      alpha: keys([0, 0], [0.07, 1], [0.8, 1], [1, 0]),
      p: {
        openL: (u) => stepOf(tail(u), SPLIT),
        openR: (u) => stepOf(tail(u), SPLIT + fx.p.stagger),
        liftL: (u) => liftOf(tail(u), SPLIT),
        liftR: (u) => liftOf(tail(u), SPLIT + fx.p.stagger),
        spread,
        fin: (u) => fx.p.finSpread * (1 - ease.smooth(clamp01((tail(u) - SPLIT + 0.05) / 0.4))),
        rows: fx.p.scaleRows,
        sheen: (u) => clamp01((tail(u) - 0.1) / 1.6),
        bloom: 1,
      },
    });

    // The wave: a crest that runs up the sand to the tail and a broad sheet of water behind it, then slides back.
    const W = 1.7 * reach;
    const crestY = (t: number): number => (t < 0.45 ? -1.7 + 1.95 * ease.outCubic(t / 0.45) : 0.25 - 1.2 * ease.inOut(clamp01((t - 0.45) / 1.35)));
    const wave = (lag: number, bias: number) => (s: number, u: number): [number, number] => [
      (s - 0.5) * 2 * W, crestY(u * 1.9) - lag + bias * Math.sin(s * 9 + u * 6) * 0.08,
    ];
    fx.ribbon({
      name: 'surf', space: 'ground', at: WAVE - 0.2, dur: 1.9, path: wave(0, 1), width: keys([0, 0], [0.12, 0.2], [0.7, 0.14], [1, 0]),
      taper: (s) => Math.pow(Math.sin(Math.PI * s), 0.5), color: ['accent', 'core', 'core'], alpha: fall(0.6), glow: 0.8, segments: 28,
    });
    fx.ribbon({
      name: 'surf', space: 'ground', at: WAVE - 0.2, dur: 1.9, path: wave(0.3, -1), width: keys([0, 0], [0.15, 0.5], [0.7, 0.4], [1, 0]),
      taper: (s) => Math.pow(Math.sin(Math.PI * s), 0.35), color: ['secondary', 'primary', 'accent'], alpha: flat ? 1 : fall(0.5) , glow: 0.4, segments: 28,
    });

    // Spray thrown up where the wave meets the tail, and a little more where each foot lands.
    fx.sprites({
      name: 'spray', sprite: 'mote', at: WAVE, count: fx.p.surfSpray * n, emit: 0.2, life: [0.6, 1.1],
      from: { shape: 'line', from: [-0.9 * reach * H * 0.4, 0.1], to: [0.9 * reach * H * 0.4, 0.1] }, dir: UP, spread: 1.0, speed: [2.5, 6], gravity: 9, drag: 0.6,
      size: [0.06, 0.12], sizeOver: keys([0, 0.6], [0.2, 1], [0.8, 0.8], [1, 0]), color: ['core', 'accent', 'primary'], glow: 1,
    });
    fx.sprites({
      name: 'spray', sprite: 'spark', at: WAVE + 0.05, count: fx.p.surfSpray * 0.5 * n, emit: 0.15, life: [0.35, 0.7],
      from: { shape: 'disc', r: 0.35 * H }, dir: UP, spread: 1.3, speed: [3, 7], gravity: 10, drag: 1,
      size: [0.05, 0.09], aspect: [1.8, 3], sizeOver: fall(0.5), color: ['core', 'primary'], glow: 1,
    });
    for (const [t0, side] of [[tL, -1], [tR, 1]] as const) {
      fx.sprites({
        name: 'spray', sprite: 'mote', at: t0, count: 0.35 * fx.p.surfSpray * n, emit: 0.06, life: [0.4, 0.8],
        from: { shape: 'disc', r: 0.15, at: [side * footX, 0.05] }, dir: UP, spread: 1.4, speed: [1.5, 4], gravity: 9, drag: 0.8,
        size: [0.05, 0.1], sizeOver: fall(0.6), color: ['core', 'accent'], glow: 1,
      });
    }

    // Scales that come loose along the split and drift down to either side.
    for (const [dir, side] of [[0.25, 1], [Math.PI - 0.25, -1]] as const) {
      fx.sprites({
        name: 'scales', sprite: 'shard', at: SPLIT - 0.05, count: 0.5 * fx.p.scaleFade * n, emit: 0.7, life: [0.8, 1.3],
        from: { shape: 'box', w: 0.2 * H, h: 1.0 * H, at: [side * 0.02, 0.9 * H] }, dir, spread: 0.9, speed: [0.7, 2], gravity: 2.4, drag: 0.8,
        size: [0.07, 0.13], sizeOver: keys([0, 0.5], [0.15, 1], [0.75, 0.9], [1, 0]), rot: [0, 6.28], spin: [-4, 4],
        color: ['accent', 'primary', 'core', 'secondary'], glow: 0.6,
      });
    }

    // Wet prints: a ring spreads on the sand where each foot comes down.
    for (const [t0, side] of [[tL, -1], [tR, 1]] as const) {
      fx.shape(ring, {
        name: 'prints', space: 'ground', at: t0, dur: 0.55, pos: [side * footX, 0], size: 0.7 * H, color: 'accent', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.5,
        p: { radius: (u) => 0.15 + 0.8 * ease.outCubic(u), width: (u) => 0.2 * (1 - 0.8 * u) },
      });
    }

    // A glint now and then along the scales as the light catches them.
    fx.sprites({
      name: 'glints', sprite: 'flare', at: 0.2, count: 9 * n, emit: 1.8, life: [0.25, 0.5],
      from: { shape: 'box', w: 0.35 * H, h: 1.3 * H, at: [0, 0.9 * H] }, speed: 0, size: [0.12, 0.2],
      sizeOver: keys([0, 0], [0.4, 1], [1, 0]), color: ['core', 'accent'], glow: 1,
    });

    fx.light({ name: 'light', at: 0.1, dur: 2.2, pos: [0, 1.0 * H], color: 'primary', intensity: keys([0, 0], [0.3, 0.8], [0.6, 1], [1, 0]), radius: 3.5 * H });
    fx.feel({ at: tR, shake: 0.06 });
    fx.sound('whoosh', { at: WAVE - 0.1, volume: 0.7 });
    fx.sound('sparkle', { at: SPLIT, volume: 0.7 });
    fx.sound('pop', { at: tL, volume: 0.4 });
    fx.sound('pop', { at: tR, volume: 0.4, pitch: 0.9 });
  },
});
