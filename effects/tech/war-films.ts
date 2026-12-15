import { bump, defineEffect, ease, fall, hash01, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { bayDoor } from '../../shapes/tech-war-films.ts';

type Params =
  | 'dropTime' | 'shakeAmp' | 'frameRate' | 'wobbles' | 'daylight' | 'dark' | 'vignette' | 'splash' | 'splashSize' | 'haze';

/** Seconds from the ramp locking down to the end: the splash, and the frame steadying as the boot lands. */
const AFTER = 0.8;
const TINY = 0.002;

/** Both versions share one builder; `calm` is the reduced-motion one: the frame holds still and the splash is a slow ring. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { dropTime, shakeAmp, frameRate, wobbles, daylight, dark, vignette, splashSize } = fx.p;
  const daylightTint = fx.p.haze;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const land = dropTime;
  const seed = Math.floor(fx.rand.next() * 1000);

  // How wild the frame still is: full while the ramp comes down, steadying over the last stretch before the boot lands.
  const wild = (t: number): number => (t < land - 0.25 ? 1 : Math.max(0, (land + 0.15 - t) / 0.4));
  // The frame holds one hand-held position for a whole picture (frameRate a second), then jumps to the next.
  const shake = (axis: number) => (u: number): number => {
    if (calm) return 0;
    const t = u * fx.duration;
    const step = Math.floor(t * frameRate);
    // Each shake pulse is also a lurch of the whole frame: the frame sways once per pulse, the way a boat does.
    const lurch = Math.sin((Math.PI * wobbles * t) / land + axis * 1.3) * 0.03;
    return ((hash01(step, seed, axis) * 2 - 1) * 0.04 + lurch) * shakeAmp * wild(t) * Math.sqrt(fx.intensity);
  };
  // The slit of daylight widens as the ramp comes down, quick at first and settling as it locks.
  const open = (u: number): number => {
    const t = u * fx.duration;
    return 0.06 + (daylight - 0.06) * ease.outCubic(Math.min(1, Math.max(0, t / land)));
  };
  // The cover thins away once the ramp is down: it stays whole at the start and fades with the dust of the landing.
  const cover = (u: number): number => {
    const t = u * fx.duration;
    return t < land ? 1 : Math.max(0, 1 - (t - land) / AFTER);
  };

  // The steel is the theme's dark ink unless the game recolours it, when it takes the game's colours.
  const steel = fx.recoloured('frame');
  fx.post(bayDoor, {
    name: 'frame', color: steel ? 'primary' : 'dark', color2: steel ? 'secondary' : 'ink', color3: 'accent', alpha: (u) => cover(u) ** 0.6,
    p: { open, cx: shake(1), cy: shake(2), dark: dark, vig: vignette, lip: 0.025 * fx.look.chunk, haze: daylightTint },
  });

  // ---- The first boot lands on wet sand: a ring spreads over the ground and spray jumps up and falls back.
  const R = splashSize;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', space: 'ground', at: land, dur: 0.4, size: 1.6 * R * k, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.2, 0.95, ease.outCubic), width: ramp(0.3, 0.06, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', space: 'ground', at: land, dur: calm ? 0.7 : 0.45, size: 1.6 * R * k, color: 'accent', color2: 'core', glow: 0.8,
      alpha: calm ? keys([0, 0], [0.2, 0.7], [1, 0]) : fall(0.2, ease.out),
      p: { radius: ramp(0.2, 0.95, ease.outCubic), width: ramp(0.2, 0.03, ease.out) },
    });
  }
  const n = fx.p.splash * fx.intensity;
  fx.sprites({
    name: 'spray', at: land, loop: false, sprite: 'mote', count: n, life: [0.35, 0.7], from: { shape: 'disc', r: 0.25 * R },
    dir: Math.PI / 2, spread: calm ? 0.5 : 1.3, speed: calm ? [1, 2.2] : [2.5, 5.5], gravity: 10, drag: 0.4,
    size: [0.05 * R, 0.1 * R], sizeOver: fall(0.5), color: ['core', 'accent', 'primary'], glow: 0.9,
  });
  fx.sprites({
    name: 'foam', at: land, loop: false, sprite: 'puff', count: n * 0.4, life: [0.4, 0.65], from: { shape: 'ring', r: 0.4 * R },
    speed: [0.6, 1.6], drag: 3, size: [0.18 * R, 0.3 * R], sizeOver: bump(0.35), alphaOver: keys([0, 0.8], [1, 0]),
    color: ['secondary', 'accent'], glow: 0.3,
  });

  // The judder: a hand-held shudder for each pulse, down to nothing as the boot lands.
  if (!calm) {
    const pulses = Math.round(wobbles);
    for (let i = 0; i < pulses; i += 1) {
      const t = (land * (i + 0.5)) / pulses;
      fx.feel({ at: t, shake: shakeAmp * (0.35 + 0.35 * hash01(i, seed, 7)) * wild(t) });
    }
    fx.feel({ at: land, shake: shakeAmp * 0.5, zoom: 0.01 });
  }
  fx.sound('heavy', { at: land * 0.5, volume: 0.6, pitch: 0.7 });
  fx.sound('pop', { at: land, volume: 0.8 });
}

export default defineEffect({
  id: 'tech.war-films',
  title: 'Ramp drop jitter',
  category: 'tech',
  use: 'A landing craft lowers its ramp: the whole frame judders hand-held behind a steel bay door while daylight opens, until the first boot splashes onto sand. Play it over the scene, with the origin at the landing spot.',
  find: {
    en: ['ramp drop', 'landing craft', 'war film', 'handheld shake', 'beach landing', 'camera jitter', 'door opens', 'boat ramp'],
    zh: ['登陆艇', '战争片', '手持抖动', '舱门放下', '抢滩登陆', '镜头抖动'],
  },
  events: ['spawn', 'level.start'],
  timing: 'once',
  duration: 2.6,
  extent: 3,
  extentMax: 3.4,
  params: {
    dropTime: { default: 1.4, min: 0.8, max: 1.8, about: 'Seconds the ramp takes to come down before the first boot lands; low drops it fast, high is a slow, tense lowering.' },
    shakeAmp: { default: 1, min: 0, max: 2, about: 'How hard the frame judders: 0 holds it still, 2 shakes it twice as far and twice as hard.' },
    frameRate: { default: 12, min: 6, max: 24, about: 'How many times a second the frame jumps to a new hand-held position: low is a juddering stutter, high a smoother wobble.' },
    wobbles: { default: 9, min: 3, max: 16, about: 'Camera shake pulses, and lurches of the frame, while the ramp comes down. Rounded to a whole number in the shake.' },
    daylight: { default: 0.9, min: 0.5, max: 1.3, about: 'How wide the slit of daylight opens, as a share of the screen height: 1.3 opens past the screen and shows the whole picture.' },
    dark: { default: 0.9, min: 0.4, max: 1, about: 'How solid the steel bay door is over the picture: 0.4 lets the scene show through.' },
    vignette: { default: 0.5, min: 0, max: 1, about: 'How dark the hull is in the corners of the frame; 0 for none.' },
    haze: { default: 0.32, min: 0, max: 0.7, about: 'How strongly the slit of daylight tints the picture with the accent colour; 0 leaves the scene as it is.' },
    splash: { default: 22, min: 0, max: 40, about: 'Drops of spray thrown up when the first boot lands; 0 for none.' },
    splashSize: { default: 1, min: 0.5, max: 2, about: 'Size of the splash, its ring and its spray.' },
  },
  variants: {
    dawn: {
      about: 'A pale grey dawn landing, cold steel and a washed-out sky.',
      colors: ['#7f8c99', '#2b3640', '#dfe9f2'], params: { daylight: 0.7 },
    },
    shellfire: {
      about: 'A frantic approach under fire: a violent fast judder and a thick hull vignette.',
      params: { shakeAmp: 1.8, frameRate: 18, wobbles: 15, vignette: 1 }, shake: 1.4,
    },
    calm: {
      about: 'A slow, steady lowering with a gentle sway and a small clean splash, for the quiet before the fight.',
      params: { shakeAmp: 0.3, frameRate: 7, dropTime: 1.8, splash: 8, splashSize: 0.6 }, volume: 0.5,
    },
    openBay: {
      about: 'A wide open bay: the door barely covers the scene, so the shaking picture shows right through it.',
      params: { dark: 0.45, daylight: 1.3, vignette: 0.2 }, parts: { ring: { off: true } },
    },
  },
  source: 'war-films/ramp-drop-jitter',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
