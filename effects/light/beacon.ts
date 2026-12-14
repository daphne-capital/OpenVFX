import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { beaconBase, beaconHalo, beaconLamp, beaconWash } from '../../shapes/beacon.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'height' | 'pulseRate' | 'lampSize' | 'ringRadius' | 'haloSize' | 'rays' | 'wash' | 'motes';

// Two seconds: a whole number of frames at both 15 fps (toon: 30) and 12 fps (pixel: 24), matching the 2 s beacon pulse.
const PERIOD = 2;
const RELEASE = 0.6;
// Margin inside quads so soft glows never touch a quad border.
const ROOM = 1.18;
const UP = Math.PI / 2;

/** Position inside the current pulse beat, 0..1, repeating `pulses` whole times per period. */
function beatU(u: number, pulses: number): number {
  const x = u * pulses;
  return x >= pulses ? 0 : x - Math.floor(x);
}

/** Smooth C1 beacon pulse envelope: 0 at both ends of a beat, rising gently to 1 at 0.24 and settling back to 0. */
function beatSwell(pu: number): number {
  if (pu <= 0 || pu >= 1) return 0;
  if (pu < 0.24) return ease.inOut(pu / 0.24);
  return 0.5 + 0.5 * Math.cos(((pu - 0.24) / 0.76) * Math.PI);
}

/** Shared builder for full and reduced-motion versions so parts, colours and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const pulses = calm ? 1 : Math.max(1, Math.round(fx.p.pulseRate));
  const lampR = fx.p.lampSize;
  const ringR = fx.p.ringRadius;
  const haloR = fx.p.haloSize;
  const rays = Math.round(fx.p.rays);
  const washAmt = fx.p.wash;
  const moteRate = fx.p.motes * fx.intensity * (calm ? 0.45 : 1);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next() * 0.36 - 0.18;

  // Pulse curve over one 2 s period. In reduced motion the beacon holds a calm, shallow breath instead of full pulses.
  const swell = (u: number): number => {
    const raw = beatSwell(beatU(u, pulses));
    return calm ? 0.35 + 0.2 * raw : raw;
  };

  // Clean close curves on stop(): flat themes shrink solid shapes cleanly to 0 before the end of the release;
  // soft themes dim and contract smoothly so both light and floor ring fade out completely before 0.85 of release.
  const shrinkShut = keys([0, 1], [0.1, 1.04], [0.72, 0], [1, 0]);
  const shrinkBase = keys([0, 1], [0.08, 1.03], [0.58, 0], [1, 0]);
  const shrinkWash = keys([0, 1], [0.52, 0], [1, 0]);
  const fadeDim = keys([0, 1], [0.78, 0], [1, 0]);
  const shrinkFast = keys([0, 1], [0.35, 0], [1, 0]);

  // ---- 1. Ground base pad at (0, 0): compact anchor ring on the floor beneath the elevated light.
  const baseQuad = Math.max(0.44, ringR * 0.42) * ROOM;
  fx.shape(beaconBase, {
    name: 'base',
    space: 'ground',
    pos: [0, 0],
    size: baseQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0 : 0.72,
    p: {
      radius: 0.72,
      width: Math.min(0.2, 0.125 * Math.sqrt(chunk)),
      ticks: 4,
      pulse: swell,
      phase,
    },
    close: flat ? { size: shrinkBase } : { size: ramp(1, 0.52, ease.in), alpha: fadeDim },
  });

  // ---- 2. Expanding pulse ring on the floor around the base: spreads outward with each beat.
  if (calm) {
    // Reduced motion: a calm, gently breathing landmark ring rather than a rapid expanding wave.
    const steadyQuad = ringR * 0.9 * ROOM;
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring',
        space: 'ground',
        pos: [0, 0],
        size: steadyQuad,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: (u) => (0.76 + 0.04 * swell(u)) / ROOM,
          width: (u) => (0.08 + 0.015 * swell(u)) / ROOM,
        },
        close: { size: keys([0, 1], [0.45, 1], [0.55, 0], [1, 0]), p: { width: keys([0, 1], [0.45, 0], [1, 0]) } },
      });
    } else {
      fx.shape(ring, {
        name: 'ring',
        space: 'ground',
        pos: [0, 0],
        size: steadyQuad,
        color: 'accent',
        color2: 'core',
        glow: 0.95,
        alpha: (u) => 0.55 + 0.25 * swell(u),
        p: {
          radius: (u) => (0.76 + 0.04 * swell(u)) / ROOM,
          width: 0.075 / ROOM,
          bloom: 0.9,
        },
        close: { alpha: fadeDim },
      });
    }
  } else {
    const ringQuad = ringR * ROOM;
    // Each ring wave runs from beat phase 0.06 to 0.94 so pu=0 and pu=1 are both completely empty (seamless loop).
    const waveU = (u: number): number => {
      const pu = beatU(u, pulses);
      if (pu <= 0.06 || pu >= 0.94) return -1;
      return clamp01((pu - 0.06) / 0.88);
    };
    const waveRadius = (u: number): number => {
      const ru = waveU(u);
      return ru < 0 ? 0.16 / ROOM : (0.16 + 0.74 * ease.outCubic(ru)) / ROOM;
    };

    if (flat) {
      fx.shape(solidRing, {
        name: 'ring',
        space: 'ground',
        pos: [0, 0],
        size: ringQuad,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: waveRadius,
          width: (u) => {
            const ru = waveU(u);
            if (ru < 0) return 0;
            return keys([0, 0], [0.09, 0.13 / ROOM], [0.68, 0.068 / ROOM], [1, 0])(ru);
          },
        },
        close: { size: keys([0, 1], [0.45, 1], [0.55, 0], [1, 0]), p: { width: keys([0, 1], [0.45, 0], [1, 0]) } },
      });
    } else {
      fx.shape(ring, {
        name: 'ring',
        space: 'ground',
        pos: [0, 0],
        size: ringQuad,
        color: 'accent',
        color2: 'core',
        glow: 1,
        alpha: (u) => {
          const ru = waveU(u);
          if (ru < 0) return 0;
          return keys([0, 0], [0.08, 1], [0.55, 0.72], [0.85, 0.28], [1, 0])(ru);
        },
        p: {
          radius: waveRadius,
          width: (u) => {
            const ru = waveU(u);
            if (ru < 0) return 0.02 / ROOM;
            return ramp(0.13 / ROOM, 0.045 / ROOM, ease.out)(ru);
          },
          bloom: 0.95,
        },
        close: { alpha: fadeDim, size: ramp(1, 1.06) },
      });
    }
  }

  // ---- 3. Gentle downward wash of light falling onto the surroundings between lamp (0, H) and floor (0, 0).
  if (washAmt > 0) {
    const washHalfW = Math.min(2.1, (0.48 + 0.34 * ringR) * (0.62 + 0.28 * washAmt));
    const washHalfH = Math.max(0.32, H * 0.56);
    fx.shape(beaconWash, {
      name: 'wash',
      pos: [0, H * 0.48],
      size: [washHalfW, washHalfH],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: flat ? 0 : 0.88,
      p: {
        spread: Math.min(0.95, 0.56 + 0.22 * washAmt),
        pulse: swell,
        strength: Math.min(1, 0.38 + 0.42 * washAmt),
      },
      close: flat ? { size: shrinkWash } : { alpha: fadeDim },
    });
  }

  // ---- 4. Swelling halo and radiating glint rays around the beacon light at (0, H).
  const haloQuad = haloR * 1.05;
  fx.shape(beaconHalo, {
    name: 'halo',
    pos: [0, H],
    size: haloQuad,
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: flat ? 0 : 0.95,
    p: {
      radius: (u) => 0.56 + 0.26 * swell(u),
      rays,
      rayLen: (u) => (rays > 0 ? 0.5 + 0.3 * swell(u) : 0),
      rayWidth: flat ? 0.115 : 0.095,
      swell,
      phase,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.35, ease.in), alpha: fadeDim },
  });

  // ---- 5. The lit beacon lamp orb at (0, H): hot core, radiant primary body, secondary lantern bezel.
  const lampQuad = lampR * 1.45;
  fx.shape(beaconLamp, {
    name: 'lamp',
    pos: [0, H],
    size: lampQuad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.9,
    p: {
      radius: 0.6,
      bezel: 0.36,
      pulse: swell,
      phase,
    },
    close: flat ? { size: shrinkShut } : { size: ramp(1, 0.25, ease.in), alpha: fadeDim },
  });

  // ---- 6. Warm buoyant light motes drifting upward from the beacon lamp (real negative gravity for forces-kept).
  if (moteRate > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      // Longest life 1 s divides PERIOD = 2 s so the stream loops seamlessly without a seam jump.
      life: [0.55, 1],
      from: { shape: 'disc', r: Math.max(0.32, lampR * 1.25), at: [0, H + 0.08] },
      dir: UP,
      spread: 0.8,
      speed: [0.28, 0.58],
      gravity: -0.95,
      drag: 0.4,
      wobble: { amp: 0.08, freq: 1.05 },
      size: [0.065, 0.11],
      sizeOver: pix
        ? keys([0, 0.4], [0.16, 1], [0.74, 0.82], [1, 0])
        : keys([0, 0.25], [0.15, 1], [0.75, 0.74], [1, 0.15]),
      alphaOver: flat ? undefined : fade(0.12, 0.35),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 1,
      close: { size: shrinkFast },
    });
  }

  // ---- 7. Dynamic lighting cast on the surroundings from the elevated lamp and floor bounce.
  fx.light({
    name: 'light',
    pos: [0, H],
    color: 'primary',
    intensity: (u) => (0.85 + 0.55 * swell(u)) * (0.65 + 0.35 * Math.min(1.5, washAmt)),
    radius: 2.2 + 1.5 * ringR,
    close: { alpha: fall(0, ease.out) },
  });
  fx.light({
    name: 'light',
    pos: [0, 0],
    color: 'secondary',
    intensity: (u) => (0.35 + 0.28 * swell(u)) * (0.55 + 0.45 * Math.min(1.5, washAmt)),
    radius: 1.4 + 1.2 * ringR,
    close: { alpha: fall(0, ease.out) },
  });

  // ---- Audio & subtle lighting-up feel.
  fx.sound('shield', { loop: true, volume: 0.3, pitch: 1.35 });
  fx.sound('sparkle', { at: 0, volume: 0.42, pitch: 1.1 });
  fx.sound('whoosh', { when: 'stop', volume: 0.32, pitch: 0.85 });
  fx.feel({ at: 0, zoom: 0.015 });
}

export default defineEffect({
  id: 'light.beacon',
  title: 'Beacon',
  category: 'light',
  use: 'A lit landmark beacon marking an objective, safe point or camp. Place it at the base on the floor and stop it when the objective is cleared.',
  find: {
    en: ['beacon', 'objective light', 'safe place', 'landmark', 'pulsing light', 'signal lamp', 'sanctuary', 'campfire beacon'],
    zh: ['信标', '灯塔', '目标点', '安全点', '脉冲光', '地标灯', '指引灯'],
  },
  events: ['objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  // Zero attack fade avoids alpha ghosts on flat themes at t=0 and lets the standing beacon read lit from frame 1.
  attack: 0,
  extent: 2.2,
  center: [0, 0.35],
  // At height 2.2 + haloSize 2.1 * 1.05 = 4.41 (4.06 above center 0.35) and ringRadius 2.8 * 1.18 = 3.30 (3.65 below center).
  extentMax: 4.3,
  elemental: true,
  params: {
    height: { default: 1, min: 0.4, max: 2.2, about: 'Height of the beacon light above the ground base, in units; 1 sits atop a character-tall post.' },
    pulseRate: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Pulses per 2 s loop: 1 pulses slowly every 2 s, 2 every second, 3 every two-thirds of a second. Rounded to a whole number so the loop never jumps.',
    },
    lampSize: { default: 0.42, min: 0.22, max: 0.72, about: 'Radius of the glowing beacon lamp orb at the top, in units.' },
    ringRadius: { default: 1.5, min: 0.7, max: 2.8, about: 'How far the expanding pulse ring spreads across the floor around the base, in units.' },
    haloSize: { default: 1.15, min: 0.5, max: 2.1, about: 'How wide the swelling halo and glint rays reach around the beacon light, in units.' },
    rays: { default: 4, min: 0, max: 8, about: 'Number of luminous glint rays radiating from the beacon light; 0 for none. Rounded to a whole number.' },
    wash: { default: 1, min: 0, max: 1.8, about: 'Strength and spread of the gentle glow falling onto the surroundings below the lamp; 0 for none.' },
    motes: { default: 10, min: 0, max: 30, about: 'Warm light motes drifting upward from the beacon per second; 0 for none.' },
  },
  variants: {
    sanctuary: {
      about: 'A warm golden safe-haven beacon with a rich floor wash, six soft rays and abundant rising embers.',
      colors: ['#ffd24a', '#b86214', '#fff2a6'],
      params: { height: 1.25, wash: 1.5, rays: 6, motes: 20, ringRadius: 1.75 },
    },
    alert: {
      about: 'An urgent crimson distress beacon pulsing briskly three times per loop with wide sweeping rings.',
      colors: ['#ff3b30', '#8f0d1b', '#ffba42'],
      params: { pulseRate: 3, ringRadius: 2.1, haloSize: 1.45, motes: 6 },
    },
    lantern: {
      about: 'A low, compact campsite lantern close to the ground with a tight floor ring and no glint rays.',
      colors: ['#ffae42', '#cc5814', '#7ce8ff'],
      params: { height: 0.55, lampSize: 0.34, ringRadius: 0.9, haloSize: 0.75, rays: 0, motes: 8 },
    },
    arcane: {
      about: 'A tall violet-and-cyan arcane obelisk beacon with eight sharp rays and a broad pulsing aura.',
      colors: ['#8b5cf6', '#3b1578', '#38f2ff'],
      params: { height: 1.75, lampSize: 0.5, rays: 8, haloSize: 1.6, ringRadius: 2.0, motes: 20 },
    },
    minimal: {
      about: 'A clean, quiet landmark beacon with only the pulsing orb, halo and floor ring, and no wash or motes.',
      params: { rays: 0, ringRadius: 1.15, lampSize: 0.36, haloSize: 0.85 },
      parts: { wash: { off: true }, motes: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
