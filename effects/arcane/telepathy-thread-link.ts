import { defineEffect, ease, fade, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { mindAnchor, thoughtBead } from '../../shapes/arcane-telepathy-thread-link.ts';

type Params =
  | 'span'
  | 'filamentWidth'
  | 'pulseRate'
  | 'glowBloom'
  | 'arch'
  | 'braids'
  | 'ripples'
  | 'motes';

// Two seconds: 30 drawings at 15 fps (toon) and 24 at 12 fps (pixel), so stepped themes loop cleanly without stutter.
const PERIOD = 2;
// Opening hand-off: anchors ignite and the silver filament reaches across to lock in, then thickens gently.
const OPEN = 0.36;
// Closing release after stop(): thread narrows, anchors contract, and a last drift of motes lifts away.
const RELEASE = 0.55;
// Extra quad headroom for soft rings so their outer halo never touches quad edges.
const ROOM = 1.3;

const CLOSE_BAND_SOFT = keys([0, 1], [0.12, 1.08], [0.66, 0]);
const CLOSE_ALPHA_SOFT = keys([0, 1], [0.16, 0.95], [0.64, 0]);
const CLOSE_BAND_FLAT = keys([0, 1], [0.12, 1.06], [0.44, 0.54], [0.54, 0]);
const CLOSE_ANCHOR_SOFT = keys([0, 1], [0.14, 1.1], [0.72, 0]);
const CLOSE_ANCHOR_FLAT = keys([0, 1], [0.14, 1.08], [0.44, 0.5], [0.54, 0]);
const CLOSE_PARTICLES = keys([0, 1], [0.32, 0]);

/** Point along the arched telepathy filament at s in 0..1 (from left anchor to right anchor). */
function filamentPoint(s: number, halfSpan: number, arch: number, swayAmp: number, swayPhase: number): Vec2 {
  const x = lerp(-halfSpan, halfSpan, s);
  const env = Math.sin(Math.PI * s);
  const y = arch * env + swayAmp * env * Math.sin(s * Math.PI * 3 - swayPhase);
  return [x, y];
}

/** Tangent angle along the filament so travelling thought beads orient cleanly with the arch. */
function filamentAngle(s: number, halfSpan: number, arch: number): number {
  const dx = 2 * halfSpan;
  const dy = arch * Math.PI * Math.cos(Math.PI * s);
  return Math.atan2(dy, dx);
}

/** Shared builder for full and reduced-motion versions (`calm` steadies the thread and quiets the travelling pulses). */
function make(fx: Fx<Params>, calm: boolean): void {
  const halfSpan = fx.p.span * 0.5;
  const baseW = fx.p.filamentWidth;
  const pulses = Math.max(1, Math.min(4, Math.round(fx.p.pulseRate)));
  const bloom = fx.p.glowBloom;
  const arch = fx.p.arch;
  const braids = fx.p.braids;
  const ripples = fx.p.ripples;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';
  const chunk = fx.look.chunk;

  // Seeded phase offset for organic variation across seeds while staying periodic over PERIOD.
  const seedShift = fx.rand.next() * TAU;

  // Breathing wave: 0 at u=0 and u=1, peaking `pulses` times per period so opening hand-off and loop wrap seamlessly.
  const breath = pulse(pulses);
  const breathGain = (u: number): number => 1 + (calm ? 0.14 : 0.34) * breath(u);

  // Flat themes keep alpha 1 while narrowing and cut to 0 right where width hits 0 so no 0-width ribbon vertices linger.
  const closeBand = flat
    ? { size: CLOSE_BAND_FLAT, alpha: (e: number): number => (e < 0.54 ? 1 : 0) }
    : { size: CLOSE_BAND_SOFT, alpha: CLOSE_ALPHA_SOFT };
  const closeAnchor = flat
    ? {
        size: CLOSE_ANCHOR_FLAT,
        alpha: (e: number): number => (e < 0.54 ? 1 : 0),
        p: { width: (e: number): number => 1 / Math.max(CLOSE_ANCHOR_FLAT(e), 0.48) },
      }
    : { size: CLOSE_ANCHOR_SOFT, alpha: CLOSE_ALPHA_SOFT };
  const closeBead = flat
    ? { size: CLOSE_ANCHOR_FLAT, alpha: (e: number): number => (e < 0.54 ? 1 : 0) }
    : { size: CLOSE_ANCHOR_SOFT, alpha: CLOSE_ALPHA_SOFT };

  // Colour roles: primary, secondary, accent and core all carry substantial visual shares across dark and light backdrops.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const filamentColors: readonly Role[] = own('filament')
    ? ['secondary', 'primary', 'primary', 'secondary']
    : ['secondary', 'primary', 'core', 'primary', 'secondary'];
  const braidColors0: readonly Role[] = own('braidStrands')
    ? ['primary', 'secondary', 'primary']
    : ['secondary', 'secondary', 'primary'];
  const braidColors1: readonly Role[] = own('braidStrands')
    ? ['secondary', 'primary', 'secondary']
    : ['accent', 'accent', 'accent'];
  const moteColors: readonly Role[] = own('thoughtMotes')
    ? ['primary', 'secondary']
    : onDark
      ? ['core', 'accent', 'secondary']
      : ['accent', 'secondary', 'primary'];

  // Filament tapers slightly near the anchor joints while remaining plump across the middle span.
  const threadTaper = (q: number): number => 0.42 + 0.58 * Math.sin(Math.PI * q) ** 0.45;
  const braidTaper = (q: number): number => Math.sin(Math.PI * q) ** 0.65;

  // Width slightly boosted in flat/pixel themes so the silver filament stays crisp at 96px thumbnail scale.
  const mainW = baseW * (pix ? 1.25 : flat ? 1.12 : 1) * (0.88 + 0.14 * bloom);
  const swayAmp = calm ? 0.015 : 0.045;

  // ---- 1. Opening phase (loop: false, dur: OPEN): anchors bloom and the silver thread draws across from left to right,
  // ending at the exact standing width and geometry at OPEN so the hand-off is invisible.
  const openAnchors = (u: number): number => 0.24 + 0.76 * ease.outBack(u);
  const anchorSize = (0.4 + 0.15 * bloom + 0.36 * baseW) * (pix ? 1.18 : flat ? 1.05 : 1.08);
  const anchorWidth = Math.max(0.095, 0.085 * chunk * (0.85 + 0.18 * bloom));
  const endpoints: readonly Vec2[] = [[-halfSpan, 0], [halfSpan, 0]];

  // Opening filament sweep across the gap
  fx.ribbon({
    name: 'filament',
    loop: false,
    dur: OPEN,
    path: (s, u) => filamentPoint(s, halfSpan, arch, swayAmp * ease.out(u), seedShift),
    head: ramp(0, 1, ease.outCubic),
    tail: 0,
    width: (u) => mainW * (0.45 + 0.55 * ease.out(u)),
    taper: threadTaper,
    color: filamentColors,
    alpha: 1,
    glow: soft ? 0.85 : 0.12,
    segments: 30,
  });

  // Opening anchor ignition at both foreheads
  endpoints.forEach((pos, idx) => {
    const dir = idx === 0 ? 1 : -1;
    if (soft) {
      fx.shape(glow, {
        name: 'anchors',
        loop: false,
        dur: OPEN,
        pos,
        size: (u) => anchorSize * (1.25 + 0.55 * bloom) * openAnchors(u),
        color: 'secondary',
        color2: 'primary',
        glow: 1,
        alpha: (u) => Math.min(0.68, (0.28 + 0.2 * bloom) * ease.out(u)),
        p: { power: 1.8 },
      });
    }
    fx.shape(mindAnchor, {
      name: 'anchors',
      loop: false,
      dur: OPEN,
      pos,
      size: (u) => anchorSize * openAnchors(u),
      color: 'primary',
      color2: 'secondary',
      color3: own('anchors') ? 'secondary' : 'core',
      glow: soft ? 0.9 : 0.12,
      alpha: 1,
      p: {
        radius: 0.56,
        width: anchorWidth,
        pulse: 0,
        spin: calm ? idx * 0.4 : (u) => idx * 0.4 + dir * 0.35 * (u - 1) ** 2,
      },
    });
  });

  // ---- 2. Standing phase (at: OPEN, loops seamlessly every PERIOD = 2s).

  // Soft luminous bloom aura sheath along the middle of the filament (soft themes)
  if (soft) {
    fx.shape(glow, {
      name: 'filament',
      at: OPEN,
      pos: [0, arch * 0.65],
      size: [
        (u) => (halfSpan * 1.15 + 0.25 * bloom) * (0.96 + 0.06 * breath(u)),
        (u) => (0.28 + 0.34 * bloom + baseW) * (0.88 + 0.24 * breath(u)),
      ],
      color: 'secondary',
      color2: 'primary',
      glow: 1,
      alpha: (u) => Math.min(0.55, (0.14 + 0.16 * bloom) * (0.75 + 0.45 * breath(u))),
      p: { radius: 0.9, power: 2.0 },
      close: { size: CLOSE_BAND_SOFT, alpha: CLOSE_ALPHA_SOFT },
    });
  }

  // Braided helical companion whisper strands weaving around the central filament
  if (braids > 0) {
    const braidAmp = (0.14 + 0.13 * braids) * Math.min(1.2, fx.p.span / 2.6);
    const braidW = Math.max(0.062, baseW * (0.38 + 0.22 * braids)) * (pix ? 1.28 : flat ? 1.12 : 1);
    const waveTurns = calm ? 0 : pulses;

    for (let b = 0; b < 2; b += 1) {
      const sign = b === 0 ? 1 : -1;
      const offset = b * Math.PI + seedShift;
      fx.ribbon({
        name: 'braidStrands',
        at: OPEN,
        path: (s, u) => {
          const base = filamentPoint(s, halfSpan, arch, swayAmp, seedShift + (calm ? 0 : u * TAU * pulses));
          const env = Math.sin(Math.PI * s);
          const helix = Math.sin(s * TAU * 2.0 - sign * u * TAU * waveTurns + offset) * braidAmp * env;
          return [base[0], base[1] + helix];
        },
        width: (u) => braidW * (0.86 + 0.22 * breath(u)),
        taper: braidTaper,
        color: b === 0 ? braidColors0 : braidColors1,
        alpha: soft ? 0.85 : 1,
        glow: soft ? 0.85 : 0.1,
        segments: 44,
        close: closeBand,
      });
    }
  }

  // Hero central silver telepathy filament breathing in sync with the pair
  fx.ribbon({
    name: 'filament',
    at: OPEN,
    path: (s, u) => filamentPoint(s, halfSpan, arch, swayAmp, seedShift + (calm ? 0 : u * TAU * pulses)),
    width: (u) => mainW * breathGain(u),
    taper: threadTaper,
    color: filamentColors,
    alpha: 1,
    glow: soft ? 0.92 : 0.14,
    segments: 34,
    close: closeBand,
  });

  // ---- 3. Travelling thought-pulse beads gliding back and forth ON the filament between the two minds.
  const beadW = (0.36 + 0.14 * bloom + 0.55 * baseW) * (flat ? 1.08 : 1.15);
  const beadH = (0.24 + 0.1 * bloom + 0.5 * baseW) * (flat ? 1.1 : 1.2);

  for (let i = 0; i < 2; i += 1) {
    // Bead 0 travels left -> right; Bead 1 travels right -> left, staggered by 0.35 cycle so both are visibly distinct.
    const reverse = i === 1;
    const phaseShift = i * 0.35;
    const travelS = (u: number): number => {
      if (calm) return reverse ? 0.68 : 0.32;
      const frac = (u * pulses + phaseShift) % 1;
      const eased = ease.inOut(frac);
      return reverse ? 1 - eased : eased;
    };
    const beadPos = (u: number): Vec2 => {
      const s = travelS(u);
      return filamentPoint(s, halfSpan, arch, swayAmp, seedShift + (calm ? 0 : u * TAU * pulses));
    };
    const beadVis = (u: number): number => {
      if (calm) return 0.9 + 0.18 * breath(u);
      const frac = (u * pulses + phaseShift) % 1;
      return Math.sin(Math.PI * frac) ** 0.45;
    };

    fx.shape(thoughtBead, {
      name: 'pulseBeads',
      at: OPEN,
      pos: beadPos,
      size: [(u) => beadW * beadVis(u), (u) => beadH * beadVis(u)],
      rot: (u) => filamentAngle(travelS(u), halfSpan, arch),
      color: 'accent',
      color2: 'accent',
      color3: own('pulseBeads') ? 'secondary' : 'core',
      glow: soft ? 0.98 : 0.18,
      alpha: 1,
      p: { rx: 0.58, ry: 0.32 },
      close: closeBead,
    });
  }

  // ---- 4. Forehead mind-anchors at both ends, breathing in time with the filament.
  endpoints.forEach((pos, idx) => {
    const dir = idx === 0 ? 1 : -1;
    if (soft) {
      fx.shape(glow, {
        name: 'anchors',
        at: OPEN,
        pos,
        size: (u) => anchorSize * (1.25 + 0.55 * bloom) * (0.9 + 0.22 * breath(u)),
        color: 'secondary',
        color2: 'primary',
        glow: 1,
        alpha: (u) => Math.min(0.7, (0.28 + 0.2 * bloom) * (0.85 + 0.3 * breath(u))),
        p: { power: 1.8 },
        close: { size: CLOSE_ANCHOR_SOFT, alpha: CLOSE_ALPHA_SOFT },
      });
    }
    fx.shape(mindAnchor, {
      name: 'anchors',
      at: OPEN,
      pos,
      size: (u) => anchorSize * (0.94 + 0.14 * breath(u)),
      color: 'primary',
      color2: 'secondary',
      color3: own('anchors') ? 'secondary' : 'core',
      glow: soft ? 0.92 : 0.14,
      alpha: 1,
      p: {
        radius: 0.56,
        width: anchorWidth,
        pulse: (u) => breath(u),
        spin: calm ? idx * 0.4 : (u) => idx * 0.4 + dir * u * TAU,
      },
      close: closeAnchor,
    });

    // ---- 5. Expanding whisper ripples pulsing outward from each mind-anchor on every breath.
    if (ripples > 0) {
      const rippleSize = (0.62 + 0.34 * ripples) * (0.85 + 0.12 * bloom);
      const stagger = idx * 0.5;
      const localU = (u: number): number => (u * pulses + stagger) % 1;
      if (flat) {
        // Keep flat rings thick enough to show vivid colour inside their ink outline (toon) and span >=2 art pixels (pixel).
        const flatPeakW = Math.max(0.145 * chunk, pix ? 0.24 / rippleSize : 0.16);
        fx.shape(solidRing, {
          name: 'whisperRipples',
          at: OPEN,
          pos,
          size: rippleSize,
          color: 'accent',
          color2: 'secondary',
          glow: 0,
          alpha: 1,
          p: {
            radius: (u) => 0.28 + 0.58 * ease.outCubic(localU(u)),
            width: (u) => {
              const lu = localU(u);
              if (lu > 0.72) return 0;
              const raw = lu < 0.08 ? flatPeakW * (lu / 0.08) : flatPeakW * (1 - (lu - 0.08) / 0.64);
              return raw < (pix ? 0.16 / rippleSize : 0.085) ? 0 : raw;
            },
          },
          close: closeAnchor,
        });
      } else {
        fx.shape(ring, {
          name: 'whisperRipples',
          at: OPEN,
          pos,
          size: rippleSize * ROOM,
          color: 'accent',
          color2: 'accent',
          glow: 0.85,
          alpha: (u) => {
            const lu = localU(u);
            return keys([0, 0], [0.12, 0.78], [0.85, 0])(lu);
          },
          p: {
            radius: (u) => (0.22 + 0.66 * ease.outCubic(localU(u))) / ROOM,
            width: (u) => ramp(0.11 / ROOM, 0.03 / ROOM, ease.out)(localU(u)),
            bloom: 0.65,
          },
          close: { size: CLOSE_ANCHOR_SOFT, alpha: CLOSE_ALPHA_SOFT },
        });
      }
    }
  });

  // ---- 6. Buoyant thought motes & whisper sparks drifting upward off the filament (themed sprites so Styling.shapes works).
  const moteRate = fx.p.motes * fx.intensity;
  const particleSizeCurve = pix
    ? keys([0, 0.45], [0.14, 1], [0.76, 0.85], [1, 0])
    : keys([0, 0.25], [0.14, 1], [0.8, 0.85], [1, 0.2]);
  const particleAlphaCurve = pix ? undefined : fade(0.1, 0.3);

  if (moteRate > 0) {
    const lineFrom = { shape: 'line' as const, from: [-halfSpan * 0.9, arch * 0.35] as Vec2, to: [halfSpan * 0.9, arch * 0.35] as Vec2 };
    fx.sprites({
      name: 'thoughtMotes',
      at: 0.1,
      sprite: 'mote',
      rate: moteRate * 0.62,
      life: [0.55, 1.0],
      from: lineFrom,
      dir: Math.PI / 2,
      spread: 1.35,
      speed: [0.22, 0.65],
      // Real upward buoyancy: Styling.gravity scales this (0 stops the lift, -1 draws downward).
      gravity: -1.75,
      drag: 1.5,
      wobble: { amp: calm ? 0.05 : 0.16, freq: calm ? 0.9 : 1.8 },
      size: [0.055, 0.095],
      sizeOver: particleSizeCurve,
      alphaOver: particleAlphaCurve,
      color: moteColors,
      glow: soft ? 0.95 : 0.1,
      close: { size: CLOSE_PARTICLES },
    });

    fx.sprites({
      name: 'thoughtMotes',
      at: 0.12,
      sprite: 'spark',
      rate: moteRate * 0.38,
      life: [0.4, 0.5],
      from: lineFrom,
      dir: Math.PI / 2,
      spread: 1.7,
      speed: [0.35, 0.95],
      gravity: -1.5,
      drag: 1.8,
      size: [0.045, 0.075],
      aspect: pix ? 1 : [1.8, 3.0],
      sizeOver: particleSizeCurve,
      alphaOver: particleAlphaCurve,
      color: moteColors,
      glow: soft ? 1 : 0.12,
      close: { size: CLOSE_PARTICLES },
    });

    // Closing gentle release of motes rising off the fading thread on stop().
    fx.sprites({
      name: 'thoughtMotes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.motes * 0.45 * k)),
      emit: 0.08,
      life: [0.16, 0.24],
      from: lineFrom,
      dir: Math.PI / 2,
      spread: 1.4,
      speed: [0.45, 1.2],
      gravity: -1.6,
      drag: 1.8,
      size: [0.055, 0.09],
      sizeOver: keys([0, 1], [0.68, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: moteColors,
      glow: soft ? 0.9 : 0.1,
    });
  }

  // ---- 7. Gentle breathing ambient light centred on the telepathy link.
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => (0.55 + 0.3 * bloom) * (0.75 + 0.35 * breath(u)),
    radius: halfSpan * 2.2 + 1.4,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- Subtle camera feel and timed psychic chime/hum sounds.
  fx.feel({ zoom: 0.015 });
  fx.feel({ when: 'stop', shake: 0.025 });
  fx.sound('sparkle', { volume: 0.42, pitch: 1.25 });
  fx.sound('charge', { loop: true, volume: 0.28, pitch: 1.35 });
  fx.sound('sparkle', { when: 'stop', volume: 0.34, pitch: 0.85 });
}

export default defineEffect({
  id: 'arcane.telepathy-thread-link',
  title: 'Telepathy Thread Link',
  category: 'arcane',
  kind: 'cord',
  objects: [],
  use: 'A luminous telepathic filament bridges two linked minds, thickening as they connect and pulsing in rhythm with travelling thought beads and whisper rings.',
  find: {
    en: ['telepathy', 'mind link', 'psychic thread', 'silver filament', 'soul tether', 'thought beam', 'arcane tether', 'mental bond'],
    zh: ['心灵感应', '精神链接', '意念丝线', '银色光丝', '灵魂连接', '思维光束'],
  },
  events: ['debuff.charm', 'absorb'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.1,
  extent: 2.6,
  // At span 4.8 (half 2.4), ripples 2.0 (quad ~1.6) and glowBloom 2.0, anchors and whisper rings reach ~4.2 units.
  extentMax: 4.5,
  elemental: true,
  source: 'telepathy-thread-link/silver-filament-between-two-heads',
  params: {
    span: {
      default: 3.0, min: 1.4, max: 4.8,
      about: 'Distance between the two forehead mind-anchors in units.',
    },
    filamentWidth: {
      default: 0.16, min: 0.07, max: 0.34,
      about: 'Thickness of the central luminous telepathy filament in units.',
    },
    pulseRate: {
      default: 2, min: 1, max: 4,
      about: 'Breathing pulses and thought-wave cycles per 2 s period; rounded to a whole number so the loop has no jump.',
    },
    glowBloom: {
      default: 1.0, min: 0.3, max: 2.0,
      about: 'Strength and reach of the luminous halo bloom around the filament, anchors and thought pulses.',
    },
    arch: {
      default: 0.28, min: -0.55, max: 0.55,
      about: 'Gentle vertical bow of the thread between the two minds in units; negative sags downward, 0 holds straight.',
    },
    braids: {
      default: 1.0, min: 0, max: 2.0,
      about: 'Amplitude and width of the helical companion whisper strands weaving around the thread; 0 for none.',
    },
    ripples: {
      default: 1.0, min: 0, max: 2.0,
      about: 'Size and reach of the expanding whisper rings pulsing from both anchors; 0 for none.',
    },
    motes: {
      default: 14, min: 0, max: 36,
      about: 'Luminous thought motes and sparks drifting upward off the filament per second; 0 for none.',
    },
  },
  variants: {
    whisper: {
      about: 'A quiet silver mindlink with a slender thread, slow single-breath pulses, no braids and sparse motes.',
      colors: ['#dceeff', '#7da2cc', '#ffffff'],
      speed: 0.75,
      params: { filamentWidth: 0.1, pulseRate: 1, braids: 0, ripples: 0.65, motes: 6, glowBloom: 0.8 },
    },
    psyche: {
      about: 'An intense violet telepathic surge: a thick, fast-pulsing conduit wrapped in wide cyan whisper braids.',
      colors: ['#c46bff', '#5b2cff', '#66f7ff'],
      params: { filamentWidth: 0.28, pulseRate: 4, glowBloom: 1.7, braids: 1.8, ripples: 1.6, motes: 28 },
    },
    dream: {
      about: 'A warm golden dream-share: a high-arching amber thread with broad soft bloom and slow buoyant motes.',
      colors: ['#ffd466', '#d97834', '#fff5cc'],
      speed: 0.65,
      params: { arch: 0.5, span: 3.6, glowBloom: 1.8, pulseRate: 1, motes: 26, ripples: 1.3 },
    },
    taut: {
      about: 'A compact, razor-straight crimson mind-lock pulsing rapidly between nearby heads with no whisper rings.',
      colors: ['#ff5c77', '#a81c44', '#ffe169'],
      params: { span: 1.8, arch: 0, filamentWidth: 0.13, pulseRate: 3, ripples: 0, braids: 0.7 },
    },
    hush: {
      about: 'Pure silver focus: only the glowing central filament, travelling thought beads and forehead anchors.',
      params: { filamentWidth: 0.22, arch: 0.12, braids: 0, ripples: 0, motes: 0 },
    },
    canopyLines: {
      about: 'Pulsing green and golden light lines spanning gently between trees, with glowing travelling pulses and drifting forest motes.',
      colors: ['#8aff85', '#1f8a52', '#ffe875'],
      speed: 0.9,
      params: { span: 4.1, arch: -0.22, filamentWidth: 0.1, braids: 1.25, pulseRate: 3, glowBloom: 1.35, ripples: 0, motes: 24 },
      parts: { anchors: { off: true }, pulseBeads: { size: 0.78 } },
    },
    silverStars: {
      about: 'Four-pointed stars pulse along three gently waving silver threads.',
      colors: ['#dce6f7', '#889bb8', '#fff9de'],
      speed: 0.85,
      gravity: -0.65,
      shapes: { mote: 'star', spark: 'star' },
      params: { span: 4.2, arch: 0.12, filamentWidth: 0.08, braids: 1, pulseRate: 2, glowBloom: 0.75, ripples: 0, motes: 17 },
      parts: { anchors: { off: true }, pulseBeads: { off: true }, thoughtMotes: { size: 3.6 } },
    },
    nodePulse: {
      about: 'Thin blue light lines pulse between two glowing nodes as bright signals pass in opposite directions.',
      colors: ['#42eaff', '#246bff', '#96ffda'],
      params: { span: 3.9, arch: 0, filamentWidth: 0.13, braids: 0.6, pulseRate: 3, glowBloom: 1, ripples: 0, motes: 0 },
      parts: { anchors: { size: 1.18 }, pulseBeads: { size: 0.95 } },
    },
    coolingWire: {
      about: 'A fine steel thread pulses faintly as the last amber flecks of heat fade along it.',
      colors: ['#afb8c1', '#4d5968', '#ff994f'],
      speed: 0.72,
      glow: 0.55,
      params: { span: 4.6, arch: -0.15, filamentWidth: 0.16, pulseRate: 1, glowBloom: 0.65, braids: 0, ripples: 0, motes: 0 },
      parts: { anchors: { off: true }, pulseBeads: { size: 0.52 }, light: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
