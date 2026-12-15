import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { curseCrown, cursePool } from '../../shapes/curse.ts';

type Params = 'glyphs' | 'wisps' | 'radius' | 'height' | 'spin' | 'coils' | 'wispWidth' | 'shudder';

// Two seconds: matches the 2 s tighten-and-shudder pulse in the brief and is an exact whole number of frames
// in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel), so the loop never stutters.
const PERIOD = 2;
// Seconds the opening takes: the crown snaps open overhead while the smoke chains coil down into the floor.
const OPEN = 0.35;
// Seconds the ending takes after stop(): glyphs crack apart and blow away as ash.
const RELEASE = 0.72;
// Crown ellipse horizontal radius inside its quad, leaving room for glyphs and soft glow.
const CROWN_R = 0.74;
const CROWN_TILT = 0.44;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Smooth 2-second pulse: 0 at both ends of the period, tightening sharply around u = 0.43. */
const tightenPulse = keys([0, 0], [0.3, 0], [0.43, 1], [0.64, 0], [1, 0]);

/** Crown size over release: holds briefly while fracture lines split the runes, then collapses solidly to 0. */
const closeCrownSize = (e: number): number => {
  if (e < 0.34) return 1 + 0.03 * ease.out(e / 0.34);
  return 1.03 * (1 - ease.in(Math.min(1, (e - 0.34) / 0.16)));
};

/** Multiplies the standing crack sentinel (0.001) up to 1.0 over the first half of the release. */
const closeCrack = (e: number): number => 1 + 999 * ease.out(Math.min(1, e / 0.45));

/** Floor stain shrinks swiftly into the ground alongside the wisps so no lone dot lingers at the end. */
const closePoolSize = (e: number): number => 1 - ease.in(Math.min(1, e / 0.28));

/** Both versions share one builder; `calm` is the reduced-motion one: crown holds still, gentle breath, no shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const k = Math.sqrt(fx.intensity);
  const glyphCount = Math.round(fx.p.glyphs);
  const wispCount = Math.round(fx.p.wisps);
  const spin = calm ? 0 : Math.round(fx.p.spin);
  const coils = fx.p.coils;
  const wispW = fx.p.wispWidth;
  const shudderCount = fx.p.shudder;
  const soot = (name: string): Role => fx.recoloured(name) ? 'secondary' : 'dark';
  const glint = (name: string): Role => fx.recoloured(name) ? 'accent' : 'dark';
  const phase = fx.rand.next();
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // Highlight for the dim tighten flash and crack edges: core when lighter than bad, else bad itself.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.bad) ? 'core' : 'bad';
  // Keep glyphs sharp and well-spaced across 3..12 runes without bloating in flat themes.
  const glyphSize = (0.18 - 0.0055 * glyphCount) * (1 + 0.12 * (chunk - 1));
  const crownQuad = R / CROWN_R;
  const poolSize = R * 0.9;
  // Direction the helical smoke chains scroll downward; matches spin sign when turning, or default +1.
  const flowTurns = calm ? 0 : spin < 0 ? -1 : 1;
  // Sharp tighten in normal mode, soft slow breath in reduced motion.
  const pulseAt = calm ? (u: number) => 0.28 * pulse(1)(u) : tightenPulse;

  const crownBase = {
    tilt: CROWN_TILT,
    glyphs: glyphCount,
    band: 0.025 * (1 + 0.2 * (chunk - 1)),
    glyphSize,
    phase,
    flat: flat ? 1 : 0,
  };

  const shrinkFast = { size: keys([0, 1], [0.28, 0]) };
  // Ribbons thin solidly to 0 width first (e <= 0.28), then cut alpha to 0 once already invisible so no zero-width
  // ribbon vertices are emitted during the rest of the release.
  const closeRibbon = { size: keys([0, 1], [0.28, 0]), alpha: (e: number) => (e < 0.3 ? 1 : 0) };

  // ---- Floor shadow stain where the dark wisps sink into the ground (drawn underneath the coils).
  fx.shape(cursePool, {
    name: 'pool', loop: false, space: 'ground', dur: OPEN,
    size: (u) => poolSize * (0.25 + 0.75 * ease.outCubic(u)),
    color: 'bad', color2: soot('pool'), color3: glint('pool'), glow: 0.1,
    p: { radius: 0.78, pulse: 0, phase, flat: flat ? 1 : 0 },
  });
  fx.shape(cursePool, {
    name: 'pool', at: OPEN, space: 'ground', size: poolSize,
    color: 'bad', color2: soot('pool'), color3: glint('pool'), glow: 0.1,
    p: { radius: 0.78, pulse: pulseAt, phase, flat: flat ? 1 : 0 },
    close: { size: closePoolSize },
  });

  // ---- Dim ominous halo behind the overhead crown on soft-light themes only.
  if (soft) {
    fx.shape(glow, {
      name: 'light', loop: false, dur: OPEN, pos: [0, H],
      size: [R * 1.25, R * 0.78], color: 'bad', color2: hot, glow: 0.6,
      alpha: ramp(0, 0.22, ease.out), p: { power: 1.9 },
    });
    fx.shape(glow, {
      name: 'light', at: OPEN, pos: [0, H],
      size: [R * 1.3, R * 0.82], color: 'bad', color2: hot, glow: 0.6,
      alpha: (u) => 0.22 + 0.26 * pulseAt(u), p: { power: 1.9 },
      close: { alpha: keys([0, 1], [0.38, 0]) },
    });
  }

  // ---- Thin dark wisps coiling down from the glyph ring around the body like chains of smoke into the floor.
  // Shifting theta by -flowTurns * TAU * u makes helical crests travel continuously downward from s = 0 (head)
  // to s = 1 (floor) and loop seamlessly every PERIOD seconds.
  const baseAngle0 = phase * TAU;

  for (let i = 0; i < wispCount; i += 1) {
    const a0 = baseAngle0 + (i / wispCount) * TAU;
    const strandPhase = i * 2.3 + phase * TAU;
    // Slight per-strand radius & undulation differences keep the wisps looking like organic smoke chains, not springs.
    const rScale = 0.84 + 0.18 * Math.sin(i * 1.9 + 0.7);
    const wispTaper = (s: number): number =>
      Math.pow(Math.sin(s * Math.PI), 0.7) * (0.76 + 0.24 * Math.sin(s * TAU * 2.5 + strandPhase));

    const wispPoint = (s: number, turnShift: number, squeeze: number): readonly [number, number] => {
      const theta = a0 + coils * TAU * s - turnShift * TAU;
      // Narrows smoothly near the feet so the smoke sinks cleanly into the floor stain.
      const envelope = 0.86 - 0.34 * s * s + 0.16 * Math.sin(s * Math.PI);
      const bodyR = R * rScale * envelope * squeeze;
      const sway = (calm ? 0.025 : 0.08) * Math.sin(s * TAU * 2 - turnShift * TAU * 2 + strandPhase);
      const x = Math.cos(theta) * (bodyR + sway);
      // Elliptical perspective makes each coil wrap visibly around the front and back of the body.
      const y = H * (1 - s) + Math.sin(theta) * bodyR * 0.2 * (1 - 0.65 * s);
      return [x, y];
    };

    // Intro: wisps curl out from the opening crown and coil down into the floor, landing on the standing phase at OPEN.
    fx.ribbon({
      name: 'wisps', loop: false, dur: OPEN,
      path: (s, u) => wispPoint(s, flowTurns * ((u - 1) * (OPEN / PERIOD)), 1),
      head: (u) => 0.18 + 0.82 * ease.outCubic(u),
      tail: 0,
      width: (u) => wispW * (0.45 + 0.55 * ease.out(u)),
      taper: wispTaper,
      color: ['bad', glint('wisps'), 'bad', soot('wisps')],
      alpha: 0.92,
      glow: 0.18,
      segments: 28,
    });

    // Standing: downward-coiling smoke chains that cinch tighter on the 2 s pulse and thin shut on stop.
    fx.ribbon({
      name: 'wisps', at: OPEN,
      path: (s, u) => wispPoint(s, flowTurns * u, 1 - 0.22 * pulseAt(u)),
      width: (u) => wispW * (0.94 + 0.2 * pulseAt(u)),
      taper: wispTaper,
      color: ['bad', glint('wisps'), 'bad', soot('wisps')],
      alpha: 0.92,
      glow: 0.18,
      segments: 28,
      close: closeRibbon,
    });
  }

  // Dark smoke puffs sinking gently along the coils so the ribbons read as living chains of smoke.
  fx.sprites({
    name: 'wisps', at: OPEN, sprite: 'puff', rate: wispCount * 2 * fx.intensity, life: [0.65, 1.0],
    from: { shape: 'box', w: R * 1.35, h: H * 0.3, at: [0, H * 0.72] },
    speed: [0.05, 0.2], gravity: 1.3, drag: 0.65,
    size: [0.065, 0.115], sizeOver: bump(0.35), alphaOver: fade(0.12, 0.3),
    spin: calm ? 0 : [-1.8, 1.8], wobble: { amp: calm ? 0.02 : 0.08, freq: 1.3 },
    color: ['bad', soot('wisps'), soot('wisps')], glow: 0.08, close: shrinkFast,
  });

  // ---- Overhead ring of turning glyphs: snaps open on start, turns slowly & tightens every 2 s, cracks on stop.
  // Intro ends at exact standing angle (offset 0) and radius (CROWN_R) for an invisible hand-off at OPEN.
  const introOffset = (u: number): number => spin * (u - 1) * (OPEN / PERIOD) - (calm ? 0 : 0.35 * (1 - u) ** 2);
  fx.shape(curseCrown, {
    name: 'glyphs', loop: false, dur: OPEN, pos: [0, H],
    size: (u) => crownQuad * (0.35 + 0.65 * ease.outBack(u)),
    color: 'bad', color2: fx.recoloured('glyphs') ? 'accent' : hot, color3: soot('glyphs'), glow: 0.5,
    p: { ...crownBase, radius: CROWN_R, turn: 0, offset: introOffset, flash: ramp(0.45, 0, ease.out), crack: 0 },
  });
  fx.shape(curseCrown, {
    name: 'glyphs', at: OPEN, pos: [0, H], size: crownQuad,
    color: 'bad', color2: fx.recoloured('glyphs') ? 'accent' : hot, color3: soot('glyphs'), glow: 0.5,
    p: {
      ...crownBase,
      radius: (u) => CROWN_R * (1 - 0.24 * pulseAt(u)),
      turn: spin,
      offset: 0,
      flash: (u) => 0.1 + 0.9 * pulseAt(u),
      crack: 0.001,
    },
    close: { size: closeCrownSize, p: { crack: closeCrack } },
  });

  // ---- Shudder of dark motes falling from the glyph ring under real gravity.
  // Steady downward trickle repeats every 1 s (exact divisor of PERIOD = 2 s) so `shudder` is visible at every moment.
  if (shudderCount > 0) {
    fx.sprites({
      name: 'shudder', at: OPEN, sprite: 'mote', rate: shudderCount * 0.5 * fx.intensity, life: [0.55, 1.0],
      from: { shape: 'box', w: R * 1.45, h: 0.18, at: [0, H - 0.05] },
      speed: [0.05, 0.2], gravity: 2.1, drag: 0.25,
      size: [0.048, 0.08], sizeOver: keys([0, 0.25], [0.15, 1], [0.75, 0.85], [1, 0.1]),
      alphaOver: fade(0.08, 0.22), wobble: { amp: calm ? 0.02 : 0.07, freq: 1.6 },
      color: ['bad', soot('shudder')], glow: 0.3, close: shrinkFast,
    });

    // Periodic 2-second shudder burst: drops sharply through the body when the glyph ring tightens.
    fx.sprites({
      name: 'shudder', at: OPEN + PERIOD * 0.41, dur: PERIOD, sprite: 'mote',
      count: shudderCount * k, emit: 0.18, life: [0.55, 0.88],
      from: { shape: 'box', w: R * 1.65, h: 0.22, at: [0, H - 0.05] },
      speed: [0.08, 0.35], gravity: 3.4, drag: 0.15,
      size: [0.052, 0.088], sizeOver: keys([0, 0.45], [0.12, 1], [0.78, 0.8], [1, 0]),
      alphaOver: fade(0.06, 0.2), wobble: { amp: calm ? 0.03 : 0.08, freq: 2.4 },
      color: ['bad', glint('shudder'), soot('shudder')], glow: 0.35, close: shrinkFast,
    });

    // Dark soot puffs shuddering down alongside the motes on each 2 s pulse.
    fx.sprites({
      name: 'shudder', at: OPEN + PERIOD * 0.42, dur: PERIOD, sprite: 'puff',
      count: Math.max(2, shudderCount * 0.35) * k, emit: 0.2, life: [0.55, 0.85],
      from: { shape: 'box', w: R * 1.45, h: 0.18, at: [0, H - 0.1] },
      speed: [0.05, 0.18], gravity: 2.2, drag: 0.4,
      size: [0.075, 0.125], sizeOver: bump(0.32), alphaOver: fade(0.1, 0.3),
      spin: calm ? 0 : [-1.8, 1.8],
      color: ['bad', soot('shudder'), soot('shudder')], glow: 0.08, close: shrinkFast,
    });
  }

  // ---- Dim ominous scene light pulsing with the 2 s tighten.
  fx.light({
    name: 'light', pos: [0, H * 0.7], color: 'bad',
    intensity: (u) => 0.45 + 0.45 * pulseAt(u),
    radius: R * 3.5 + 1,
    close: { alpha: keys([0, 1], [0.38, 0]) },
  });

  // ---- Ending on stop(): the glyphs crack apart into shards and blow away sideways as ash.
  // Every stop particle finishes by 0.58 s (< RELEASE = 0.72 s) and shrinks solidly to 0 with full alpha
  // so toon and pixel themes show no grey smears or stray blocks at the end.
  const ashShrink = keys([0, 0.9], [0.65, 0.85], [1, 0]);
  const windDir = 0.1;
  fx.sprites({
    name: 'ash', when: 'stop', at: 0.03, sprite: 'shard',
    count: Math.max(6, glyphCount * 2) * k, emit: 0.1, life: [0.24, 0.38],
    from: { shape: 'ring', r: R * 0.82, at: [0, H] },
    dir: windDir, spread: 0.5, speed: calm ? [0.55, 1.1] : [1.3, 2.45], drag: 1.5, gravity: 0.9,
    size: [0.055, 0.09], aspect: [1.3, 2.1], rot: [0, TAU], spin: calm ? 0 : [-6, 6],
    sizeOver: ashShrink, alphaOver: fade(0.04, 0),
    color: ['bad', soot('ash')], glow: 0.25,
  });
  fx.sprites({
    name: 'ash', when: 'stop', at: 0.05, sprite: 'mote',
    count: Math.max(14, glyphCount * 2.8) * k, emit: 0.14, life: [0.24, 0.4],
    from: { shape: 'box', w: R * 1.55, h: 0.34, at: [0, H] },
    dir: windDir, spread: 0.42, speed: calm ? [0.65, 1.3] : [1.5, 2.7], drag: 1.4, gravity: 0.45,
    size: [0.045, 0.075], sizeOver: ashShrink, alphaOver: fade(0.05, 0),
    wobble: { amp: calm ? 0.03 : 0.1, freq: 2.4 },
    color: ['bad', glint('ash'), soot('ash')], glow: 0.2,
  });

  // ---- Sound and camera feel.
  fx.sound('charge', { pitch: 0.65, volume: 0.65 });
  fx.sound('portal', { loop: true, pitch: 0.55, volume: 0.32 });
  fx.sound('pop', { when: 'stop', at: 0.04, pitch: 0.68, volume: 0.48 });
  fx.sound('whoosh', { when: 'stop', at: 0.08, pitch: 0.85, volume: 0.55 });
  if (!calm) {
    fx.feel({ shake: 0.06, zoom: -0.015 });
    fx.feel({ when: 'stop', shake: 0.045 });
  }
}

export default defineEffect({
  id: 'debuff.curse',
  title: 'Curse',
  category: 'debuff',
  use: 'A character is cursed or weakened: play at their feet so the turning ring of glyphs hangs over their head and dark smoke chains weigh them down until stopped.',
  find: {
    en: ['curse', 'hex', 'debuff', 'weaken', 'doom', 'jinx', 'dark mark', 'affliction', 'malediction', 'cursed'],
    zh: ['诅咒', '减益', '虚弱', '厄运', '暗印', '符文诅咒', '削弱'],
  },
  events: ['debuff.curse'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.15,
  extent: 1.9,
  center: [0, 0.85],
  // At radius 1.25 and height 2.35, the overhead crown reaches y = 3.85 (3.0 above center) and ash blows to x ~ 2.5.
  extentMax: 3.3,
  params: {
    glyphs: { default: 6, min: 3, max: 12, about: 'Number of arcane glyphs around the overhead ring; rounded to a whole number.' },
    wisps: { default: 3, min: 1, max: 6, about: 'Number of dark smoke chains coiling down from the ring into the floor; rounded to a whole number.' },
    radius: { default: 0.72, min: 0.45, max: 1.25, about: 'Radius of the overhead glyph ring and coiling chains, in units.' },
    height: { default: 1.55, min: 0.95, max: 2.35, about: 'Height of the glyph ring above the character\'s feet, in units.' },
    spin: {
      default: 1, min: -3, max: 3,
      about: 'Glyph steps the overhead ring turns by every 2 s; negative turns it the other way, 0 holds it still. Rounded to a whole number.',
    },
    coils: { default: 1.5, min: 0.5, max: 3, about: 'How many times each smoke chain wraps around the body from head to floor.' },
    wispWidth: { default: 0.13, min: 0.06, max: 0.25, about: 'Thickness of the coiling smoke chains, in units.' },
    shudder: { default: 14, min: 0, max: 36, about: 'Dark motes that shudder and fall when the glyph ring tightens every 2 s, 0 for none.' },
  },
  variants: {
    hex: {
      about: 'A venomous witch hex: sickly green glyphs turning fast with thick, tightly wound coils of smoke.',
      colors: ['#7dff3a', '#2b5e12', '#d8ff7a'],
      params: { glyphs: 8, wisps: 4, coils: 2.5, spin: 2, wispWidth: 0.17 },
    },
    doom: {
      about: 'A heavy sentence of doom: a wide, towering crown of twelve glyphs with massive chains and a dense fall of motes.',
      colors: ['#ff2a4b', '#4d0a1e', '#ff9e44'],
      params: { glyphs: 12, radius: 1.05, height: 2.0, wisps: 5, wispWidth: 0.22, shudder: 32 },
      speed: 0.75, pitch: 0.75, shake: 1.6,
    },
    mark: {
      about: 'A bare overhead curse mark: just a small, still ring of four glyphs with no chains or floor stain.',
      params: { glyphs: 4, radius: 0.55, spin: 0, shudder: 6 },
      parts: { wisps: { off: true }, pool: { off: true } },
      volume: 0.6, shake: 0,
    },
    frostbite: {
      about: 'A chill binding hex: icy blue runes spinning backwards with thin, loose frost ribbons and diamond motes.',
      colors: ['#4fd4ff', '#1b4f8c', '#d6f7ff'],
      params: { glyphs: 5, wisps: 2, coils: 1, spin: -2, wispWidth: 0.08 },
      shapes: { mote: 'diamond' },
      pitch: 1.25,
    },
    silence: {
      about: 'A binding seal of violet shackles: tight horizontal coils around the body and a narrow crown of six glyphs.',
      colors: ['#b45cff', '#3d1466', '#f0c8ff'],
      params: { glyphs: 6, radius: 0.62, height: 1.35, wisps: 4, coils: 3, wispWidth: 0.14, shudder: 10 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
