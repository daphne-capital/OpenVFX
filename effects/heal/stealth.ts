import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { cuttleSkin, cuttleWave, stripePatch } from '../../shapes/heal-stealth.ts';

/** One cycle. 5 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 5;
// Seconds before the dark wave enters at the head: the pebble is under the head by then.
const START = 0.2;
// The wave runs from beyond the head (a = -0.15) to this far past the tail at its largest lag, so the stripes, which
// trail it by `skinLag`, have always left the tail when it is over.
const WAVE_FROM = -0.45;
const WAVE_TO = 1.65;
// The quad of the animal: its half-size in units at bodySize 1.
const QUAD = 1.7;
// Where the pebble and the pattern lie, below the belly, in units at bodySize 1.
const FLOOR = -0.92;

export default defineEffect({
  id: 'heal.stealth',
  title: 'Cuttlefish skin wave',
  category: 'heal',
  use: 'A creature takes on the pattern of what it passes: a stealth or camouflage state, a disguise or a hide-in-plain-sight buff. Play it on the creature, facing right, and stop it when the disguise ends.',
  find: {
    en: ['cuttlefish', 'camouflage', 'stealth', 'skin wave', 'chromatophore', 'disguise', 'copy pattern', 'invisibility', 'hide', 'mimic'],
    zh: ['乌贼', '伪装', '隐身', '变色', '皮肤波纹', '拟态', '迷彩'],
  },
  events: ['buff.defense'],
  timing: 'reactive',
  duration: PERIOD,
  release: 0.5,
  extent: 2.9,
  center: [-0.3, -0.3],
  // Body, pebble and patch all scale with bodySize (1.5), and the patch with castSize (1.2): the patch drifts out to
  // about 4.6 units behind the tail.
  extentMax: 4.9,
  params: {
    waveSpeed: { default: 1, min: 0.7, max: 2.4, about: 'How fast the dark wave runs from head to tail and the pattern rolls off after it: 0.7 a slow swell, 2.4 a flick.' },
    stripes: { default: 5, min: 2, max: 10, about: 'Stripes along the body, and across the pebble and the pattern left on the sand. Rounded to a whole number.' },
    skinLag: { default: 0.2, min: 0, max: 0.5, about: 'How far behind the wave the skin takes the pattern, as a share of the body: 0 the stripes appear in the wave itself, 0.5 half a body late. The game can drive it live with handle.set("lag", n).' },
    bodySize: { default: 1, min: 0.6, max: 1.5, about: 'Size of the animal, its pebble and its pattern together; 1 is about two and a half units long.' },
    slant: { default: 0.5, min: -1, max: 1, about: 'How the stripes lean: 0 upright bars, negative leaning toward the tail, 1 leaning toward the head.' },
    waveWidth: { default: 0.2, min: 0.08, max: 0.36, about: 'Width of the dark wave as a share of the body: 0.08 a thin ripple, 0.36 a broad shadow.' },
    stripeWidth: { default: 0.45, min: 0.25, max: 0.7, about: 'Thickness of each stripe as a share of the gap between stripes: 0.25 fine lines, 0.7 heavy bars.' },
    hold: { default: 0.4, min: 0, max: 0.5, about: 'Seconds the finished pattern is held before it rolls off the tail: 0 rolls off the moment the wave has passed.' },
    flecks: { default: 14, min: 0, max: 30, about: 'Flecks of pattern that shake off the tail as it rolls onto the sand: 0 for none.' },
    castSize: { default: 0.8, min: 0.3, max: 1.2, about: 'Radius in units of the striped patch the pattern leaves on the sand.' },
  },
  variants: {
    reef: {
      about: 'A reef dweller: a tight mesh of fine green stripes and a quick, thin wave.',
      colors: ['#3fd9b0', '#157a63', '#ffe27a'], params: { stripes: 9, stripeWidth: 0.3, waveWidth: 0.08, waveSpeed: 1.6 },
    },
    ink: {
      about: 'A heavy ink-and-bone cuttlefish: a few broad dark bars and a slow wide shadow of a wave.',
      colors: ['#e8dcc4', '#2c2a33', '#9a6a3a'], params: { stripes: 3, stripeWidth: 0.6, waveWidth: 0.3, waveSpeed: 0.8 }, particleSize: 1.3,
    },
    flash: {
      about: 'A fast signal: a small animal that flicks the wave through at once and sheds a spray of flecks.',
      params: { waveSpeed: 2.4, skinLag: 0, hold: 0, flecks: 30, bodySize: 0.7 },
    },
    drowsy: {
      about: 'A slow dreamy change: the stripes arrive far behind a lazy wave and are held long.',
      params: { waveSpeed: 0.7, skinLag: 0.5, hold: 0.5, slant: -0.8 }, speed: 0.9,
    },
    bare: {
      about: 'Only the animal and its wave: no pebble, no pattern left on the sand and no flecks.',
      parts: { pebble: { off: true }, cast: { off: true }, flecks: { off: true } },
    },
  },
  source: 'stealth/cuttlefish-skin-wave',
  build(fx) {
    const s = fx.p.bodySize;
    const Q = QUAD * s;
    const n = fx.intensity;
    const cnt = Math.round(fx.p.stripes);
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;

    // ---- the timeline, in seconds of one cycle. The wave runs head to tail, the skin holds its pattern, then the pattern
    // is shed from the head backward and lands on the sand behind the tail.
    const wave = 1.4 / fx.p.waveSpeed;
    const shedAt = START + wave + fx.p.hold;
    const shedLen = 0.5 * wave + 0.25;
    const castEnd = shedAt + shedLen + 0.55;
    const clock = (u: number): number => u * PERIOD;
    // The skin takes the pattern that far behind the wave; read live, so the game can change it while it plays.
    const lag = (): number => Math.min(0.5, Math.max(0, fx.input('lag', fx.p.skinLag)));
    const waveA = (t: number): number => WAVE_FROM + (WAVE_TO - WAVE_FROM) * ease.inOut(clamp01((t - START) / wave));
    const takeA = (t: number): number => waveA(t) - lag();
    const shedA = (t: number): number => -0.1 + 1.3 * ease.inOut(clamp01((t - shedAt) / shedLen));

    // Colours. The mantle is the main colour with its stripes in the deeper one; the wave takes the third and its lit
    // edge the hot centre; the eye is the third as well. A recolour reaches all four roles.
    const stripe = { stripe: fx.p.stripeWidth, count: cnt, slant: fx.p.slant };
    const hull = { len: 0.8, hgt: 0.32, fin: 0.035, tilt: 0.1 };
    const shrinkOut = keys([0, 1], [0.35, 0]);
    const close = { size: (e: number): number => 1 - ease.in(e) };
    const flecksPaint: readonly Role[] = ['accent', 'secondary', 'primary'];

    // ---- the soft pool of light the animal sits in: it swells as the wave passes
    if (soft) {
      fx.shape(glow, {
        name: 'glow', pos: [-0.1 * s, 0], size: [1.15 * Q, 0.75 * Q], color: 'primary', color2: 'core', glow: 1, p: { power: 1.7 },
        alpha: (u) => 0.04 + 0.14 * keys([0, 0], [START / PERIOD, 0], [(START + 0.6 * wave) / PERIOD, 1], [(shedAt + shedLen) / PERIOD, 0.5], [(castEnd) / PERIOD, 0], [1, 0])(u),
        close: { alpha: (e) => 1 - ease.out(e) },
      });
    }
    fx.light({
      name: 'glow', color: 'primary', radius: 3.4 * s + 0.8, pos: [0, 0],
      intensity: (u) => 0.25 + 0.45 * keys([0, 0], [START / PERIOD, 0], [(START + 0.6 * wave) / PERIOD, 1], [(shedAt + shedLen) / PERIOD, 0.5], [castEnd / PERIOD, 0], [1, 0])(u),
    });

    // ---- the pebble: it slides in from ahead, passes beneath the animal and is gone before the tail. It is the pattern's
    // source, so it carries the animal's own stripes. It grows in and shrinks out, solid, rather than fading.
    fx.shape(stripePatch, {
      name: 'pebble', space: 'ground',
      size: (u) => 0.525 * s * ease.out(clamp01(clock(u) / 0.25)) * (1 - ease.in(clamp01((clock(u) - 1.75) / 0.3))),
      pos: (u) => [(2.05 - 2.05 * clamp01(clock(u) / 2)) * s, FLOOR * s],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: {
        radius: 0.8,
        count: Math.max(3, Math.round(cnt * 0.6)), stripe: fx.p.stripeWidth, slant: fx.p.slant, base: 1, phase: (u) => clock(u) * 0.9,
      },
      close,
    });

    // ---- the animal: mantle, head, arms and a frilled fin, with the stripes between the shed edge and the take edge
    fx.shape(cuttleSkin, {
      name: 'mantle', size: Q, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...hull, ...stripe, take: (u) => takeA(clock(u)), shed: (u) => shedA(clock(u)) },
      close,
    });

    // ---- the dark wave over it, cut to the same outline
    fx.shape(cuttleWave, {
      name: 'wave', size: Q, color: 'accent', color2: 'core', glow: 0,
      p: { ...hull, wave: (u) => waveA(clock(u)), band: fx.p.waveWidth },
      close,
    });

    // ---- the pattern rolling off: a patch of the same stripes grows from the tail onto the sand, slides away behind and
    // shrinks. Only the stripes are drawn, as a pattern laid on the ground.
    const castSize = fx.p.castSize * s;
    fx.shape(stripePatch, {
      name: 'cast', space: 'ground',
      size: (u) => {
        const t = clock(u);
        if (t < shedAt || t > castEnd) return 0;
        return castSize * 1.25 * ease.out(clamp01((t - shedAt) / shedLen)) * (1 - ease.in(clamp01((t - shedAt - shedLen) / 0.55)));
      },
      pos: (u) => [(-1.3 - 0.9 * clamp01((clock(u) - shedAt - 0.6 * shedLen) / 1.2)) * s, FLOOR * s],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: {
        radius: 0.8,
        count: Math.max(3, Math.round(cnt * 0.8)), stripe: fx.p.stripeWidth, slant: fx.p.slant, base: 0, phase: (u) => -(clock(u) - shedAt) * 0.5,
      },
      close,
    });

    // ---- flecks of pattern that shake off the tail as it leaves and fall to the sand (the game's gravity reaches them)
    fx.sprites({
      name: 'flecks', sprite: 'shard', at: shedAt, count: fx.p.flecks * n, emit: shedLen, life: [0.5, 0.8],
      from: { shape: 'box', w: 0.3 * s, h: 0.9 * s, at: [-1.15 * s, 0] }, dir: Math.PI * 1.05, spread: 0.9, speed: [0.7, 1.7], gravity: 1.5, drag: 0.8,
      size: [0.05, 0.1], sizeOver: keys([0, 1], [0.7, 1], [1, 0]), aspect: [1, 2], rot: [0, 6.28],
      alphaOver: pix || flat ? undefined : fade(0.1, 0.4), color: flecksPaint, glow: 0.6, close: { size: shrinkOut },
    });

    fx.sound('sweep', { at: START, volume: 0.5 });
    fx.sound('sparkle', { at: shedAt, volume: 0.35 });
  },
});
