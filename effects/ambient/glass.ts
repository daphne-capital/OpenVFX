import { TAU, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { blowpipe, furnaceMouth, gather } from '../../shapes/ambient-glass.ts';

type Param = 'gatherSize' | 'sag' | 'dripSpeed' | 'glowLevel' | 'spin' | 'pipeLength' | 'embers' | 'drips' | 'swirl';

/** The whole play, in seconds. A multiple of 1/3 s, so the stepped themes land on whole drawings. */
const D = 3;
/** The pipe is in the furnace, and the gather starts to lift, at this second. */
const DIP = 0.75;
/** The pipe has come up, the gather is out, and it begins to sag, at these seconds. */
const LIFT = 1.5;
const SAG_AT = 1.3;
/** Everything shrinks away from LEAVE to GONE. Nothing is drawn after GONE. */
const LEAVE = 2.5;
const GONE = 2.9;
/** Where the end of the pipe rests, and where the furnace mouth is. */
const REST: readonly [number, number] = [0.3, 0.3];
const MOUTH: readonly [number, number] = [0.3, -1.45];
/** The pipe slides in from the left over this many seconds. */
const ENTER = 0.3;

const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

/** The end of the pipe at second t: it comes in from the left, dips into the furnace and lifts the gather out. */
function tipAt(t: number): readonly [number, number] {
  const x = lerp(-0.6, REST[0], ease.inOut(clamp(t / 0.95)));
  const y = t < DIP
    ? lerp(0.5, -1.15, ease.inOut(t / DIP))
    : lerp(-1.15, REST[1], ease.outCubic(clamp((t - DIP) / (LIFT - DIP))));
  return [x, y];
}

/** The pipe's slope at second t, in radians below the horizontal going from the far end to the tip: steep in the dip, level once lifted. */
function slopeAt(t: number): number {
  return t < DIP ? lerp(0.62, 0.7, ease.smooth(t / DIP)) : lerp(0.7, 0.16, ease.outCubic(clamp((t - DIP) / (LIFT - DIP))));
}

/** 1 while everything stands, then 0 by GONE: the whole tableau shrinks away rather than fading. */
const standing = (t: number): number => 1 - ease.in(clamp((t - LEAVE) / (GONE - LEAVE)));

export default defineEffect({
  id: 'ambient.glass',
  title: 'Gather on the pipe',
  category: 'ambient',
  kind: 'liquid',
  objects: ['furnace', 'pipe'],
  use: 'A glassblower\'s first step, for a crafting bench, a workshop scene or a glass-making minigame: a pipe dips into a furnace, lifts a bright gather of glass and turns while it sags into a teardrop. Play it where the pipe ends up.',
  find: {
    en: ['glassblowing', 'molten glass', 'glass gather', 'blowpipe', 'furnace', 'glassmaking', 'crafting', 'forge', 'teardrop', 'hot glass'],
    zh: ['吹制玻璃', '熔融玻璃', '玻璃料', '吹管', '熔炉', '玻璃制作', '合成', '滴落'],
  },
  events: ['pickup.item', 'ui.ready'],
  timing: 'once',
  duration: D,
  // The pipe reaches well to the left, the furnace sits low and the bulb hangs between them.
  extent: 2.2,
  center: [-0.45, -0.3],
  extentMax: 3.2,
  elemental: true,
  source: 'glass/gather-on-the-pipe',
  params: {
    gatherSize: { default: 1, min: 0.6, max: 1.5, about: 'Size of the gather of glass on the pipe; 1 is about one unit across before it sags.' },
    sag: { default: 0.9, min: 0.3, max: 1.2, about: 'How far the mass sags into a teardrop once it hangs: 0.3 a slightly heavy ball, 1.2 a long drop.' },
    dripSpeed: { default: 1, min: 0.5, max: 2, about: 'How fast the mass sags and drips fall off it; 2 is twice as quick.' },
    glowLevel: { default: 1, min: 0.4, max: 1.6, about: 'How bright the glass and the furnace glow, and how bright the steady orange it settles to.' },
    spin: { default: 1.5, min: 0.5, max: 3, about: 'Turns the pipe makes each second.' },
    pipeLength: { default: 1, min: 0.6, max: 1.2, about: 'Length of the pipe, as a share of the usual length.' },
    embers: { default: 10, min: 0, max: 30, about: 'Sparks thrown up as the gather leaves the furnace; 0 for none.' },
    drips: { default: 2, min: 0, max: 5, about: 'Drops of glass that fall from the tip of the teardrop; 0 for none. Rounded to a whole number.' },
    swirl: { default: 0.5, min: 0, max: 1, about: 'Streaks of the second colour turning through the glass; 0 for plain glass.' },
  },
  variants: {
    cobalt: {
      about: 'Deep blue glass with pale streaks wound through it, a cooler furnace and fewer sparks.',
      colors: ['#2f6bff', '#9fd8ff', '#1b2fa8', '#5ad8ff'], params: { swirl: 0.8, embers: 6 },
    },
    ruby: {
      about: 'Dark red glass with golden streaks, hanging long and heavy, for a rich, slow pour of colour.',
      colors: ['#e0243c', '#ffb36b', '#7a0c24', '#ffd24a'], params: { sag: 1.15, swirl: 0.7, glowLevel: 1.25 }, speed: 0.85,
    },
    mini: {
      about: 'A small gather on a short pipe, quick and light, for a busy bench where many glasses are made.',
      params: { gatherSize: 0.65, pipeLength: 0.7, embers: 4, drips: 1, swirl: 0.25 }, speed: 1.3, volume: 0.6,
    },
    huge: {
      about: 'A big gather on a long pipe that sags slowly into a long teardrop, glowing hard, for a large piece.',
      params: { gatherSize: 1.45, pipeLength: 1.2, sag: 1.15, dripSpeed: 0.6, glowLevel: 1.5, embers: 22, drips: 4 }, scale: 0.8,
    },
    gob: {
      about: 'Just the glowing glass: no pipe and no furnace, for a gather that drops into a mould or floats in a scene.',
      parts: { pipe: { off: true }, furnace: { off: true } }, params: { sag: 1.1, drips: 3 },
    },
    moltenDrop: {
      about: 'A single small drop of molten glass that hangs, stretches and lets go, slowly dimming from white-hot to orange as it cools.',
      colors: ['#ff8a1f', '#ffd27a', '#b83a0a', '#fff1c2'], parts: { pipe: { off: true }, furnace: { off: true } },
      params: { gatherSize: 0.7, sag: 1.2, dripSpeed: 0.6, glowLevel: 0.8, embers: 0, drips: 1, swirl: 0 }, speed: 0.8,
    },
    dripSpark: {
      about: 'A bead of molten glass stretches into a bright orange drip as gold sparks fly up around it.',
      colors: ['#ff681c', '#ffbb32', '#f3410c', '#fff4be'],
      parts: {
        pipe: { off: true }, furnace: { off: true },
        embers: { size: 1.2, offset: [0, 0.39], delay: 0.28, speed: 1.08 }, drips: { size: 2.1 },
      },
      params: { gatherSize: 0.76, sag: 1.2, dripSpeed: 1.9, glowLevel: 0.8, embers: 17, drips: 3, swirl: 0.25 }, speed: 1.35,
    },
    coolingDrips: {
      about: 'White-hot glass stretches and sheds a string of molten beads as it cools to deep amber.',
      colors: ['#913419', '#f88c32', '#74271b', '#fff4bb'],
      parts: { pipe: { off: true }, furnace: { off: true }, drips: { size: 1.9 } },
      params: { gatherSize: 0.8, sag: 1.1, dripSpeed: 2, glowLevel: 0.45, embers: 0, drips: 3, swirl: 0.3, spin: 0.75 },
      speed: 0.7, scale: 1.15, glow: 0.55,
    },
    coolingMatte: {
      about: 'A gather of glowing molten glass that dims and cools into a dull, matte charcoal-amber finish.',
      colors: ['#5c4c46', '#2e2a2c', '#3d3738', '#ffb338'],
      parts: { pipe: { off: true }, furnace: { off: true }, haze: { off: true } },
      params: { gatherSize: 1.05, sag: 0.65, dripSpeed: 0.8, glowLevel: 0.4, embers: 3, drips: 0, swirl: 0.35 },
      glow: 0.35, speed: 0.85,
    },
    fadingGlow: {
      about: 'A bead of hot glass cools from pale gold to deep red as its amber glow fades.',
      colors: ['#58130c', '#ef641b', '#a72c12', '#ffe496'],
      parts: { pipe: { off: true }, furnace: { off: true }, haze: { size: 1.45 } },
      params: { gatherSize: 1.25, sag: 0.3, dripSpeed: 0.5, glowLevel: 0.4, embers: 0, drips: 0, swirl: 0, spin: 0.5 },
      speed: 0.7, volume: 0,
    },
  },
  build(fx) {
    const S = 1.3 * fx.p.gatherSize;
    const n = fx.intensity;
    const spin = fx.p.spin;
    const drips = Math.round(fx.p.drips);
    const level = fx.p.glowLevel;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    // Flat themes draw smaller marks bigger so they read; the gather is large already, the sparks are not.
    const chunk = fx.look.chunk;

    // How hot the glass is: white-hot as it leaves the furnace, then it settles to a steady orange, as bright as the
    // glow level says.
    const settle = Math.min(0.55, 0.2 * level);
    const heat = (t: number): number => settle + (1 - settle) * (1 - ease.smooth(clamp((t - 1.2) / 1.35)));
    // How far the mass has sagged at second t.
    const sagAt = (t: number): number => fx.p.sag * ease.smooth(clamp(((t - SAG_AT) * fx.p.dripSpeed) / 1.35));
    // Where the bottom of the bulb hangs at the end, in world units, for the drips.
    const hangY = REST[1] - (0.72 * fx.p.sag + 0.38) * S;
    const dripAt = Math.min(1.9, SAG_AT + 1.1 / fx.p.dripSpeed);

    // ---- the furnace: its mouth glows low in the scene, flares as the pipe goes in and settles to a steady glow.
    // Soft themes draw it as light; flat themes draw it as a solid, smaller as it leaves.
    const mouthAt = (u: number): number => u * D;
    fx.shape(furnaceMouth, {
      name: 'furnace', pos: [MOUTH[0], MOUTH[1]], size: [(u) => 0.92 * standing(mouthAt(u)), (u) => 0.7 * standing(mouthAt(u))],
      color: 'secondary', color2: 'core', color3: 'accent', glow: 0.8,
      p: {
        heat: (u) => Math.min(1, (0.5 + 0.35 * Math.exp(-Math.pow((mouthAt(u) - 1.1) / 0.5, 2))) * (0.5 + 0.5 * level)),
        frame: 0.2,
        bloom: 0.9 * level,
      },
    });

    // ---- the haze: a soft pool of heat round the gather, and a light for the games that have one.
    if (soft) {
      fx.shape(glow, {
        name: 'haze', at: DIP, pos: (u) => {
          const t = DIP + u * (D - DIP);
          const tip = tipAt(t);
          return [tip[0], tip[1] - 0.45 * S];
        },
        size: (u) => 1.2 * S * standing(DIP + u * (D - DIP)) * (0.6 + 0.4 * ease.outCubic(clamp(u * 3))),
        color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => {
          const t = DIP + u * (D - DIP);
          return Math.min(0.9, 0.5 * (0.3 + 0.7 * heat(t)) * level * ease.smooth(clamp((t - 0.9) / 0.4)));
        },
        p: { power: 1.7 },
      });
    }
    fx.light({
      name: 'haze', at: DIP, pos: [REST[0], REST[1] - 0.3], color: 'primary', radius: 3 * S + 1,
      intensity: (u) => {
        const t = DIP + u * (D - DIP);
        return 1.4 * level * (0.3 + 0.7 * heat(t)) * standing(t) * ease.smooth(clamp((t - 0.8) / 0.5));
      },
    });

    // ---- the pipe: it comes in, dips, lifts and turns on its own axis. Its far end is a mouthpiece.
    const half = 1.1 * fx.p.pipeLength;
    fx.shape(blowpipe, {
      name: 'pipe',
      pos: (u) => {
        const t = u * D;
        const tip = tipAt(t);
        const a = slopeAt(t);
        const k = standing(t) * ease.out(clamp(t / ENTER));
        return [tip[0] - half * k * Math.cos(a), tip[1] + half * k * Math.sin(a)];
      },
      rot: (u) => -slopeAt(u * D),
      size: [(u) => half * standing(u * D) * ease.out(clamp((u * D) / ENTER)), (u) => 0.22 * standing(u * D) * ease.out(clamp((u * D) / ENTER))],
      color: 'accent', color2: 'core', color3: 'secondary', glow: 0.2,
      p: {
        thick: 0.55,
        turn: (u) => u * D * spin * TAU,
        heat: (u) => 0.9 * Math.min(1, (u * D) / 0.8) * (0.25 + 0.75 * heat(u * D)),
        bands: 1,
      },
    });

    // ---- the gather: it grows on the end of the pipe as it comes out of the furnace, then sags as it turns, its
    // glow settling from white to a steady orange.
    const rest = D - DIP + 0;
    const gt = (u: number): number => DIP + u * rest;
    fx.shape(gather, {
      name: 'glass', at: DIP,
      pos: (u) => {
        const tip = tipAt(gt(u));
        return [tip[0], tip[1] - 0.35 * S];
      },
      size: (u) => {
        const t = gt(u);
        const grow = 0.3 + 0.7 * ease.outCubic(clamp((t - DIP) / 0.75));
        return S * grow * standing(t);
      },
      color: 'primary', color2: 'core', color3: 'secondary', glow: 0.9,
      p: {
        radius: 0.42,
        sag: (u) => sagAt(gt(u)),
        heat: (u) => heat(gt(u)),
        swirl: fx.p.swirl,
        turn: (u) => gt(u) * spin * TAU * 0.5,
        bloom: 0.9 * level,
      },
    });

    // ---- sparks thrown up as the gather leaves the furnace, and shed from the hot mass.
    const spark = {
      sprite: 'spark', size: [0.05, 0.1], glow: 1, color: ['core', 'primary', 'accent', 'secondary'],
      sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.7, 0.7], [1, 0]) : fall(0.4), ...(flat ? {} : { alphaOver: fall(0.5) }),
    } as const;
    fx.sprites({
      ...spark, name: 'embers', at: 0.8, count: fx.p.embers * n, emit: 0.8, life: [0.6, 1.1],
      from: { shape: 'box', w: 0.9, h: 0.2, at: [MOUTH[0], MOUTH[1] + 0.25] }, dir: Math.PI / 2, spread: 0.9, speed: [0.5 * chunk, 1.5 * chunk],
      gravity: -0.3, drag: 1, aspect: [1, 2.2],
    });
    fx.sprites({
      ...spark, name: 'embers', at: LIFT - 0.1, count: fx.p.embers * 0.3 * n, emit: 0.9, life: [0.4, 0.6],
      from: { shape: 'disc', r: 0.4 * S, at: [REST[0], REST[1] - 0.3 * S] }, dir: Math.PI / 2, spread: 1.6, speed: [0.2, 0.6], gravity: -0.1,
      drag: 1, size: [0.04, 0.08], aspect: [1, 1.8],
    });

    // ---- drops of glass that fall from the point of the teardrop once it has sagged.
    if (drips > 0) {
      fx.sprites({
        name: 'drips', sprite: 'mote', at: dripAt, count: drips * n, emit: 0.5, life: [0.4, 0.45],
        from: { shape: 'disc', r: 0.05 * S, at: [REST[0], hangY] }, speed: 0, gravity: 5 * fx.p.dripSpeed,
        size: [0.07, 0.11], sizeOver: pix || flat ? keys([0, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.7], [0.1, 1], [0.8, 0.8], [1, 0.1]),
        aspect: [1.4, 1.9], rot: 'velocity', color: ['core', 'primary', 'primary'], glow: 1,
      });
    }

    fx.sound('whoosh', { at: 0.1, volume: 0.45 });
    fx.sound('rise', { at: 0.8, volume: 0.5 });
    fx.sound('sparkle', { at: LIFT, volume: 0.3 });
  },
});
