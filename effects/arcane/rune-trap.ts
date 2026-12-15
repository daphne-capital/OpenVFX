import { defineEffect, ease, fade, fall, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Pen, SimIo } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { runeCircle, runeColumn, runeGlyph } from '../../shapes/rune-trap.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'radius'
  | 'pulseRate'
  | 'pulseDepth'
  | 'notches'
  | 'glyphSize'
  | 'glyphBarbs'
  | 'motes'
  | 'moteRise'
  | 'rimWidth';

const UP = Math.PI / 2;
/** Two seconds: a whole number of frames in toon (30 at 15 fps) and pixel (24 at 12 fps), matching the slow 2 s pulse. */
const PERIOD = 2;
/** Seconds the opening arming animation takes on flat themes before handing off to the standing loop. */
const OPEN = 0.24;
/** Seconds the fade/close takes after stop(). */
const RELEASE = 0.55;
/** Outer circle radius inside its quad, leaving generous room for soft glow halos so the quad never clips. */
const CIRCLE = 0.78;
/** Margin for expanding rings so their glow stays inside the quad. */
const ROOM = 1.22;
/** Seconds triggered breakup motes take to shrink out when the effect is stopped on flat themes. */
const SIM_SHRINK = 0.25;

interface BreakMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  shard: boolean;
  r: number;
}

interface BreakState {
  rng: Rng;
  triggered: boolean;
  trigAge: number;
  motes: BreakMote[];
}

/** Clean inward collapse for flat themes: swells slightly, then shrinks solidly to zero well before the release ends. */
function closeIn(e: number): number {
  if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
  return 1.06 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.6)));
}

/** Shared builder for normal and reduced-motion (`calm`) versions so the two stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const rise = fx.p.moteRise;
  const depth = fx.p.pulseDepth;
  const notches = Math.round(fx.p.notches);
  const pulses = calm ? 0 : Math.round(fx.p.pulseRate);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;

  const quad = R / CIRCLE;
  // Keep the central rune mostly upright with a slight per-play tilt so it always reads as a deliberate inscribed glyph.
  const glyphPhase = fx.rand.range(-0.06, 0.06);
  const circlePhase = fx.rand.range(-0.12, 0.12);
  // Hard-edged and pixel themes scale stroke weight by chunk so lines never vanish or break up on troughs.
  const baseRim = 0.056 * fx.p.rimWidth * chunk;
  const baseStroke = 0.066 * fx.p.rimWidth * (pixel ? chunk * 0.9 : Math.sqrt(chunk));
  const glyphScale = 0.56 * fx.p.glyphSize;

  /** Live trigger signal set by the game via handle.set('triggered', 1). */
  const trig = (): number => Math.max(0, Math.min(1, fx.input('triggered', 0)));

  /** Smooth periodic pulse 0..1 that starts and ends at 0 with zero slope, keeping loops seamless. */
  const beat = (u: number): number => (pulses <= 0 ? 0.45 : 0.5 - 0.5 * Math.cos(u * TAU * pulses));

  /** Combined brightness pulse for the circle and glyph, flared to 1 when triggered. */
  const pulseAt = (u: number): number => {
    const t = trig();
    const b = beat(u);
    const dormant = Math.min(1, 0.14 + (0.28 + 0.58 * depth) * b);
    return Math.min(1, dormant + t * (1 - dormant));
  };

  // Standing alpha: dim-to-medium on soft themes so the slow 2 s pulse reads clearly, full solid on flat themes
  // (where alpha < 1 turns into a grey ghost in toon or a checkerboard in pixel; flat themes pulse via colour & weight).
  const standAlpha = (u: number): number => {
    if (flat) return 1;
    const t = trig();
    const b = beat(u);
    const low = Math.max(0.46, 0.78 - 0.24 * depth);
    const high = Math.min(1, 0.84 + 0.16 * depth);
    const dormant = low + (high - low) * b;
    return Math.min(1, dormant + t * (1 - dormant));
  };

  // Endings on stop(): soft themes fade smoothly; flat themes stay solid and shrink cleanly shut (no speckles/ghosts).
  const closeSoft = {
    alpha: keys([0, 1], [0.76, 0]),
    size: ramp(1, 0.92, ease.in),
  };
  const closeCircle = flat ? { size: closeIn } : closeSoft;
  const closeGlyph = flat ? { size: closeIn } : closeSoft;

  const circleParams = {
    radius: CIRCLE,
    width: (u: number): number => baseRim * (1 + (flat ? 0.16 : 0.08) * depth * beat(u) + 0.25 * trig()),
    notches,
    notchSize: 0.145 * Math.min(1.25, 0.85 + 0.15 * fx.p.rimWidth),
    inner: 0.84,
    pulse: pulseAt,
    trig,
    phase: circlePhase,
    solid: flat ? 1 : 0,
    bloom: soft ? 1 : 0,
  };

  const glyphParams = {
    scale: glyphScale,
    stroke: (u: number): number => baseStroke * (1 + (flat ? 0.14 : 0.08) * depth * beat(u) + 0.28 * trig()),
    barbs: fx.p.glyphBarbs,
    pulse: pulseAt,
    trig,
    phase: glyphPhase,
    solid: flat ? 1 : 0,
    bloom: soft ? 1 : 0,
  };

  // ---- Opening: arming ring snaps onto the floor; on flat themes the circle & glyph grow cleanly into place
  //      so they are never drawn half-faded during the attack window.
  if (flat) {
    const grow = (u: number): number => 0.25 + 0.75 * ease.outBack(u);
    fx.shape(runeCircle, {
      name: 'circle', space: 'ground', loop: false, dur: OPEN, size: (u) => quad * grow(u),
      color: 'primary', color2: 'core', color3: 'secondary', glow: 0.35, p: circleParams, close: closeCircle,
    });
    fx.shape(runeGlyph, {
      name: 'glyph', space: 'ground', loop: false, dur: OPEN, size: (u) => quad * grow(u),
      color: 'primary', color2: 'core', color3: 'secondary', glow: 0.5, p: glyphParams, close: closeGlyph,
    });
    fx.shape(solidRing, {
      name: 'pulse', space: 'ground', loop: false, dur: 0.32, size: quad * ROOM,
      color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.32 / ROOM, CIRCLE / ROOM, ease.outCubic), width: ramp(0.11, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'pulse', space: 'ground', loop: false, dur: 0.34, size: quad * ROOM,
      color: 'primary', color2: 'core', glow: 0.85, alpha: fall(0.22, ease.out),
      p: { radius: ramp(0.36 / ROOM, (CIRCLE * 1.04) / ROOM, ease.outCubic), width: ramp(0.12 / ROOM, 0.025 / ROOM, ease.out), bloom: 0.7 },
    });
  }

  // ---- Floor glow & trigger column of light (part: 'glow')
  // Soft themes get a dim pulsing pool of arcane light under the glyph that flares bright on trigger.
  if (soft) {
    fx.shape(glow, {
      name: 'glow', space: 'ground', size: () => R * (1.28 + 0.22 * trig()),
      color: 'secondary', color2: 'primary', glow: 0.9,
      alpha: (u) => {
        const t = trig();
        const dormant = 0.2 + 0.24 * depth * beat(u);
        return Math.min(0.95, dormant + t * (0.9 - dormant));
      },
      p: { power: 1.8 },
      close: { alpha: keys([0, 1], [0.75, 0]) },
    });
  }

  // Vertical column of light: silent while dormant (alpha 0), shoots straight upward when 'triggered' > 0.
  const colH = 2.1 + 1.15 * rise;
  fx.shape(runeColumn, {
    name: 'glow',
    pos: [0, colH * 0.5],
    size: [R * 1.1, colH * 0.5],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.95,
    alpha: () => {
      const t = trig();
      return t > 0.02 ? Math.min(1, t * 1.15) : 0;
    },
    p: {
      width: () => 0.44 + 0.14 * trig(),
      reach: () => Math.min(1, 0.25 + 0.75 * trig()),
      core: 0.42,
      solid: flat ? 1 : 0,
    },
    close: {
      alpha: keys([0, 1], [0.7, 0]),
      p: { width: keys([0, 1], [0.72, 0]) },
    },
  });

  // ---- Standing dormant floor snare: outer notched circle + single large central glyph
  fx.shape(runeCircle, {
    name: 'circle', space: 'ground', at: flat ? OPEN : 0, size: () => quad * (1 + 0.04 * trig()),
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.75 : 0.3,
    alpha: standAlpha, p: circleParams, close: closeCircle,
  });

  fx.shape(runeGlyph, {
    name: 'glyph', space: 'ground', at: flat ? OPEN : 0, size: () => quad * (1 + 0.06 * trig()),
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.9 : 0.45,
    alpha: standAlpha, p: glyphParams, close: closeGlyph,
  });

  // ---- Periodic snare pulse ring: ripples gently across the floor on every beat (seamless at u = 0 and u = 1).
  if (pulses > 0) {
    const cycle = (u: number): number => (u * pulses) % 1;
    const waveWindow = (u: number): number => {
      const c = cycle(u);
      return c > 0.12 && c < 0.78 ? (c - 0.12) / 0.66 : -1;
    };
    if (flat) {
      fx.shape(solidRing, {
        name: 'pulse', space: 'ground', at: OPEN, size: quad * ROOM,
        color: 'accent', color2: 'core', glow: 0,
        p: {
          radius: (u) => {
            const w = waveWindow(u);
            return w < 0 ? 0.1 : (0.28 + (CIRCLE * 0.96 - 0.28) * ease.outCubic(w)) / ROOM;
          },
          width: (u) => {
            const w = waveWindow(u);
            if (w < 0) return 0;
            const env = Math.sin(w * Math.PI);
            return 0.055 * Math.sqrt(chunk) * (0.6 + 0.4 * depth) * env;
          },
        },
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'pulse', space: 'ground', at: OPEN, size: quad * ROOM,
        color: 'accent', color2: 'core', glow: 0.85,
        alpha: (u) => {
          const w = waveWindow(u);
          if (w < 0) return 0;
          return (0.35 + 0.45 * Math.min(1, depth)) * Math.sin(w * Math.PI);
        },
        p: {
          radius: (u) => {
            const w = waveWindow(u);
            return w < 0 ? 0.2 : (0.24 + (CIRCLE * 1.02 - 0.24) * ease.outCubic(w)) / ROOM;
          },
          width: (u) => {
            const w = waveWindow(u);
            return w < 0 ? 0.01 : (0.08 - 0.05 * w) / ROOM;
          },
          bloom: 0.7,
        },
        close: closeSoft,
      });
    }
  }

  // ---- Hovering motes above the rune (part: 'motes')
  // Real buoyant negative gravity so Styling.gravity and Styling.wind act naturally on every mote.
  // Max life is 1.0 s, which divides PERIOD = 2.0 s exactly so the loop is seamless.
  const moteShrink = { size: keys([0, 1], [0.38, 0]) };
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * n, life: [0.65, 1],
    from: { shape: 'disc', r: R * 0.85, at: [0, 0.05] },
    dir: UP, spread: 0.45, speed: [0.16 * rise, 0.42 * rise], gravity: -0.64 * rise, drag: 1.4,
    size: [0.065, 0.11], sizeOver: keys([0, 0.15], [0.18, 1], [0.78, 0.88], [1, 0]),
    alphaOver: fade(0.12, 0.28), wobble: calm ? undefined : { amp: 0.12, freq: 1.35 },
    color: ['core', 'primary', 'secondary'], glow: 1, close: moteShrink,
  });

  // Triggered breakup simulation (same 'motes' part): stays quiet while dormant; when the game sets 'triggered' > 0,
  // shatters the rune into rising glowing motes & shards accelerated by io.gravity and io.wind.
  const simSeed = fx.rand.int(0x7fffffff);
  fx.sim<BreakState>({
    name: 'motes',
    init: () => ({ rng: new Rng(simSeed), triggered: false, trigAge: 0, motes: [] }),
    step: (s, dt, _t, _rng, io) => {
      const active = io.input('triggered', 0) > 0.05;
      if (active && !s.triggered && !io.stopped) {
        s.triggered = true;
        s.trigAge = 0;
        const count = Math.max(8, Math.round(28 * io.intensity * io.density));
        for (let i = 0; i < count; i += 1) {
          const ang = s.rng.angle();
          const rad = R * Math.sqrt(s.rng.next()) * 0.85;
          const isShard = i % 3 === 0;
          s.motes.push({
            x: Math.cos(ang) * rad,
            y: Math.sin(ang) * rad * 0.55,
            vx: Math.cos(ang) * s.rng.range(0.4, 1.3),
            vy: s.rng.range(1.2, 2.8) * rise,
            age: 0,
            life: s.rng.range(0.45, 0.9),
            size: isShard ? s.rng.range(0.08, 0.14) : s.rng.range(0.06, 0.11),
            shard: isShard,
            r: s.rng.next(),
          });
        }
      } else if (!active) {
        s.triggered = false;
      }
      if (s.triggered) s.trigAge += dt;
      for (let i = s.motes.length - 1; i >= 0; i -= 1) {
        const m = s.motes[i]!;
        m.age += dt;
        if (m.age >= m.life) {
          s.motes.splice(i, 1);
        } else {
          // Buoyant upward pull scaled by io.gravity, plus horizontal wind push.
          m.vx += io.wind * dt;
          m.vy += 1.6 * rise * io.gravity * dt;
          m.vx *= Math.max(0, 1 - 1.2 * dt);
          m.vy *= Math.max(0, 1 - 0.6 * dt);
          m.x += m.vx * dt;
          m.y += m.vy * dt;
        }
      }
    },
    draw: (s, pen: Pen, _t, io) => {
      if (s.motes.length === 0) return;
      const stopScale = !flat || !io.stopped ? 1 : Math.max(0, 1 - io.sinceStop / SIM_SHRINK);
      if (stopScale <= 0) return;
      for (const m of s.motes) {
        const u = m.age / m.life;
        const shrink = (1 - ease.in(u)) * stopScale;
        if (shrink > 0.02) {
          const rot = Math.atan2(m.vy, m.vx);
          if (soft) {
            pen.mark({ x: m.x, y: m.y, size: m.size * 2.2 * shrink, sprite: 'glow', color: 'primary', alpha: 0.45 * (1 - u), rand: m.r });
          }
          pen.mark({
            x: m.x, y: m.y, size: m.size * shrink, sprite: m.shard ? 'shard' : 'mote',
            aspect: m.shard && !pixel ? 1.8 : 1, rot: pixel ? 0 : rot,
            color: u < 0.35 ? 'core' : m.shard ? 'accent' : 'primary',
            alpha: flat ? 1 : 1 - u * u, glow: flat ? 0 : 1, rand: m.r,
          });
        }
      }
    },
  });

  // On stop(), a brief fading wisp of motes lifts off the dissipating rune and vanishes well before the release ends.
  const stopMotes = Math.round(fx.p.motes * 0.55 * k);
  if (stopMotes > 0) {
    fx.sprites({
      name: 'motes', when: 'stop', sprite: 'mote', count: stopMotes, emit: 0.08, life: [0.2, 0.3],
      from: { shape: 'disc', r: R * 0.72 }, dir: UP, spread: 0.4, speed: [0.9 * rise, 1.8 * rise],
      gravity: -0.8 * rise, drag: 1.4, size: [0.055, 0.09],
      sizeOver: keys([0, 1], [0.6, 0.85], [1, 0]), alphaOver: fade(0.05, 0.25),
      color: ['core', 'primary'], glow: 0.9,
    });
  }

  // ---- Point light over the floor rune, breathing gently and flaring on trigger
  fx.light({
    name: 'light', pos: [0, 0.35], color: 'primary',
    intensity: (u) => {
      const t = trig();
      const dormant = 0.4 + 0.45 * depth * beat(u);
      return dormant + t * 2.2;
    },
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.78, 0]) },
  });

  // ---- Audio & subtle feel
  fx.sound('sparkle', { volume: 0.42, pitch: 0.85 });
  fx.sound('charge', { loop: true, volume: 0.24, pitch: 0.72 });
  fx.sound('whoosh', { when: 'stop', volume: 0.38, pitch: 0.85 });
  if (!calm) {
    fx.feel({ shake: 0.03 });
  }
}

export default defineEffect({
  id: 'arcane.rune-trap',
  title: 'Rune trap',
  category: 'arcane',
  use: 'A dormant arcane floor snare waiting to be stepped on: place it on the floor, set the "triggered" input to 1 when sprung to flare the glyph and shoot up a light column, or stop it to disarm and fade.',
  find: {
    en: ['rune trap', 'magic trap', 'floor rune', 'arcane snare', 'glyph trap', 'sigil trap', 'trigger rune', 'dormant hazard'],
    zh: ['符文陷阱', '魔法陷阱', '地面符文', '奥术陷阱', '触发符文', '印记陷阱'],
  },
  events: [],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.14,
  extent: 2.1,
  // Hovering motes rise above the ground rune, so the framing sits slightly above the floor origin.
  center: [0, 0.15],
  // At radius 2.6, moteRise 2 and rimWidth 2 together, the expanding pulse quad and rising motes stay within 4.3 units.
  extentMax: 4.3,
  elemental: true,
  params: {
    radius: { default: 1.25, min: 0.6, max: 2.6, about: 'Radius of the snare circle on the floor, in units; 1.25 spans a standard floor tile.' },
    pulseRate: { default: 1, min: 0, max: 3, about: 'Pulses per 2 s cycle; 1 pulses slowly every 2 s, 0 holds steady. Rounded to a whole number.' },
    pulseDepth: { default: 0.7, min: 0.15, max: 1.4, about: 'How strongly the rune and its glow brighten on each pulse.' },
    notches: { default: 4, min: 0, max: 8, about: 'Inward-pointing snare teeth round the circle rim; 0 leaves a plain ring. Rounded to a whole number.' },
    glyphSize: { default: 1, min: 0.55, max: 1.35, about: 'Scale of the single central glyph inside the circle.' },
    glyphBarbs: { default: 1, min: 0, max: 2, about: 'Glyph detail: 0 is a stark diamond spear-stave, 1 adds an inverted snare triangle, 2 adds a full hexagram binding seal.' },
    motes: { default: 10, min: 0, max: 32, about: 'Tiny motes hovering upward above the floor rune per second.' },
    moteRise: { default: 1, min: 0.4, max: 2, about: 'How strongly hovering motes float upward above the trap, and how tall the triggered light column shoots.' },
    rimWidth: { default: 1, min: 0.5, max: 2, about: 'Stroke thickness of the snare circle and central rune glyph.' },
  },
  variants: {
    frostSnare: {
      about: 'An icy crystal snare in pale cyan and deep blue with six rim fangs and slow diamond motes.',
      colors: ['#70e8ff', '#1b55c8', '#e6fbff'],
      shapes: { mote: 'diamond' },
      speed: 0.75,
      params: { notches: 6, glyphBarbs: 2, pulseRate: 1, moteRise: 0.6 },
    },
    hellRune: {
      about: 'A volatile fire trap in molten orange-red with rapid pulses, thick strokes and high-rising embers.',
      colors: ['#ff5a1f', '#8f1100', '#ffe066'],
      params: { pulseRate: 3, pulseDepth: 1.3, rimWidth: 1.5, motes: 24, moteRise: 1.7, notches: 8 },
    },
    hidden: {
      about: 'A subtle stealth snare: small, stark glyph with no notches, no pulse ripple and barely any motes.',
      params: { radius: 0.8, notches: 0, glyphBarbs: 0, glyphSize: 0.75, motes: 4, pulseRate: 0 },
      parts: { pulse: { off: true }, glow: { off: true } },
      opacity: 0.75,
      volume: 0.4,
    },
    bossSeal: {
      about: 'A massive ritual snare: wide golden-violet binding circle with bold double barbs and heavy presence.',
      colors: ['#ffbe3b', '#6d1fff', '#fff2b2'],
      params: { radius: 2.2, notches: 8, glyphBarbs: 2, glyphSize: 1.25, rimWidth: 1.4, motes: 26 },
      pitch: 0.75,
    },
    venom: {
      about: 'A toxic blight snare in acid green with three sharp fangs and bubbling low-hovering rings.',
      colors: ['#7dff38', '#226600', '#e6ff8a'],
      shapes: { mote: 'ring' },
      particleSize: 1.5,
      params: { notches: 3, glyphBarbs: 1, pulseRate: 2, moteRise: 0.55, motes: 18 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
