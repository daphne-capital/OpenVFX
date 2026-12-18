import {
  defineEffect,
  ease,
  fade,
  fall,
  keys,
  ramp,
  type Role,
} from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import {
  luteStringWave,
  sonicAirDome,
  sonicGroundSeal,
} from '../../shapes/shield-sonic-barrier-air-dome.ts';

const PERIOD = 2;
const RELEASE = 0.5;
const ROOM = 1.38;

const closeFlat = keys([0, 1], [0.74, 0]);
const closePart = keys([0, 1], [0.28, 0]);

function pluckEnvelope(u: number): number {
  const t2 = (u * 2 + 0.18) % 1;
  const rise = Math.min(1, t2 / 0.12);
  const decay = Math.exp(-t2 * 2.3);
  const tail = t2 > 0.84 ? Math.max(0, (1 - t2) / 0.16) : 1;
  return rise * decay * tail;
}

export default defineEffect({
  id: 'shield.sonic-barrier-air-dome',
  title: 'Sonic Barrier Air Dome',
  category: 'shield',
  kind: 'shimmer',
  objects: [],
  source: 'sonic-barrier-air-dome/lute-warden-hum-cloak',
  use: 'Looping protective air-dome shield held by a plucked harmonic hum with shimmering rings, dancing dust and a sharp ground seal; place at the character feet or centre.',
  find: {
    en: ['sonic barrier', 'air dome', 'sound shield', 'lute', 'hum cloak', 'shimmer rings', 'acoustic shield', 'vibration'],
    zh: ['声波护盾', '气罩', '共鸣护盾', '琴弦波纹', '音障穹顶', '震荡护罩'],
  },
  events: ['shield.on', 'buff.defense'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 1.75,
  extentMax: 2.75,
  params: {
    humPitch: {
      default: 3,
      min: 1,
      max: 7,
      about: 'Harmonic tone mode of the plucked lute string and dome nodal waves.',
    },
    cloakWidth: {
      default: 1.0,
      min: 0.62,
      max: 1.42,
      about: 'Horizontal width of the protective humming air cloak and ground seal.',
    },
    rippleCount: {
      default: 4,
      min: 2,
      max: 8,
      about: 'Number of concentric visible air shimmer rings wrapping the dome shell.',
    },
    domeHeight: {
      default: 1.0,
      min: 0.62,
      max: 1.42,
      about: 'Vertical arch height of the protective sonic barrier dome.',
    },
    tremor: {
      default: 1.0,
      min: 0.25,
      max: 1.85,
      about: 'Amplitude of the acoustic shiver bending the dome rim and string wave.',
    },
    rimWeight: {
      default: 1.0,
      min: 0.45,
      max: 1.8,
      about: 'Thickness and crispness of the dome rim, shimmer bands and ground edge.',
    },
    dust: {
      default: 18,
      min: 0,
      max: 40,
      about: 'Illuminated dust motes dancing and settling along the dome skin per second; 0 for none.',
    },
    chimes: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Resonant acoustic sparkle glints rising off the dome nodes per second; 0 for none.',
    },
  },
  variants: {
    wardenGrey: {
      about: 'Classic cloaked lute-warden barrier in silver-mist blue, slate shadow and crisp white harmonics.',
      colors: ['#cfe2f5', '#5a6d85', '#9ee8ff'],
      params: { humPitch: 2, rippleCount: 4, tremor: 0.9, dust: 22 },
    },
    cathedralBell: {
      about: 'Deep bronze-gold resonance dome with wide cathedral bell rings and heavy harmonic shimmer.',
      colors: ['#ffd27d', '#7c4c2b', '#fff0b3'],
      params: { humPitch: 1, cloakWidth: 1.28, domeHeight: 1.24, rippleCount: 6, rimWeight: 1.5 },
    },
    bellAirShimmer: {
      about: 'A soft ring of pale gold shimmers outward from a ringing bell and fades into the air.',
      colors: ['#efcd90', '#997451', '#ffe9bb'],
      speed: 0.8,
      intensity: 0.75,
      glow: 0.48,
      params: {
        humPitch: 4, cloakWidth: 0.97, domeHeight: 1.05, rippleCount: 2,
        tremor: 0.55, rimWeight: 0.72, dust: 0, chimes: 7,
      },
      parts: {
        groundRim: { off: true },
        string: { off: true },
        dome: { size: 0.35 },
        ripples: { size: 1.8, colors: ['#ffdda0', '#eed9bf', '#fff2cd'] },
        chimes: { size: 0.56, colors: ['#ebc98d', '#c1b79b', '#fff3cf'] },
        light: { off: true },
      },
    },
    crystalHarmonic: {
      about: 'High-pitched crystalline overtone shell with fine rapid interference ripples and bright chimes.',
      colors: ['#7cf0ff', '#4b3bb8', '#f2a6ff'],
      params: { humPitch: 6, rippleCount: 7, tremor: 1.45, chimes: 26, dust: 10 },
    },
    stillCloak: {
      about: 'Compact, hushed sentry cloak dome with gentle low shiver and no dancing dust or chimes.',
      scale: 0.84,
      params: { humPitch: 2, cloakWidth: 0.78, rippleCount: 3, tremor: 0.35, dust: 0, chimes: 0 },
    },
    climberWake: {
      about: 'Blue-grey ripples spread through the air around a climber as flecks of dust drift past.',
      colors: ['#b5d2dc', '#7297a5', '#80b4c8'],
      speed: 1.25,
      glow: 0.28,
      intensity: 1.55,
      params: { cloakWidth: 0.76, domeHeight: 1.4, rimWeight: 1.65, dust: 7, chimes: 0 },
      parts: {
        groundRim: { off: true },
        dome: { off: true },
        string: { off: true },
        light: { off: true },
        ripples: { size: 1.65, colors: ['#49778d', '#86bfd3', '#608fa8'] },
      },
    },
    vaporShimmer: {
      about: 'A pale cloud of vapor wobbles and shimmers in the air.',
      colors: ['#8b9a9d', '#657c88', '#cebba3'],
      speed: 0.55,
      intensity: 0.75,
      density: 1.35,
      glow: 0.35,
      params: { cloakWidth: 0.62, domeHeight: 0.85, humPitch: 2, tremor: 1.85, dust: 40, chimes: 10 },
      parts: {
        groundRim: { off: true },
        dome: { off: true },
        string: { off: true },
        ripples: { size: 1.25, colors: ['#577885', '#90a7ab', '#708c97'] },
        light: { off: true },
        dust: { size: 8.5 },
        chimes: { size: 0.45, colors: ['#f3e3ca', '#bfe4ed', '#d6ebe8'] },
      },
    },
    stormBulwark: {
      about: 'Wide, high-tension protective air bastion surging with intense tremor and dense dancing motes.',
      intensity: 1.2,
      params: {
        humPitch: 5,
        cloakWidth: 1.36,
        domeHeight: 1.32,
        rippleCount: 6,
        tremor: 1.75,
        rimWeight: 1.45,
        dust: 34,
        chimes: 24,
      },
    },
  },
  build(fx) {
    const pitch = Math.max(1, Math.round(fx.p.humPitch));
    const cloakW = fx.p.cloakWidth;
    const ripples = Math.max(2, Math.round(fx.p.rippleCount));
    const domeH = fx.p.domeHeight;
    const tremor = fx.p.tremor;
    const rimW = fx.p.rimWeight;
    const dustRate = fx.p.dust * fx.intensity;
    const chimeRate = fx.p.chimes * fx.intensity;

    const own = (part: string) => fx.recoloured(part, true);
    const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

    const domeHalfW = 1.12 * cloakW;
    const domeHalfH = 1.06 * domeH;
    const domeY = 0.08 * domeH;
    const groundY = domeY - 0.6 * domeHalfH;
    const stringY = -0.18 * domeH;

    const closeSpec = { size: closeFlat, alpha: fall(0.06, ease.in) };
    const closeGround = { size: keys([0, 1], [0.54, 0]), alpha: fall(0.05, ease.in) };
    const closeStream = { size: closePart, alpha: closePart };

    // 1. Sharp ground-plane acoustic boundary seal directly under the dome base.
    fx.shape(sonicGroundSeal, {
      name: 'groundRim',
      space: 'ground',
      dur: PERIOD,
      pos: [0, groundY],
      size: [1.21 * cloakW, 0.44 * cloakW],
      color: 'primary',
      color2: 'accent',
      color3: 'secondary',
      alpha: 0.94,
      glow: 0.48,
      close: closeGround,
      p: { pitch, ripples, tremor, rim: rimW },
    });

    // 2. Main vibrating arched air dome and concentric shimmer cloak shell.
    fx.shape(sonicAirDome, {
      name: 'dome',
      dur: PERIOD,
      pos: [0, domeY],
      size: [domeHalfW, domeHalfH],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: 0.96,
      glow: 0.58,
      close: closeSpec,
      p: { pitch, ripples, tremor, rim: rimW },
    });

    // 3. Expanding acoustic shimmer pulse ring launched on each lute pluck (1 s period divides 2 s loop).
    const pulseW = 0.80 * cloakW * ROOM;
    const pulseH = 0.54 * domeH * ROOM;
    const pulseY = groundY + 0.56 * domeH;
    fx.shape(ring, {
      name: 'ripples',
      dur: 1,
      pos: [0, pulseY],
      size: [pulseW, pulseH],
      color: 'accent',
      color2: hot('ripples'),
      alpha: keys([0, 0], [0.1, 0.82], [0.65, 0.34], [1, 0]),
      glow: 0.82,
      close: closeSpec,
      p: {
        radius: ramp(0.14 / ROOM, 0.84 / ROOM, ease.outCubic),
        width: ramp((0.065 * rimW) / ROOM, (0.022 * rimW) / ROOM, ease.out),
      },
    });

    // Calm settling ring when stop() is called.
    fx.shape(ring, {
      name: 'ripples',
      when: 'stop',
      dur: RELEASE * 0.78,
      pos: [0, pulseY],
      size: [pulseW, pulseH],
      color: 'primary',
      color2: 'accent',
      alpha: fall(0.08, ease.out),
      glow: 0.55,
      p: {
        radius: ramp(0.82 / ROOM, 0.18 / ROOM, ease.inOut),
        width: (0.04 * rimW) / ROOM,
      },
    });

    // 4. Plucked harmonic lute string vibrating across the dome core between anchor nodes.
    fx.shape(luteStringWave, {
      name: 'string',
      dur: PERIOD,
      pos: [0, stringY],
      size: [1.13 * cloakW, 0.42 * domeH],
      color: hot('string'),
      color2: 'accent',
      color3: 'secondary',
      alpha: 0.98,
      glow: 0.82,
      close: closeSpec,
      p: { pitch, tremor, rim: rimW },
    });

    // 5. Dust motes dancing along the vibrating dome skin and settling under real downward gravity.
    if (dustRate > 0) {
      fx.sprites({
        name: 'dust',
        dur: PERIOD,
        sprite: 'mote',
        rate: dustRate,
        life: [0.55, 1.0],
        from: {
          shape: 'arc',
          r: 0.86 * Math.min(cloakW, domeH),
          a0: 0.14,
          a1: Math.PI - 0.14,
          at: [0, groundY + 0.16 * domeH],
        },
        dir: Math.PI * 0.5,
        spread: 1.5,
        speed: [0.35 + 0.12 * tremor, 0.85 + 0.25 * tremor],
        gravity: 2.35,
        drag: 1.45,
        wobble: { amp: 0.12 * tremor, freq: 4.5 + 0.6 * pitch },
        size: [0.045, 0.095],
        sizeOver: fade(0.14, 0.36),
        color: ['secondary', 'primary', 'accent'],
        alpha: 0.9,
        alphaOver: fade(0.14, 0.36),
        glow: 0.48,
        close: closeStream,
      });
    }

    // 6. Resonant harmonic glints rising gently off the dome's vibrating upper rim.
    if (chimeRate > 0) {
      fx.sprites({
        name: 'chimes',
        dur: PERIOD,
        sprite: 'spark',
        rate: chimeRate,
        life: [0.45, 1.0],
        from: {
          shape: 'arc',
          r: 0.88 * Math.min(cloakW, domeH),
          a0: 0.24,
          a1: Math.PI - 0.24,
          at: [0, groundY + 0.18 * domeH],
        },
        dir: Math.PI * 0.5,
        spread: 0.85,
        speed: [0.22, 0.58],
        gravity: -1.05,
        drag: 1.6,
        orbit: [-1.1, 1.1],
        size: [0.036, 0.068],
        sizeOver: fade(0.12, 0.4),
        rot: 'velocity',
        aspect: [1.6, 2.7],
        color: [hot('chimes'), 'accent', 'primary'],
        alpha: 0.86,
        alphaOver: fade(0.12, 0.4),
        glow: 0.9,
        close: closeStream,
      });
    }

    // 7. Pulsing resonant illumination synced to the lute pluck envelope.
    fx.light({
      name: 'light',
      dur: PERIOD,
      pos: [0, stringY + 0.18 * domeH],
      radius: 1.45 * Math.max(cloakW, domeH),
      color: 'accent',
      intensity: (u) => (0.34 + 0.24 * pluckEnvelope(u)) * fx.intensity,
      close: { alpha: fall(0.05) },
    });

    // Audio: warm harmonic hum loop + gentle pluck chime on each cycle + quiet release.
    const audioPitch = 0.72 + 0.09 * fx.p.humPitch;
    fx.sound('shield', {
      loop: true,
      volume: 0.34,
      pitch: audioPitch,
    });
    fx.sound('sparkle', {
      loop: true,
      volume: 0.22,
      pitch: audioPitch * 1.15,
    });
    fx.sound('pop', {
      when: 'stop',
      volume: 0.3,
      pitch: 0.74,
    });
  },
  reduced(fx) {
    const pitch = Math.max(1, Math.round(fx.p.humPitch));
    const cloakW = fx.p.cloakWidth;
    const ripples = Math.max(2, Math.round(fx.p.rippleCount));
    const domeH = fx.p.domeHeight;
    const rimW = fx.p.rimWeight;

    const own = (part: string) => fx.recoloured(part, true);
    const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

    const domeHalfW = 1.12 * cloakW;
    const domeHalfH = 1.06 * domeH;
    const domeY = 0.08 * domeH;
    const groundY = domeY - 0.6 * domeHalfH;
    const stringY = -0.18 * domeH;

    const closeSpec = { size: closeFlat, alpha: fall(0.06, ease.in) };
    const closeStream = { size: closePart, alpha: closePart };

    fx.shape(sonicGroundSeal, {
      name: 'groundRim',
      space: 'ground',
      dur: PERIOD,
      pos: [0, groundY],
      size: [1.21 * cloakW, 0.44 * cloakW],
      color: 'primary',
      color2: 'accent',
      color3: 'secondary',
      alpha: 0.9,
      glow: 0.35,
      close: closeSpec,
      p: { pitch, ripples, tremor: 0.25, rim: rimW },
    });

    fx.shape(sonicAirDome, {
      name: 'dome',
      dur: PERIOD,
      pos: [0, domeY],
      size: [domeHalfW, domeHalfH],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: 0.92,
      glow: 0.42,
      close: closeSpec,
      p: { pitch, ripples, tremor: 0.25, rim: rimW },
    });

    fx.shape(ring, {
      name: 'ripples',
      dur: PERIOD,
      pos: [0, groundY + 0.56 * domeH],
      size: [0.80 * cloakW * ROOM, 0.54 * domeH * ROOM],
      color: 'accent',
      color2: hot('ripples'),
      alpha: 0.45,
      glow: 0.5,
      close: closeSpec,
      p: {
        radius: 0.64 / ROOM,
        width: (0.04 * rimW) / ROOM,
      },
    });

    fx.shape(luteStringWave, {
      name: 'string',
      dur: PERIOD,
      pos: [0, stringY],
      size: [1.13 * cloakW, 0.42 * domeH],
      color: hot('string'),
      color2: 'accent',
      color3: 'secondary',
      alpha: 0.9,
      glow: 0.55,
      close: closeSpec,
      p: { pitch, tremor: 0.25, rim: rimW },
    });

    if (fx.p.dust > 0) {
      fx.sprites({
        name: 'dust',
        dur: PERIOD,
        sprite: 'mote',
        rate: Math.max(2, fx.p.dust * 0.35 * fx.intensity),
        life: [0.6, 1.0],
        from: {
          shape: 'arc',
          r: 0.86 * Math.min(cloakW, domeH),
          a0: 0.18,
          a1: Math.PI - 0.18,
          at: [0, groundY + 0.16 * domeH],
        },
        dir: Math.PI * 0.5,
        spread: 1.0,
        speed: [0.22, 0.45],
        gravity: 1.8,
        drag: 1.6,
        size: [0.045, 0.085],
        sizeOver: fade(0.16, 0.38),
        color: ['secondary', 'primary', 'accent'],
        alpha: 0.85,
        alphaOver: fade(0.16, 0.38),
        glow: 0.35,
        close: closeStream,
      });
    }

    if (fx.p.chimes > 0) {
      fx.sprites({
        name: 'chimes',
        dur: PERIOD,
        sprite: 'spark',
        rate: Math.max(2, fx.p.chimes * 0.35 * fx.intensity),
        life: [0.55, 1.0],
        from: {
          shape: 'arc',
          r: 0.88 * Math.min(cloakW, domeH),
          a0: 0.24,
          a1: Math.PI - 0.24,
          at: [0, groundY + 0.18 * domeH],
        },
        dir: Math.PI * 0.5,
        spread: 0.65,
        speed: [0.18, 0.38],
        gravity: -0.8,
        drag: 1.8,
        size: [0.036, 0.064],
        sizeOver: fade(0.15, 0.4),
        color: [hot('chimes'), 'accent', 'primary'],
        alpha: 0.8,
        alphaOver: fade(0.15, 0.4),
        glow: 0.6,
        close: closeStream,
      });
    }

    fx.light({
      name: 'light',
      dur: PERIOD,
      pos: [0, stringY + 0.18 * domeH],
      radius: 1.3 * Math.max(cloakW, domeH),
      color: 'accent',
      intensity: (u) => (0.28 + 0.1 * Math.sin(u * Math.PI * 2)) * fx.intensity,
      close: { alpha: fall(0.05) },
    });

    const audioPitch = 0.72 + 0.09 * fx.p.humPitch;
    fx.sound('shield', { loop: true, volume: 0.24, pitch: audioPitch });
    fx.sound('sparkle', { loop: true, volume: 0.16, pitch: audioPitch * 1.15 });
    fx.sound('pop', { when: 'stop', volume: 0.24, pitch: 0.74 });
  },
});
