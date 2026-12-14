import { defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { runeOrbitGlyphs, runeOrbitLinks, runeOrbitRing } from '../../shapes/rune-orbit.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'glyphs' | 'radius' | 'glyphSize' | 'spin' | 'tilt' | 'wobble' | 'linkWidth' | 'motes';

// Two seconds: exact whole frames in both toon (30 at 15 fps) and pixel (24 at 12 fps), so loops never stutter.
const PERIOD = 2;
// Seconds the opening expansion takes; the standing loop starts right where the opening finishes.
const OPEN = 0.28;
// Seconds the stop snap-in takes after stop().
const RELEASE = 0.48;
// Fraction of RELEASE where the tightening glyphs collide at the target centre.
const SNAP = 0.48;

/** Ring radius multiplier over the release (0 at stop, 1 at end): braces outward slightly, then tightens to 0 at SNAP. */
function snapRadius(e: number): number {
  if (e < 0.14) return 1 + 0.08 * ease.out(e / 0.14);
  if (e < SNAP) return 1.08 * (1 - ease.inCubic((e - 0.14) / (SNAP - 0.14)));
  return 0;
}

/** Glyph scale over the release: holds bold as glyphs race inward, surges right before impact, then snaps shut at SNAP + 0.06. */
function snapGlyph(e: number): number {
  if (e < 0.36) return 1 + 0.12 * ease.out(e / 0.36);
  if (e < SNAP + 0.06) return 1.12 * (1 - ease.in((e - 0.36) / (SNAP + 0.06 - 0.36)));
  return 0;
}

/** Shared builder for normal and reduced-motion plays; calm holds the spin, wobble and camera shake steady. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const glyphs = Math.round(fx.p.glyphs);
  const spin = calm ? 0 : Math.round(fx.p.spin);
  const tilt = fx.p.tilt;
  const wobble = calm ? 0 : fx.p.wobble;
  const phase = fx.rand.next();
  const roll = 0.17 * (phase < 0.5 ? 1 : -1);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Size the shared orbital quad from radius and glyph size so glyphs, outer ring and halos never clip the quad edges.
  const gUnit = (0.25 + 0.05 * R) * fx.p.glyphSize * (pix ? 1.14 : flat ? 1.08 : 1);
  const quad = R * 1.1 + gUnit * 1.55 + 0.24;
  const ringUv = R / quad;
  const glyphUv = gUnit / quad;
  const ringWidth = ((pix ? 0.022 : flat ? 0.019 : 0.016) * Math.min(1.3, R / 1.15 + 0.2)) / quad * 1.5;
  const linkWidth = fx.p.linkWidth > 0 ? ((pix ? 0.014 : flat ? 0.011 : 0.009) * fx.p.linkWidth) / quad * 1.5 : 0;
  const stroke = pix ? 0.185 : flat ? 0.175 : 0.128;

  const orbit = {
    ringR: ringUv, glyphs, spin, turn: 1, phase, tilt, roll, wobble, solid: flat ? 1 : 0,
  };

  // Opening curves: arrive at exact standing size, angle and phase at u = 1 (t = OPEN) with zero seam.
  const openScale = (u: number): number => 0.28 + 0.72 * ease.outBack(u);
  const openTurn = (u: number): number => spin * (u - 1) * (OPEN / PERIOD) - (calm ? 0 : 0.22 * (1 - u) ** 2);
  const openAlpha = flat ? 1 : fade(0.16, 0);

  // Closing curves over RELEASE: tighten ring, accelerate spin, flare glyphs hot, then vanish cleanly after SNAP.
  const closeSpin = (e: number): number => 1 + (calm ? 0 : (spin === 0 ? 0.35 : spin * 0.45) * ease.in(Math.min(1, e / SNAP)));
  const closeQuad = keys([0, 1], [SNAP + 0.08, 1], [SNAP + 0.14, 0]);
  const closeRingW = keys([0, 1], [0.22, 1.2], [SNAP, 0]);
  const closeFlare = keys([0, 0], [0.2, 0.25], [SNAP - 0.04, 1], [SNAP + 0.06, 0]);

  // ---- Opening (0..OPEN): the tilted rune ring, links and glyphs unfurl cleanly around the target.
  fx.shape(runeOrbitRing, {
    name: 'ring', loop: false, dur: OPEN, size: quad, color: 'secondary', color2: 'primary', color3: 'accent',
    glow: 0.55, alpha: openAlpha,
    p: { ...orbit, spin: 0, wobble: 0, turn: openTurn, ringR: (u) => ringUv * openScale(u), width: (u) => ringWidth * (0.45 + 0.55 * ease.out(u)) },
  });
  if (linkWidth > 0) {
    fx.shape(runeOrbitLinks, {
      name: 'links', loop: false, dur: OPEN, size: quad, color: 'secondary', color2: 'accent', color3: 'core',
      glow: 0.55, alpha: openAlpha,
      p: { ...orbit, spin: 0, wobble: 0, turn: openTurn, ringR: (u) => ringUv * openScale(u), width: (u) => linkWidth * (0.4 + 0.6 * ease.out(u)) },
    });
  }
  fx.shape(runeOrbitGlyphs, {
    name: 'glyphs', loop: false, dur: OPEN, size: quad, color: 'primary', color2: 'core', color3: 'accent',
    glow: 0.9, alpha: openAlpha,
    p: {
      ...orbit, spin: 0, wobble: 0, turn: openTurn, ringR: (u) => ringUv * openScale(u),
      glyphR: (u) => glyphUv * (0.32 + 0.68 * ease.outBack(u)), stroke, flare: ramp(0.6, 0, ease.out),
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'flash', loop: false, dur: 0.20, size: R * 0.78, color: 'primary', color2: 'core', glow: 1,
      alpha: ramp(0.48, 0, ease.out), p: { power: 1.8 },
    });
  }
  fx.light({ name: 'light', loop: false, dur: 0.35, color: 'primary', intensity: ramp(1.4, 0, ease.out), radius: R * 3.2 });

  // ---- Standing (at: OPEN, repeating every PERIOD): glyphs circle on the tilted wobbling ring with connecting lines.
  fx.shape(runeOrbitRing, {
    name: 'ring', at: OPEN, size: quad, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.55,
    p: { ...orbit, width: ringWidth },
    close: { size: closeQuad, p: { ringR: snapRadius, turn: closeSpin, width: closeRingW } },
  });
  if (linkWidth > 0) {
    fx.shape(runeOrbitLinks, {
      name: 'links', at: OPEN, size: quad, color: 'secondary', color2: 'accent', color3: 'core', glow: 0.55,
      p: { ...orbit, width: linkWidth },
      close: { size: closeQuad, p: { ringR: snapRadius, turn: closeSpin, width: closeRingW } },
    });
  }
  fx.shape(runeOrbitGlyphs, {
    name: 'glyphs', at: OPEN, size: quad, color: 'primary', color2: 'core', color3: 'accent', glow: 0.9,
    p: { ...orbit, glyphR: glyphUv, stroke, flare: 0 },
    close: { size: closeQuad, p: { ringR: snapRadius, turn: closeSpin, glyphR: snapGlyph, flare: closeFlare } },
  });

  // Buoyant arcane motes drifting up off the orbiting ring; real negative gravity so gravity/wind options steer them.
  const moteRate = fx.p.motes * fx.intensity;
  const moteShrink = { size: keys([0, 1], [0.30, 0]) };
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: moteRate, life: [0.55, 1],
    from: { shape: 'box', w: R * 1.9, h: R * tilt * 1.5 }, dir: Math.PI / 2, spread: 0.45,
    speed: [0.32, 0.68], gravity: -1.1, drag: 0.55,
    size: [0.05, 0.085], sizeOver: flat ? keys([0, 0.45], [0.16, 1], [0.72, 0.75], [1, 0]) : keys([0, 0.2], [0.18, 1], [1, 0.25]),
    alphaOver: flat ? undefined : fade(0.14, 0.35),
    wobble: calm ? undefined : { amp: 0.08, freq: 1.4 },
    color: ['core', 'accent', 'primary'], glow: 1, close: moteShrink,
  });

  const breathe = pulse(1);
  fx.light({
    name: 'light', color: 'primary', intensity: (u) => 0.65 + 0.2 * breathe(u), radius: R * 2.8,
    close: { alpha: keys([0, 1], [SNAP - 0.05, 1.3], [SNAP + 0.08, 0]) },
  });

  // ---- Stop (when: 'stop'): the ring tightens (via `close` above) and at SNAP the glyphs snap into the target with a flash.
  const snapAt = RELEASE * (SNAP - 0.04);
  const snapDur = RELEASE * (1 - SNAP);
  if (soft) {
    fx.shape(glow, {
      name: 'flash', when: 'stop', at: snapAt, dur: snapDur * 0.76, size: R * 0.96, color: 'accent', color2: 'core', glow: 1,
      alpha: keys([0, 0], [0.16, 1], [1, 0]), p: { power: 1.6 },
    });
    fx.shape(ring, {
      name: 'flash', when: 'stop', at: snapAt, dur: snapDur * 0.70, size: R * 0.98, color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.95], [0.22, 0.9], [1, 0]),
      p: { radius: ramp(0.12, 0.80, ease.outCubic), width: ramp(0.16, 0.04, ease.out) },
    });
  } else {
    fx.shape(burst, {
      name: 'flash', when: 'stop', at: snapAt, dur: snapDur * 0.66,
      size: (u) => R * 0.62 * keys([0, 0.28], [0.24, 1], [0.68, 0.70], [1, 0])(u),
      color: 'accent', color2: 'core', glow: 0.3,
      p: { radius: 0.86, spikes: glyphs, sharp: 1.9, inner: 0.24, jitter: 0.2 },
    });
    fx.shape(solidRing, {
      name: 'flash', when: 'stop', at: snapAt, dur: snapDur * 0.72, size: R * 0.90, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.16, 0.84, ease.outCubic), width: ramp(0.15, 0) },
    });
  }
  fx.sprites({
    name: 'sparks', when: 'stop', at: snapAt, sprite: 'spark', count: (6 + glyphs * 1.5) * k,
    life: [0.11, Math.max(0.14, snapDur * 0.56)], from: { shape: 'ring', r: Math.min(0.20, R * 0.18) },
    speed: calm ? [1.0, 1.8] : [2.0, 3.8], drag: 5.4, gravity: 2.2,
    size: [0.055, 0.09], aspect: [2.2, 3.5],
    sizeOver: flat ? keys([0, 1], [0.62, 0.78], [1, 0]) : fall(0.25),
    alphaOver: flat ? undefined : fall(0.42),
    color: ['core', 'accent', 'primary'], glow: 1,
  });
  fx.sprites({
    name: 'sparks', when: 'stop', at: snapAt + 0.01, sprite: 'shard', count: glyphs * k,
    life: [0.10, Math.max(0.13, snapDur * 0.52)], from: { shape: 'point' },
    speed: calm ? [0.7, 1.3] : [1.4, 2.6], drag: 5.0, gravity: 2.8,
    size: [0.075, 0.12], aspect: [1.1, 1.7], rot: [0, TAU], spin: calm ? 0 : [-7, 7],
    sizeOver: flat ? keys([0, 1], [0.58, 0.74], [1, 0]) : fall(0.3),
    alphaOver: flat ? undefined : fall(0.42),
    color: ['accent', 'secondary', 'primary'], glow: 0.7,
  });
  fx.light({
    name: 'light', when: 'stop', at: snapAt, dur: snapDur * 0.76, color: 'accent',
    intensity: keys([0, 0], [0.18, 2.2], [1, 0]), radius: R * 3.8,
  });

  // ---- Sound & camera feel
  fx.sound('charge', { volume: 0.55, pitch: 1.15 });
  fx.sound('portal', { loop: true, volume: 0.35, pitch: 1.25 });
  fx.sound('whoosh', { when: 'stop', volume: 0.5, pitch: 1.15 });
  fx.sound('pop', { when: 'stop', at: snapAt, volume: 0.75, pitch: 1.1 });
  if (!calm) {
    fx.feel({ zoom: 0.012 });
    fx.feel({ when: 'stop', at: snapAt, shake: 0.1, zoom: 0.025 });
  }
}

export default defineEffect({
  id: 'arcane.rune-orbit',
  title: 'Rune orbit',
  category: 'arcane',
  use: 'Glowing arcane glyphs orbit a marked or bound target at chest height; play it on the target and stop it to tighten the ring and snap the runes inward with a flash.',
  find: {
    en: ['rune orbit', 'arcane mark', 'orbiting runes', 'magic glyphs', 'binding runes', 'curse mark', 'sigil ring', 'target mark'],
    zh: ['符文环绕', '奥术印记', '符文轨道', '魔法符文', '诅咒标记', '封印环'],
  },
  events: ['debuff.curse', 'ui.target', 'debuff.silence'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.0,
  extentMax: 3.9,
  elemental: true,
  params: {
    glyphs: { default: 6, min: 4, max: 8, about: 'Number of arcane rune symbols circling the ring; rounded to a whole number.' },
    radius: { default: 1.15, min: 0.65, max: 2.2, about: 'Radius of the horizontal rune ring in units; 1.15 fits around a character at chest height.' },
    glyphSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of each floating glyph symbol, as a share of the default size.' },
    spin: {
      default: 1, min: -3, max: 3,
      about: 'Full turns the glyphs make every 2 s; negative turns the other way, 0 holds them still. Rounded to a whole number so the loop has no jump.',
    },
    tilt: { default: 0.38, min: 0.22, max: 0.65, about: 'Perspective flatness of the horizontal ring: 0.22 is nearly edge-on, 0.65 is viewed from higher above.' },
    wobble: { default: 1, min: 0, max: 2.2, about: 'How strongly the tilted ring rocks and wobbles as it turns; 0 holds the orbital plane steady.' },
    linkWidth: { default: 1, min: 0, max: 2.4, about: 'Thickness of the arcane lines connecting the glyphs around the ring; 0 for none.' },
    motes: { default: 10, min: 0, max: 32, about: 'Glowing arcane motes drifting upward from the ring per second; 0 for none.' },
  },
  variants: {
    seal: {
      about: 'A heavy crimson binding seal: eight oversized runes linked by bold chains around a wider ring.',
      colors: ['#ff3b6b', '#7b1fa2', '#ffd166'],
      params: { glyphs: 8, radius: 1.45, glyphSize: 1.35, linkWidth: 2.1, wobble: 0.4 },
    },
    hex: {
      about: 'A frantic acid-green hex: five fast reverse-orbiting glyphs wobbling steeply with dense rising motes.',
      colors: ['#7dff47', '#1f7a3e', '#d9ff3b'],
      params: { glyphs: 5, spin: -2, tilt: 0.5, wobble: 2.0, motes: 28 },
    },
    ward: {
      about: 'A calm golden blessing orbit: six high-angle runes turning slowly with soft motes and no connecting lines.',
      colors: ['#ffd84a', '#d98a16', '#fff2b2'],
      speed: 0.65,
      params: { glyphs: 6, tilt: 0.58, wobble: 0.2, linkWidth: 0, motes: 18 },
    },
    mini: {
      about: 'A tight target mark: four compact runes hugging a small target with no drifting motes.',
      params: { glyphs: 4, radius: 0.72, glyphSize: 0.85, motes: 0 },
      parts: { motes: { off: true } },
      volume: 0.7,
      shake: 0.5,
    },
    void: {
      about: 'A wide astral bind: seven oversized violet-and-cyan runes orbiting in reverse with broad connecting threads.',
      colors: ['#a855f7', '#2e1065', '#38bdf8'],
      params: { glyphs: 7, radius: 1.65, glyphSize: 1.4, spin: -2, linkWidth: 1.6, motes: 20 },
      pitch: 0.82,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
