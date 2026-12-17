import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';

type Param = 'bed' | 'strings' | 'tension' | 'force' | 'ripples' | 'hum' | 'stringWidth' | 'wavelength' | 'motes';

/** Seconds the whole play lasts. */
const LENGTH = 1.8;
/** Seconds between one ripple ring and the next. */
const GAP = 0.11;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The string bed hit in its middle. `calm` is the reduced-motion version: the same rings cross the same strings, but the
 * strings only bow once and settle (no ringing back and forth), and nothing shakes.
 */
function strike(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.bed;
  const k = Math.sqrt(fx.intensity);
  const n = Math.round(fx.p.strings);
  const rings = Math.round(fx.p.ripples);
  // How fast the wave crosses the bed, and how tight its crests sit. A taut bed carries it quickly.
  const speed = 3.4 * fx.p.tension;
  const lambda = 0.8 * fx.p.wavelength / Math.sqrt(fx.p.tension);
  const wavenumber = (2 * Math.PI) / lambda;
  // Strongest bow of a string, in units. The ball's speed sets it; a wider bed bows a little more.
  const amp = 0.15 * fx.p.force * Math.sqrt(k) * Math.min(1.3, 0.75 + 0.25 * R);
  // The ringing that is left once the wave has passed: its pitch follows the tension, its length is `hum`.
  const omega = calm ? 0 : 2 * Math.PI * 3.6 * Math.sqrt(fx.p.tension);
  const hum = fx.p.hum;
  const phase = fx.rand.next() * 0.4;

  /** How far the string is pushed sideways at distance `r` from the strike, `x` along it, `t` seconds in. */
  const bow = (r: number, x: number, half: number, t: number): number => {
    const behind = speed * t - r;
    // A sharp crest at the front, trailing back into a wake that dies down.
    const env = behind >= 0 ? Math.exp(-behind / (0.45 + 0.25 * lambda)) : Math.exp(-(behind * behind) / 0.05);
    const travelling = (amp / (1 + 0.55 * r)) * env * Math.sin(wavenumber * behind);
    // Once the wave has gone by, the whole string rings on and dies away.
    const arrive = r / speed;
    const settle = smooth(arrive, arrive + 0.2, t) * Math.exp(-Math.max(0, t - arrive) / hum);
    const ring = calm ? Math.exp(-Math.max(0, t - arrive) / (hum * 0.5)) * 0.3 : Math.sin(omega * (t - arrive) + phase * 6);
    const standing = 0.55 * amp * Math.cos((Math.PI * x) / (2 * half)) * settle * ring;
    return travelling + standing;
  };

  const flat = fx.look.solid > 0;
  // The ribbons share the frame's vertex budget (12 a segment): fewer segments as the bed gets more strings.
  const ribbons = 2 * n + (flat ? 0 : 2 * Math.ceil(n / 2));
  const segs = Math.max(12, Math.min(40, Math.floor(5400 / (12 * ribbons))));
  const gauge = 0.042 * fx.p.stringWidth;
  const line = (offset: number, across: boolean) => (s: number, u: number): [number, number] => {
    const half = Math.sqrt(Math.max(0.01, R * R - offset * offset));
    const along = (s * 2 - 1) * half;
    const t = u * LENGTH;
    const d = bow(Math.hypot(along, offset), along, half, t);
    return across ? [offset + d, along] : [along, offset + d];
  };
  // One string's blur: the lens it sweeps while it rings, a dim band as wide as the bow it is making now.
  const sweep = (offset: number, across: boolean) => {
    const half = Math.sqrt(Math.max(0.01, R * R - offset * offset));
    return (s: number, u: number): [number, number] => {
      const along = (s * 2 - 1) * half;
      const t = u * LENGTH;
      const d = 0.5 * bow(Math.hypot(along, offset), along, half, t);
      return across ? [offset + d, along] : [along, offset + d];
    };
  };

  const offsets = Array.from({ length: n }, (_, i) => ((i + 1) / (n + 1) * 2 - 1) * R * 0.92);
  const pixel = fx.look.theme.pixel > 0;
  const stringAlpha = keys([0, 0], [0.04, 0.85], [0.5, 0.8], [0.8, 0.5], [0.9, 0]);
  const stringWidth = keys([0, gauge * (flat ? 1.3 : 1)], [0.72, gauge * (flat ? 1.3 : 1)], [0.9, 0]);

  // The strings: the bed's tension lines, straight up and down in the second colour, side to side in the third. They
  // carry the wave, then ring on and go slack.
  offsets.forEach((o) => {
    fx.ribbon({
      name: 'strings', dur: LENGTH, loop: false, path: line(o, true), head: 1, tail: 0, width: stringWidth, taper: () => 1,
      color: 'secondary', alpha: stringAlpha, glow: 0.5, segments: segs,
    });
    fx.ribbon({
      name: 'strings', dur: LENGTH, loop: false, path: line(o, false), head: 1, tail: 0, width: stringWidth, taper: () => 1,
      color: 'accent', alpha: stringAlpha, glow: 0.5, segments: segs,
    });
  });

  // The ring-down: a faint lens round each string where it is shaking, dimmer than the string, so the bed reads as
  // vibrating lines. Soft themes only: a flat theme cannot draw faint paint, and a solid blur would hide the strings.
  if (!flat) {
    const blurAlpha = keys([0, 0], [0.12, 0.3], [0.5, 0.3], [0.88, 0]);
    offsets.forEach((o, i) => {
      if (i % 2 !== 0) return;
      fx.ribbon({
        name: 'blur', dur: LENGTH, loop: false, path: sweep(o, true), head: 1, tail: 0, width: keys([0, 0.05], [0.88, 0.02], [0.9, 0]),
        taper: (s) => 0.3 + 0.7 * Math.sin(Math.PI * s), color: ['secondary', 'primary', 'secondary'], alpha: blurAlpha, glow: 1, segments: segs,
      });
      fx.ribbon({
        name: 'blur', dur: LENGTH, loop: false, path: sweep(o, false), head: 1, tail: 0, width: keys([0, 0.05], [0.88, 0.02], [0.9, 0]),
        taper: (s) => 0.3 + 0.7 * Math.sin(Math.PI * s), color: ['accent', 'primary', 'accent'], alpha: blurAlpha, glow: 1, segments: segs,
      });
    });
  }

  // The ripples: rings leaving the strike one after another, crossing the bed at the wave's speed and thinning away at
  // its rim.
  const quad = R * 1.12;
  const cross = R / speed;
  for (let i = 0; i < rings; i += 1) {
    const at = i * GAP;
    const dur = Math.min(LENGTH - at - 0.05, cross * 1.04);
    const fade = rings > 1 ? 1 - 0.55 * (i / (rings - 1)) : 1;
    const hue = (['primary', 'accent', 'secondary'] as const)[i % 3] ?? 'primary';
    fx.shape(ring, {
      name: 'ripples', at, dur, loop: false, size: quad, color: hue, color2: i === 0 ? 'core' : hue, glow: 1,
      alpha: keys([0, 0.95 * fade], [0.5, 0.75 * fade], [1, 0]),
      p: {
        radius: ramp(0.04, 1 / 1.12, ease.out),
        width: ramp(0.07 * (flat ? 1.3 : 1) * fade + (pixel ? 0.02 : 0), 0.02),
        bloom: 0.75,
      },
    });
  }

  // The strike itself: a flash of light and a hot dent where the ball lands, over before the first ring has left.
  const hit = Math.sqrt(fx.p.force) * k;
  fx.shape(glow, {
    name: 'impact', dur: 0.14, loop: false, size: ramp(0.5 * hit, 0.95 * hit, ease.outExpo), color: 'primary', color2: 'core', glow: 1,
    alpha: fall(0.15, ease.out), p: { radius: 1, power: 1.2 },
  });
  fx.shape(disc, {
    name: 'impact', dur: 0.22, loop: false, size: ramp(0.34 * hit, 0.12 * hit, ease.outCubic), color: 'secondary', color2: 'core', glow: 0.8,
    alpha: keys([0, 1], [0.6, 0.9], [1, 0]), p: { radius: 0.85, hole: 0 },
  });

  // Fuzz shaken off the strings by the blow, drifting out and gone.
  if (fx.p.motes >= 1 && !calm) {
    fx.sprites({
      name: 'motes', sprite: 'mote', count: fx.p.motes * fx.intensity, life: [0.3, 0.6], from: { shape: 'disc', r: 0.25 }, speed: [0.8, 2.6],
      drag: 3, size: [0.05, 0.09], sizeOver: bump(0.25), color: ['core', 'primary', 'accent'], glow: 1,
    });
  }

  fx.light({ name: 'impact', dur: 0.4, color: 'primary', intensity: fall(0.1), radius: R * 1.6 });
  if (!calm) fx.feel({ shake: 0.06 * Math.min(1.5, fx.p.force), hitstop: 25 * Math.min(1, fx.p.force) });
  fx.sound('hit', { volume: 0.8 });
  fx.sound('sweep', { at: 0.04, volume: 0.35, pitch: 1.1 });
}

export default defineEffect({
  id: 'ambient.racket-sports',
  title: 'Sweet spot ripple',
  category: 'ambient',
  kind: 'rings',
  objects: ['strings'],
  use: 'A ball meets the middle of a racket, paddle or net. Play it on the face of the racket: a ring of ripples crosses the string bed, which rings and settles.',
  find: {
    en: ['racket', 'racquet', 'string bed', 'sweet spot', 'ripple', 'tennis', 'badminton', 'ball strike', 'net vibration', 'paddle'],
    zh: ['球拍', '甜区', '涟漪', '网球', '羽毛球', '拍线', '击球', '震动'],
  },
  events: ['hit.light', 'hit.heavy'],
  source: 'racket-sports/sweet-spot-ripple',
  timing: 'once',
  duration: LENGTH,
  // The bed's half-width plus the string's bow and a little of the strike flash.
  extent: 1.85,
  // At bed 2.2 with the strongest blow the strings bow about 0.45 units past the rim.
  extentMax: 2.9,
  params: {
    bed: { default: 1.5, min: 0.9, max: 2.2, about: 'Radius of the string bed in units; 1.5 is a racket head. A bigger bed is a paddle or a net.' },
    strings: { default: 5, min: 3, max: 9, about: 'How many strings run each way across the bed. Rounded to a whole number.' },
    tension: { default: 1, min: 0.5, max: 2, about: 'How taut the bed is: tighter strings carry the ripples faster, with crests set closer, and ring higher.' },
    force: { default: 1, min: 0.4, max: 2, about: 'How hard the ball hits: the deeper the strings bow, the brighter the flash and the more fuzz flies.' },
    ripples: { default: 3, min: 1, max: 6, about: 'How many rings leave the strike, one behind another. Rounded to a whole number.' },
    hum: { default: 0.6, min: 0.25, max: 1, about: 'Seconds the strings keep ringing after the rings have gone by; a longer hum is a looser, deader feel.' },
    stringWidth: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of each string: 0.5 fine gut, 2 a thick synthetic cord.' },
    wavelength: { default: 1, min: 0.6, max: 1.6, about: 'Distance between the crests of the ripples; shorter packs more waves across the bed.' },
    motes: { default: 8, min: 0, max: 18, about: 'Fuzz shaken off the strings by the blow; 0 for none.' },
  },
  variants: {
    smash: {
      about: 'A full-power smash: a bigger bed, five hard rings, deep bowing strings and a thump of shake.',
      colors: ['#ff8a1f', '#ffd23f', '#fff1c4'],
      params: { force: 2, ripples: 5, tension: 1.4, bed: 1.8, motes: 16, hum: 0.8 }, shake: 1.8,
    },
    slack: {
      about: 'A loose, old string bed: slow, wide ripples and a long, soft sag before it settles.',
      colors: ['#9fd6b0', '#5aa7a1', '#eafff0'],
      params: { tension: 0.5, wavelength: 1.5, hum: 1, force: 1.2, stringWidth: 1.6, ripples: 2, motes: 3 }, speed: 0.9,
    },
    tight: {
      about: 'A tight tournament bed: many fine strings, close fast crests and a short ring.',
      colors: ['#7ad7ff', '#3d7bff', '#ffffff'],
      params: { tension: 2, wavelength: 0.65, strings: 9, stringWidth: 0.6, hum: 0.3, ripples: 4, motes: 0 }, pitch: 1.2,
    },
    mini: {
      about: 'A small paddle tap, with a short, light ripple and few strings.',
      params: { bed: 1, strings: 4, ripples: 2, force: 0.6, motes: 2 }, volume: 0.6, shake: 0,
    },
    clay: {
      about: 'A dusty clay court strike: an orange-brown bed throwing a lot of fuzz, with a dull ring and no flash.',
      colors: ['#d9692e', '#a8431c', '#ffd9a8'],
      params: { motes: 18, hum: 0.35, force: 1.3 }, parts: { impact: { off: true } }, pitch: 0.85,
    },
    lightStrings: {
      about: 'Pure luminous strings of light bowing and humming with vibration, with no strike flash, rings or dust.',
      colors: ['#ffffff', '#ffe470', '#ffae38'],
      glow: 2.2,
      intensity: 1.5,
      params: { bed: 1.75, strings: 5, tension: 1, force: 1.65, wavelength: 1.2, hum: 1, stringWidth: 1.35, motes: 0 },
      parts: { ripples: { off: true }, impact: { off: true } },
      shake: 0,
    },
  },
  build(fx) {
    strike(fx, false);
  },
  reduced(fx) {
    strike(fx, true);
  },
});
