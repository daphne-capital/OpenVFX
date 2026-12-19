import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { chanterDouble } from '../../shapes/ambient-delayed-voice-doubles.ts';

type Param =
  | 'delayBeat'
  | 'doubleOpacity'
  | 'trailLength'
  | 'doubleCount'
  | 'figureScale'
  | 'chantPulse'
  | 'ashRate'
  | 'mistRate';

// Two seconds: exact whole frames in toon (30 at 15 fps) and pixel (24 at 12 fps) for seamless looping.
const PERIOD = 2;
const RELEASE = 0.6;
const OPEN = 0.24;

/** Solid shrink-out over release (0 at stop, 1 at end) so flat themes leave zero ghosts. */
function closeFigure(flat: boolean): (e: number) => number {
  return (e) => {
    const s = 1 - ease.in(clamp01(e / 0.56));
    return flat && s < 0.2 ? 0 : s;
  };
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const lag = fx.p.delayBeat;
  const dblAlpha = fx.p.doubleOpacity;
  const trailLen = fx.p.trailLength;
  const doubles = Math.round(fx.p.doubleCount);
  const scale = fx.p.figureScale;
  const cycles = calm ? 1 : Math.round(fx.p.chantPulse);

  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const sizeK = Math.min(1.15, 0.86 + 0.14 * k);
  const figQuad = 1.48 * scale * sizeK;
  const stepX = 0.88 * lag * scale * sizeK;
  // Centre the procession horizontally so lead + doubles stay balanced inside the frame
  const leadX = (doubles * stepX) * 0.48;
  const shut = closeFigure(flat);
  const beat = pulse(cycles);

  // ---- 1. Translucent delayed voice doubles trailing one beat behind (`voiceDoubles`)
  for (let i = doubles; i >= 1; i--) {
    const frac = i / Math.max(1, doubles);
    const px = leadX - i * stepX;
    const py = 0.13 * i * scale * sizeK;
    const echoPhase = -i * lag * 0.24;
    const echoSize = figQuad * (1 - 0.08 * i) * (0.86 + 0.16 * dblAlpha);
    const echoAlpha = flat ? 1 : clamp01(dblAlpha * (1.06 - 0.22 * i));
    const introDelay = Math.min(0.18, 0.05 * i);

    fx.shape(chanterDouble, {
      name: 'voiceDoubles', loop: false, at: introDelay, dur: OPEN - introDelay,
      pos: [px, py],
      size: (u) => echoSize * (0.45 + 0.55 * ease.outCubic(u)),
      color: 'accent', color2: 'primary', color3: 'core',
      alpha: flat ? 1 : (u) => echoAlpha * fade(0.15, 0)(u),
      glow: 0.65,
      p: { cycles: 0, phase: echoPhase, echo: 1, flat: flat ? 1 : 0 },
    });

    fx.shape(chanterDouble, {
      name: 'voiceDoubles', at: OPEN,
      pos: (u): Vec2 => [
        px,
        py + (calm ? 0 : 0.045 * Math.sin((u * cycles + echoPhase) * TAU) * scale),
      ],
      size: echoSize,
      color: frac > 0.6 ? 'secondary' : 'accent',
      color2: 'primary',
      color3: 'core',
      alpha: echoAlpha,
      glow: 0.65,
      p: { cycles, phase: echoPhase, echo: 1, flat: flat ? 1 : 0 },
      close: { size: shut, alpha: keys([0, 1], [0.55, 0]) },
    });
  }

  // ---- 2. Pale luminous vocal & stride trails linking the chanter to its doubles (`voiceTrails`)
  const tailX = leadX - Math.max(doubles * stepX + 0.65 * scale, 1.62 * trailLen * scale * sizeK);
  for (let t = 0; t < 2; t++) {
    const yOff = t === 0 ? 0.28 * scale * sizeK : -0.44 * scale * sizeK;
    fx.ribbon({
      name: 'voiceTrails', at: OPEN, segments: 20,
      path: (s, u): Vec2 => {
        const wave = calm ? 0 : (t === 0 ? 0.085 : 0.055) * Math.sin(s * 7.5 - u * TAU * cycles + t * 1.4) * Math.sin(s * Math.PI);
        const lift = 0.14 * s * scale * sizeK;
        return [lerp(leadX + 0.06 * scale, tailX, s), yOff + lift + wave];
      },
      width: (u) => (flat ? (t === 0 ? 0.138 : 0.11) : (t === 0 ? 0.126 : 0.098)) * sizeK * (0.78 + 0.28 * beat(u)),
      taper: (s) => (1 - s * 0.72) * (0.45 + 0.55 * Math.sin(s * Math.PI * 0.85)),
      color: t === 0 ? ['core', 'accent', 'primary'] : ['core', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.88,
      glow: 0.88,
      close: { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 0]) },
    });
  }

  // ---- 3. Lead hooded chanter silhouette (`leadChanter`)
  fx.shape(chanterDouble, {
    name: 'leadChanter', loop: false, dur: OPEN,
    pos: [leadX, 0],
    size: (u) => figQuad * (0.4 + 0.6 * ease.outCubic(u)),
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: flat ? 1 : fade(0.1, 0),
    glow: 0.45,
    p: { cycles: 0, phase: 0, echo: 0, flat: flat ? 1 : 0 },
  });
  fx.shape(chanterDouble, {
    name: 'leadChanter', at: OPEN,
    pos: [leadX, 0],
    size: figQuad,
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: 0.48,
    p: { cycles, phase: 0, echo: 0, flat: flat ? 1 : 0 },
    close: { size: shut },
  });

  // ---- 4. Pulsing vocal cadence ring radiating from the chanter's throat (`chantRing`)
  const throatPos: Vec2 = [leadX + 0.05 * figQuad, 0.22 * figQuad];
  const ringQuad = 1.55 * scale * sizeK;
  if (flat) {
    fx.shape(solidRing, {
      name: 'chantRing', at: OPEN, pos: throatPos, size: ringQuad,
      color: 'accent', color2: 'core', glow: 0,
      p: {
        radius: (u) => 0.16 + 0.68 * ease.out(clamp01((u - 0.08) / 0.64)),
        width: keys([0, 0], [0.08, 0], [0.18, 0.11], [0.64, 0.05], [0.72, 0], [1, 0]),
      },
      close: { size: keys([0, 1], [0.38, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'chantRing', at: OPEN, pos: throatPos, size: ringQuad,
      color: 'accent', color2: 'core', glow: 0.85,
      alpha: (u) => keys([0, 0], [0.08, 0], [0.28, 0.58], [0.84, 0], [1, 0])(u),
      p: {
        radius: (u) => 0.16 + 0.72 * ease.out(clamp01((u - 0.08) / 0.72)),
        width: ramp(0.095, 0.025),
        bloom: 0.85,
      },
      close: { size: keys([0, 1], [0.42, 0]) },
    });
  }

  // ---- 5. Pale ash motes shedding off the chanting doubles and settling toward the flagstones (`ashMotes`, max life 1 divides PERIOD 2)
  if (fx.p.ashRate >= 0.5) {
    fx.sprites({
      name: 'ashMotes', sprite: 'mote', rate: fx.p.ashRate * n, life: [0.5, 1],
      from: { shape: 'line', from: [tailX + 0.15 * scale, -0.05], to: [leadX, 0.15 * scale] },
      dir: Math.PI / 2, spread: 1.5,
      speed: calm ? [0.25, 0.55] : [0.45, 0.95],
      drag: 1.4, gravity: 1.75,
      size: [0.048 * sizeK, 0.095 * sizeK],
      sizeOver: pix ? keys([0, 0.5], [0.22, 1], [0.76, 0.68], [1, 0]) : bump(0.3),
      alphaOver: pix ? undefined : fade(0.12, 0.42),
      wobble: calm ? undefined : { amp: 0.055, freq: 1.8 },
      color: ['core', 'primary', 'accent'],
      glow: 0.85,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- 6. Soft incense & breath mist curling gently upward along the stride (`chantMist`, max life 1 divides PERIOD 2)
  if (fx.p.mistRate >= 0.5) {
    const puffScale = (1 / Math.sqrt(fx.look.chunk)) * sizeK;
    fx.sprites({
      name: 'chantMist', sprite: 'puff', rate: fx.p.mistRate * n, life: [0.55, 1],
      from: { shape: 'line', from: [tailX + 0.2 * scale, -0.35 * scale], to: [leadX, -0.25 * scale] },
      dir: Math.PI / 2, spread: 0.75,
      speed: calm ? [0.2, 0.42] : [0.35, 0.72],
      drag: 1.5, gravity: -1.35,
      size: [0.16 * puffScale, 0.28 * puffScale],
      sizeOver: pix ? keys([0, 0.45], [0.24, 1], [0.76, 0.76], [1, 0]) : keys([0, 0.35], [0.3, 1.0], [0.8, 1.2], [1, 0.12]),
      rot: [0, TAU], spin: [-1, 1],
      alpha: flat ? 0.9 : 0.56,
      alphaOver: pix ? undefined : fade(0.14, 0.46),
      color: ['primary', 'secondary', 'core'],
      glow: 0.22,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- 7. Clean chant-end dissipation when stopped (`when: 'stop'`)
  if (flat) {
    fx.shape(solidRing, {
      name: 'chantRing', when: 'stop', dur: 0.22, pos: throatPos, size: ringQuad,
      color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.2, 0.86, ease.outCubic), width: keys([0, 0.14], [0.62, 0.055], [0.74, 0], [1, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'chantRing', when: 'stop', dur: 0.3, pos: throatPos, size: ringQuad,
      color: 'primary', color2: 'core', glow: 0.85,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.12, 0.02, ease.out) },
    });
  }
  if (fx.p.ashRate >= 0.5) {
    fx.sprites({
      name: 'ashMotes', when: 'stop', sprite: 'mote', count: Math.max(6, Math.round(fx.p.ashRate * 0.65 * k)),
      emit: 0.08, life: [0.22, 0.38],
      from: { shape: 'line', from: [tailX + 0.2 * scale, 0], to: [leadX, 0.1 * scale] },
      speed: calm ? [0.5, 1.0] : [0.9, 1.8], drag: 2.5, gravity: 1.8,
      size: [0.055 * sizeK, 0.1 * sizeK],
      sizeOver: pix ? keys([0, 0.5], [0.25, 1], [0.75, 0.7], [1, 0]) : bump(0.3),
      alphaOver: pix ? undefined : fade(0.1, 0.45),
      color: ['core', 'accent', 'primary'],
      glow: 0.85,
    });
  }

  // ---- 8. Pulsing vocal aura light and low monastic resonance audio
  fx.light({
    name: 'light', at: OPEN, pos: throatPos, color: 'primary',
    intensity: (u) => 0.45 + 0.55 * beat(u),
    radius: 2.6 * scale * sizeK,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });
  fx.sound('portal', { loop: true, volume: 0.28, pitch: 0.72 });
  fx.sound('whoosh', { when: 'stop', volume: 0.45, pitch: 0.85 });
}

export default defineEffect({
  id: 'ambient.delayed-voice-doubles',
  title: 'Delayed Voice Doubles',
  category: 'ambient',
  kind: 'echo',
  objects: ['leadChanter', 'voiceDoubles'],
  source: 'delayed-voice-doubles/ash-chanter-twin-steps',
  use: 'Translucent echo doubles of a hooded chanter step a beat behind the source with pale vocal trails, cadence rings and drifting ash until the chant stops; place on a caster or ritual spot.',
  find: {
    en: ['voice double', 'echo ghost', 'chanter', 'afterimage', 'delayed echo', 'spectral monk', 'chant aura', 'vocal trail', 'spirit double'],
    zh: ['声影残像', '延时回音分身', '吟唱残影', '灰烬咏者', '回声幽影', '圣咏光环'],
  },
  events: ['buff.regen', 'charge.gather'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.22,
  extent: 2.3,
  center: [-0.1, 0.08],
  // At figureScale 1.4, delayBeat 1.15, doubleCount 3 and trailLength 1.85 the procession and trails reach ~3.14 units.
  extentMax: 3.6,
  elemental: true,
  params: {
    delayBeat: {
      default: 0.65, min: 0.3, max: 1.15,
      about: 'Stride lag and spacing between the lead chanter and each delayed voice double.',
    },
    doubleOpacity: {
      default: 0.72, min: 0.3, max: 1,
      about: 'Visibility and presence of the translucent delayed voice doubles trailing behind.',
    },
    trailLength: {
      default: 1.1, min: 0.55, max: 1.85,
      about: 'Length of the pale luminous vocal and stride trails linking the doubles.',
    },
    doubleCount: {
      default: 2, min: 1, max: 3,
      about: 'Number of delayed echo doubles stepping behind the lead chanter; rounded to a whole number.',
    },
    figureScale: {
      default: 1, min: 0.65, max: 1.4,
      about: 'Height and presence of the chanter silhouette and its echoing doubles.',
    },
    chantPulse: {
      default: 1, min: 1, max: 3,
      about: 'Chant cadence beats per 2 s loop; rounded to a whole number for seamless looping.',
    },
    ashRate: {
      default: 14, min: 0, max: 32,
      about: 'Fine pale ash motes shedding off the chanting doubles per second; 0 for none.',
    },
    mistRate: {
      default: 8, min: 0, max: 20,
      about: 'Soft incense and breath mist wisps lifting off the chanter stride per second; 0 for none.',
    },
  },
  variants: {
    ashMonastery: {
      about: 'Pale ash-and-ivory monastic chant: crisp trailing doubles, long luminous stride threads and steady falling ash.',
      colors: ['#cfd6e0', '#5a6375', '#eef4ff', '#ffffff'],
      params: { delayBeat: 0.8, trailLength: 1.55, ashRate: 24, doubleOpacity: 0.85 },
    },
    chapelHymn: {
      about: 'Warm candlelit amber nave procession: three close echo doubles, brisk triple cadence and thick incense mist.',
      colors: ['#f5b651', '#783c1c', '#ffe999', '#fffaf0'],
      glow: 1.25,
      params: { doubleCount: 3, delayBeat: 0.5, chantPulse: 3, mistRate: 18 },
    },
    wraithChoir: {
      about: 'Haunted sea-teal and violet twilight choir: tall spectral doubles with wide lag and slow resonant pace.',
      colors: ['#4be8d8', '#442b8c', '#b3fff8', '#f2ffff'],
      speed: 0.8,
      params: { figureScale: 1.3, delayBeat: 1.05, doubleCount: 3, doubleOpacity: 0.9 },
    },
    silentStride: {
      about: 'Compact indigo-silver whisper double: a single close shadow-step echo with mist and cadence ring switched off.',
      colors: ['#7c96ff', '#263069', '#dbe4ff', '#ffffff'],
      speed: 1.15,
      params: { figureScale: 0.78, doubleCount: 1, trailLength: 0.75, ashRate: 10 },
      parts: { chantMist: { off: true }, chantRing: { off: true } },
    },
    paleVoiceOutline: {
      about: 'Two pale rippling voice trails stream from a widening ring that fades into silence.',
      colors: ['#c6dcea', '#89a6c0', '#e0efff', '#fffefa'],
      speed: 0.84,
      glow: 0.6,
      params: { figureScale: 0.65, doubleCount: 1, delayBeat: 1, trailLength: 1.85, chantPulse: 2, ashRate: 0, mistRate: 7 },
      parts: {
        leadChanter: { off: true },
        voiceDoubles: { off: true },
        chantMist: { size: 0.85, offset: [0.36, 0.15] },
        voiceTrails: { size: 1.25, offset: [0.36, 0] },
        chantRing: { size: 1.5, offset: [0.22, -0.21] },
        light: { off: true },
      },
    },
    steamFigure: {
      about: 'Rising pale steam plume curling upward as a tiny hooded figure condenses within the vapour.',
      colors: ['#cfd9e0', '#636e7a', '#edf4f8', '#ffffff'],
      speed: 0.85,
      glow: 0.55,
      density: 1.25,
      params: { figureScale: 0.65, doubleCount: 1, delayBeat: 0.3, trailLength: 0.55, chantPulse: 1, ashRate: 0, mistRate: 15 },
      parts: {
        voiceDoubles: { off: true },
        voiceTrails: { off: true },
        chantRing: { off: true },
        ashMotes: { off: true },
        leadChanter: { size: 0.78, delay: 0.28, offset: [-0.08, 0.32] },
        chantMist: { size: 1.08, offset: [0.14, -0.30], colors: ['#e8eef2', '#b3bec7', '#f7fafc', '#ffffff'] },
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
