import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { geodeHalf, geodeSeam } from '../../shapes/earth-crystals.ts';

type Params =
  | 'size' | 'swing' | 'crackSpeed' | 'lightDepth' | 'dust' | 'dustSpread' | 'crystals' | 'sparks' | 'roughness' | 'teeth';

const D = 1.8;
/** How far each half also stands off the cut line when open, in units of the stone's half-width. */
const LIFT = 0.28;

/** Both versions share one builder; `calm` is the reduced-motion one: no tremble, fewer pieces thrown. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.size;
  const k = R / 1.1;
  const s = fx.p.crackSpeed;
  const flat = fx.look.solid > 0;
  // Timings, in seconds: the hairline runs, then the halves swing apart on their hinge, then everything leaves.
  const tCrack = 0.36 / s;
  const tOpen = 0.3 / s;
  const tSwing = 0.6 / s;
  const tEnd = tOpen + tSwing;
  const swing = (fx.p.swing * Math.PI) / 180;
  const open = (t: number): number => {
    const e = Math.min(1, Math.max(0, (t - tOpen) / tSwing));
    return swing * ease.outBack(e);
  };
  const Q = R * 1.25;
  const ryU = R * 0.62;
  // A flat style draws nothing see-through, so it ends by shrinking; the soft ones also fade.
  const leaving = keys([0, 1], [0.66, 1], [1, 0]);
  const quad = Q;

  // ---- The two halves of the nodule, swinging apart about the hinge at the left end of the cut.
  for (const side of [1, -1] as const) {
    const centre: Vec2 = [0, (side * ryU) / 2];
    const pivot: Vec2 = [-R, 0];
    const angle = (u: number): number => side * open(u * D);
    const trembles = (u: number): number => (calm ? 0 : Math.sin(u * D * 95 + side) * 0.012 * R * Math.max(0, 1 - (u * D) / tCrack) * Math.min(1, (u * D) / 0.05));
    fx.shape(geodeHalf, {
      name: 'shell', size: (u) => quad * leaving(u), color: 'primary', color2: 'core', color3: 'accent', glow: 0.1, alpha: leaving,
      rot: angle,
      pos: (u): Vec2 => {
        const a = angle(u);
        const vx = centre[0] - pivot[0];
        const vy = centre[1] - pivot[1];
        const x = pivot[0] + vx * Math.cos(a) - vy * Math.sin(a);
        const y = pivot[1] + vx * Math.sin(a) + vy * Math.cos(a);
        const lift = side * LIFT * R * ease.outCubic(Math.min(1, Math.max(0, (u * D - tOpen) / tSwing)));
        return [x + trembles(u), y + lift];
      },
      p: { rx: R / Q, ry: ryU / Q, cy: (-side * ryU) / (2 * Q), side, rough: fx.p.roughness, lip: fx.p.teeth, grain: 1 },
    });
  }

  // ---- The seam: a hairline of light runs out from the middle, then opens into a wedge as the halves part.
  const seamQ = R * 1.5;
  fx.shape(geodeSeam, {
    name: 'seam', size: (u) => seamQ * leaving(u), color: 'accent', color2: 'core', glow: 1, alpha: leaving,
    p: {
      half: R / seamQ, len: (u) => ease.outCubic(Math.min(1, (u * D) / tCrack)), hair: 0.012,
      open: (u) => Math.tan(Math.min(open(u * D), 1.4)),
      gap: (u) => (LIFT * R * ease.outCubic(Math.min(1, Math.max(0, (u * D - tOpen) / tSwing)))) / seamQ, bloom: fx.p.lightDepth,
    },
  });

  // ---- Light spills out of the split: a soft pool in glowing styles, and streaks thrown up in every style.
  if (!flat) {
    fx.shape(glow, {
      name: 'light', at: tOpen, dur: D - tOpen, size: [R * 1.5 * fx.p.lightDepth, R * 0.9 * fx.p.lightDepth], color: 'core', color2: 'accent', glow: 1,
      alpha: keys([0, 0], [0.18, 0.32], [0.6, 0.22], [1, 0]), p: { radius: 1, power: 2.4 },
    });
  }
  fx.sprites({
    name: 'light', at: tOpen + 0.05, sprite: 'spark', count: 10 * fx.p.lightDepth * fx.intensity * (calm ? 0.5 : 1), emit: 0.12, life: [0.2, 0.4],
    from: { shape: 'box', w: R * 1.5, h: 0.05, at: [0.1 * R, 0.1 * R] }, dir: Math.PI / 2, spread: 1.1, speed: [3 * k, 7 * k], drag: 4,
    size: [0.04, 0.07], aspect: [2.5, 4.5], sizeOver: ramp(1, 0.2), color: ['core', 'accent'], glow: 1,
  });

  // ---- Crystals thrown up out of the cavity, and the sparkle on them.
  fx.sprites({
    name: 'crystals', at: tOpen + 0.08, sprite: 'shard', count: fx.p.crystals * fx.intensity * (calm ? 0.5 : 1), emit: 0.15, life: [0.5, 0.9],
    from: { shape: 'box', w: R * 1.3, h: 0.1, at: [0.1 * R, 0.1 * R] }, dir: Math.PI / 2, spread: 1.5, speed: [1.5 * k, 3.5 * k], drag: 1.5, gravity: 5,
    size: [0.07 * k, 0.13 * k], aspect: [1.5, 2.6], rot: [0, Math.PI * 2], spin: [-4, 4], sizeOver: ramp(1, 0.3),
    color: ['accent', 'primary', 'core'], glow: 0.6,
  });
  fx.sprites({
    name: 'sparkle', at: tOpen + 0.1, sprite: 'flare', count: fx.p.sparks * fx.intensity, emit: 0.5, life: [0.3, 0.6],
    from: { shape: 'box', w: R * 1.6, h: R * 0.5, at: [0.1 * R, 0.4 * R] }, speed: [0.1, 0.5], drag: 2,
    size: [0.07 * k, 0.14 * k], sizeOver: bump(0.4), alphaOver: bump(0.4), spin: calm ? 0 : [-2, 2], color: ['core', 'accent', 'primary'], glow: 1,
  });

  // ---- A puff of pale dust lifts off the seam as it opens, lighter than the air, so a game's wind carries it.
  fx.sprites({
    name: 'dust', at: tCrack * 0.8, sprite: 'puff', count: fx.p.dust * fx.intensity * (calm ? 0.5 : 1), emit: 0.3, life: [0.7, 1.2],
    from: { shape: 'box', w: R * 1.6 * fx.p.dustSpread, h: 0.1, at: [0, 0.05 * R] }, dir: Math.PI / 2, spread: 0.9 + 0.4 * fx.p.dustSpread,
    speed: [0.3 * k, 0.9 * k], gravity: -0.6 * k, drag: 1.5,
    size: [0.14 * k, 0.26 * k], sizeOver: ramp(0.5, 1.6, ease.out), alphaOver: fade(0.1, 0.6), alpha: 0.6, color: ['primary', 'core'], glow: 0.2,
  });

  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.06 });
    fx.feel({ at: tOpen, shake: 0.16, zoom: 0.02 });
  }
  fx.sound('pop', { at: 0.05, volume: 0.5, pitch: 0.7 });
  fx.sound('sparkle', { at: tOpen + 0.05 });
  void tEnd;
}

export default defineEffect({
  id: 'earth.crystals',
  title: 'Geode cracking open',
  category: 'earth',
  kind: 'peel',
  objects: ['shell'],
  use: 'A rough stone is cracked open to show the crystals inside: play it centred on the stone when a player breaks a geode, opens a gem node or mines a crystal.',
  find: {
    en: ['geode', 'crystal', 'gem', 'mineral', 'crack open', 'cracking stone', 'rock split', 'mining', 'ore', 'loot reveal'],
    zh: ['晶洞', '水晶', '宝石', '矿石', '裂开', '开采', '岩石裂开'],
  },
  events: ['chest.open', 'item.drop'],
  timing: 'once',
  duration: D,
  extent: 3,
  center: [0, 0.6],
  extentMax: 6.5,
  source: 'crystals/shell-along-the-seam',
  params: {
    size: { default: 1.1, min: 0.6, max: 1.8, about: 'Half-width of the stone in units; 1.1 is about a character wide.' },
    swing: { default: 18, min: 8, max: 42, about: 'How far the halves swing apart on their hinge, in degrees; 42 throws the stone wide open.' },
    crackSpeed: { default: 1, min: 0.75, max: 1.8, about: 'How fast the crack runs and the halves part; 1.8 snaps open, 0.75 groans.' },
    lightDepth: { default: 1, min: 0.4, max: 2, about: 'How strongly light spills out of the split: its glow, its pool and its streaks.' },
    dust: { default: 10, min: 0, max: 24, about: 'Puffs of pale dust lifted off the seam; 0 for none.' },
    dustSpread: { default: 1, min: 0.5, max: 2, about: 'How wide the dust cloud spreads along and above the seam.' },
    crystals: { default: 7, min: 0, max: 16, about: 'Crystals thrown up out of the cavity; 0 for none.' },
    sparks: { default: 8, min: 0, max: 20, about: 'Sparkles glinting over the opening; 0 for none.' },
    roughness: { default: 1, min: 0, max: 2, about: 'How lumpy the stone outline is; 0 is a smooth dome.' },
    teeth: { default: 1, min: 0, max: 2, about: 'Depth of the crystal teeth lining the cut; 0 for none.' },
  },
  variants: {
    amethyst: {
      about: 'A purple geode with a deep violet glow and plenty of crystals.',
      colors: ['#8a4dff', '#3f1f7a', '#e0b8ff'], params: { crystals: 12, teeth: 1.6, lightDepth: 1.3 },
    },
    emerald: {
      about: 'A green gem nodule that parts slowly with a thick cloud of dust.',
      colors: ['#2fe08a', '#0e6b45', '#b6ffd6'], params: { crackSpeed: 0.8, dust: 18, dustSpread: 1.5 },
    },
    snap: {
      about: 'A small, quick split with a short flash of light and almost no dust, for a fast loot reveal.',
      params: { size: 0.7, crackSpeed: 1.7, dust: 3, swing: 28, sparks: 12 }, shake: 0.6,
    },
    boulder: {
      about: 'A huge rough boulder that groans open wide, throwing dust and rubble.',
      params: { size: 1.7, swing: 36, crackSpeed: 0.8, roughness: 1.8, dust: 22, dustSpread: 1.8, crystals: 12 }, shake: 2, pitch: 0.7,
    },
    goldDrops: {
      about: 'Flashing gold-lit crystal drops bursting and twinkling in a warm golden glow.',
      colors: ['#ffd700', '#e08b00', '#fff8d4'], scale: 1.3, speed: 1.15, intensity: 1.5, glow: 1.7, shake: 0,
      params: { size: 1.5, crackSpeed: 1.8, lightDepth: 2, dust: 0, crystals: 16, sparks: 20 },
      parts: {
        shell: { off: true }, seam: { off: true }, dust: { off: true },
        light: { size: 1.25, brightness: 1.6 },
        crystals: { size: 1.5, brightness: 1.35 },
        sparkle: { size: 1.55, brightness: 1.5 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
