import { clamp01, defineEffect, fall } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { deckFish, landingBoards } from '../../shapes/fish-haul.ts';

type Controls = 'lift' | 'haulTime' | 'fishSize' | 'spread' | 'ropeWidth' | 'spray' | 'kick' | 'deckWidth';

function smooth(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function hauling(motion: number) {
  return function build(fx: Fx<Controls>) {
    const { lift, haulTime, fishSize, spread, ropeWidth, spray, kick, deckWidth } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const land = haulTime + 0.34;
    const end = 1.88;
    const open = (t: number) => smooth(t / 0.21) * smooth((end - t) / 0.43);
    const pull = (t: number) => smooth(t / haulTime);
    const release = (t: number) => smooth((t - haulTime) / 0.34);
    const cx = (t: number) => -0.9 * motion * (1 - pull(t));
    const cy = (t: number) => 0.38 + lift * motion * pull(t);
    const sway = fx.rand.range(-0.12, 0.12);

    fx.shape(landingBoards, {
      name: 'deck', dur: end, pos: [0, -0.17 * k], color: 'secondary', color2: 'accent', color3: 'core',
      size: [u => deckWidth * k * open(u * end), u => 0.49 * k * open(u * end)], glow: 0,
    });

    // The bridle tightens round the catch, then its two halves peel apart over the boards.
    const lineEnd = land + 0.28;
    for (const side of [-1, 1]) {
      for (const front of [false, true]) {
        fx.ribbon({
          name: 'sling', dur: lineEnd, segments: 16, color: front ? 'accent' : 'secondary', glow: 0,
          tail: u => smooth((u * lineEnd - land + 0.045) / 0.26),
          width: u => ropeWidth * k * (front ? 0.64 : 1.35) * smooth(u * 7) * smooth((1 - u) * 6),
          taper: () => 1,
          path(s, u): Vec2 {
            const t = u * lineEnd;
            const split = release(t);
            const curve = Math.sin(s * Math.PI);
            const x = cx(t) + side * (fishSize * 1.28 * curve + split * (1 - s) * 1.28);
            const y = cy(t) + fishSize * (-0.84 + 1.72 * s * s) + s * 0.47 + split * (t - land) * 1.3;
            return [x * k, y * k];
          },
        });
      }
    }
    fx.ribbon({
      name: 'sling', dur: lineEnd, color: ['accent', 'core'], segments: 6, taper: s => 1 - s * s,
      width: u => 1.6 * k * ropeWidth * smooth(u * 7) * smooth((1 - u) * 4.2),
      path(s, u): Vec2 {
        const t = u * lineEnd;
        return [k * (cx(t) + s * (0.34 + sway)), k * (cy(t) + 0.88 * fishSize + 0.44 + 0.46 * s + release(t) * (t - land) * 1.3)];
      },
    });

    for (let i = 0; i < 3; i++) {
      const side = i === 0 ? -1 : i === 1 ? 1 : 0;
      const row = i === 0 ? 1 : i === 1 ? 0 : -1;
      const phase = fx.rand.range(0, Math.PI * 2);
      const roll = fx.rand.range(-0.16, 0.16);
      const settle = land + row * 0.055;
      const target = side * spread;
      const height = 0.07 + 0.22 * row;
      const slip = (t: number) => smooth((t - haulTime) / (settle - haulTime));
      const flick = (t: number) => motion * Math.sin(18 * t + phase) * (1 - smooth((t - settle) / 0.39));
      const radius = fishSize * (i === 2 ? 1.14 : 1);
      const size = (u: number) => radius * k * open(u * end);
      fx.shape(deckFish, {
        name: 'catch', dur: end, size: [size, u => size(u) * 0.87], glow: 0,
        pos(u): Vec2 {
          const t = u * end;
          const slide = slip(t);
          const x = (cx(t) + side * fishSize * 0.4) * (1 - slide) + target * slide * open(t);
          const y = (cy(t) + 0.55 * row * fishSize) * (1 - slide) + ((height + 0.17) * open(t) - 0.17) * slide;
          return [k * x, k * y];
        },
        rot: u => roll + motion * (side * 0.42 - 0.21) * (1 - slip(u * end)) + 0.13 * flick(u * end),
        color: i === 1 ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
        p: { facing: i === 1 ? -1 : 1, bend: u => 0.13 * flick(u * end), glint: u => 0.42 * Math.sin(9 * u + phase) },
      });
      fx.sprites({
        name: 'drips', sprite: 'spark', count: 5 * fx.intensity, at: haulTime * (0.37 + i * 0.2), emit: 0.09,
        from: { shape: 'line', from: [k * (cx(haulTime * (0.37 + i * 0.2)) - 0.31), k * (cy(haulTime * (0.37 + i * 0.2)) - 0.32)],
          to: [k * (cx(haulTime * (0.37 + i * 0.2)) + 0.31), k * (cy(haulTime * (0.37 + i * 0.2)) - 0.32)] },
        dir: -Math.PI / 2, spread: 0.38, speed: [0.3 * k, 0.75 * k], gravity: 9 * k, life: [0.19, 0.37],
        size: [0.038 * k, 0.063 * k], aspect: [1.4, 2.4], sizeOver: fall(0.53), color: ['core', 'primary'], glow: 0.24,
      });
      fx.shape(ring, {
        name: 'wash', at: settle - 0.04, dur: 0.51, pos: [target * k, (height - 0.11) * k],
        size: [u => 1.4 * radius * k * (1 - (1 - u) ** 3), u => 0.35 * radius * k * (1 - (1 - u) ** 3)],
        color: 'primary', color2: 'core', glow: 0.16, p: { radius: 0.77, width: u => 0.22 * (1 - u), bloom: 0 },
        alpha: u => 1 - u * u,
      });
      fx.sprites({
        name: 'spray', at: settle, emit: 0.065, sprite: 'mote', count: spray * fx.intensity / 3,
        from: { shape: 'line', from: [k * (target - 0.24), k * height], to: [k * (target + 0.24), k * height] },
        dir: Math.PI / 2 - side * 0.35, spread: 1.18, speed: [kick * k * 0.45 * motion, kick * k * motion],
        gravity: 12 * k, drag: 1.1, life: [0.24, 0.48], size: [0.033 * k, 0.064 * k], sizeOver: fall(0.36),
        rot: 'velocity', aspect: [1.15, 1.85], color: ['core', 'accent', 'primary'], glow: 0.32,
      });
    }
    fx.sound('hit', { at: land, pitch: 0.76, volume: 0.52 });
    fx.feel({ at: land, shake: 0.09 });
  };
}

export default defineEffect({
  id: 'water.fish-haul', category: 'water', title: 'Wet fish hauled onto deck',
  use: 'Place at the landing spot on a boat when a sling lifts a dripping catch and spills it onto the planks.',
  find: {
    en: ['hauling wet fish onto deck', 'haul in the catch', 'fishing boat', 'dripping fish sling', 'trawler catch splash', 'fish flop on planks'],
    zh: ['把湿鱼拖上甲板', '渔船收网', '起网捕鱼', '鱼群落上船板', '鱼尾拍水', '渔获溅水'],
  },
  events: ['hit.light'], timing: 'once', duration: 2, extent: 2.08, extentMax: 2.6, center: [0, 0.6],
  kind: 'spray', objects: ['deck', 'sling', 'catch'], elemental: true,
  params: {
    lift: { default: 0.78, min: 0.42, max: 1.12, about: 'How high the sling rises above the planks.' },
    haulTime: { default: 0.69, min: 0.48, max: 0.86, about: 'Seconds spent pulling the catch in before the rope opens.' },
    fishSize: { default: 0.64, min: 0.5, max: 0.79, about: 'Size of each fish and the bridle around the catch.' },
    spread: { default: 0.74, min: 0.48, max: 1, about: 'How far the outer fish slide to either side.' },
    ropeWidth: { default: 0.073, min: 0.046, max: 0.12, about: 'Thickness of the two strands of the lifting sling.' },
    spray: { default: 32, min: 12, max: 58, about: 'Number of beads shaken loose as the fish land.' },
    kick: { default: 4.6, min: 2.9, max: 5.7, about: 'Launch speed of water thrown up by the tails.' },
    deckWidth: { default: 1.83, min: 1.5, max: 2.22, about: 'Width of the visible run of deck boards on each side.' },
  },
  variants: {
    sardines: { about: 'A quick, tight haul of little silver fish with just a few drops.', speed: 1.28, colors: ['#9edcde', '#34517c', '#d7f7ff'], params: { fishSize: 0.5, spread: 0.52, spray: 14, lift: 0.55 } },
    bigCatch: { about: 'Large fish strain a thick bridle before hitting the boards in a wide splash.', speed: 0.84, params: { fishSize: 0.78, ropeWidth: 0.114, spread: 0.98, spray: 54, deckWidth: 2.18, kick: 5.4 } },
    salmonRun: { about: 'Coral fish spill from a high sling onto the boat art already in the scene.', colors: ['#ff9262', '#3f355c', '#ef495f', '#fff2cb'], parts: { deck: { off: true } }, params: { lift: 1.08, haulTime: 0.8 } },
  },
  build: hauling(1), reduced: hauling(0.35),
});
