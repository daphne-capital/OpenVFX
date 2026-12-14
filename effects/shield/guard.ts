import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { guardShield } from '../../shapes/shield-guard.ts';

type Params = 'size' | 'curvature' | 'thickness' | 'rim' | 'offset' | 'sheen' | 'stress' | 'motes';

// Two seconds per slow drifting inner sheen: whole number of frames in toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
// Brief raise when the character puts their guard up.
const OPEN = 0.18;
// Seconds for the half-shield to fold back toward the character and fade on stop().
const RELEASE = 0.38;

/** Shared builder for normal and reduced-motion (`calm`) modes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const curve = fx.p.curvature;
  const offX = fx.p.offset * (0.55 + 0.45 * S);

  // Live reactive stress 0..1: games call handle.set('stress', n) as hits weaken the guard.
  const stressNow = (): number => clamp01(fx.input('stress', fx.p.stress));

  // Shield world-space dimensions inside a generously margined square quad so halos never clip.
  const heightW = 1.04 * S * k;
  const thickW = 0.29 * S * k * fx.p.thickness;
  const rimW = 0.048 * S * k * fx.p.rim * (flat ? Math.sqrt(chunk) * 1.4 : 1);
  const theta = 0.18 + (1.24 - 0.18) * curve;
  const bowW = heightW * Math.tan(theta * 0.5);
  // Extra room for the inward fold shift (0.38 of quad) and outer rim halo.
  const quad = Math.max(heightW * 1.22, (bowW * 0.78 + thickW) * 1.42) + 0.18 * S;
  const pos: readonly [number, number] = [offX, 0];

  const baseP = {
    height: heightW / quad,
    curve,
    thick: thickW / quad,
    rim: rimW / quad,
    sheen: calm ? -fx.p.sheen : fx.p.sheen,
    stress: stressNow,
    solid: flat ? 1 : 0,
  };

  // Close curve: folds back in toward the character (-x), then collapses quad size to 0 well before RELEASE ends
  // so neither flat nor soft themes leave a ghost or a pop on the last frame.
  const foldOut = flat ? keys([0, 1], [0.68, 0], [1, 0]) : keys([0, 1], [0.82, 0], [1, 0]);
  const sizeOut = flat ? keys([0, 1], [0.7, 1], [0.8, 0], [1, 0]) : keys([0, 1], [0.8, 1], [0.9, 0], [1, 0]);
  const fadeOut = flat ? 1 : keys([0, 1], [0.82, 0], [1, 0]);
  const closeFold = { size: sizeOut, alpha: fadeOut, p: { fold: foldOut } };

  // ---- Opening (0..0.18 s): the half-shield unfolds quickly out in front of the character.
  const unfold = (u: number): number => 0.15 + 0.85 * ease.outBack(u);
  fx.shape(guardShield, {
    name: 'shield', loop: false, dur: OPEN, pos, size: quad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: flat ? 0.15 : 0.55,
    p: { ...baseP, fold: unfold, pass: 0 },
    close: closeFold,
  });
  fx.shape(guardShield, {
    name: 'rim', loop: false, dur: OPEN, pos, size: quad,
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0.25 : 0.95,
    p: { ...baseP, fold: unfold, pass: 1 },
    close: closeFold,
  });

  // ---- Standing (0.18 s onward, 2 s seamless cycle): quiet translucent curved barrier with bright leading rim,
  // slow drifting inner sheen, and reactive stress cracks. On stop, folds back toward the character.
  fx.shape(guardShield, {
    name: 'shield', at: OPEN, dur: PERIOD, pos, size: quad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: flat ? 0.15 : 0.55,
    p: { ...baseP, fold: 1, pass: 0 },
    close: closeFold,
  });
  fx.shape(guardShield, {
    name: 'rim', at: OPEN, dur: PERIOD, pos, size: quad,
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0.25 : 0.95,
    p: { ...baseP, fold: 1, pass: 1 },
    close: closeFold,
  });
  fx.shape(guardShield, {
    name: 'sheen', at: OPEN, dur: PERIOD, pos, size: quad,
    color: 'accent', color2: 'core', color3: 'primary', glow: flat ? 0.35 : 0.9,
    p: { ...baseP, fold: 1, pass: 2 },
    close: closeFold,
  });

  // Quiet shimmer motes drifting gently up along the curved front rim (longest life 1 s divides 2 s period).
  // Real negative buoyancy (`gravity: -0.75`) so Styling.gravity and Styling.wind act naturally on them.
  const arcSpan = theta * 0.9;
  const arcR = heightW / Math.max(Math.sin(theta), 0.1);
  const arcCenterX = offX - bowW * 0.42 - arcR * Math.cos(theta);
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.55, 1],
      from: { shape: 'arc', r: arcR + thickW * 0.6, a0: -arcSpan, a1: arcSpan, at: [arcCenterX, 0] },
      dir: Math.PI / 2, spread: 0.4, speed: [0.15, 0.45], drag: 1.8, gravity: -0.75,
      size: [0.045, 0.08], sizeOver: bump(0.35), alphaOver: fade(0.15, 0.35),
      color: ['accent', 'core', 'primary'], glow: 1,
      close: { size: keys([0, 1], [0.22, 0]) },
    });
  }

  // Opening lock-in rim sparks (crisp, staggered along +x as the shield unfolds).
  fx.sprites({
    name: 'motes', loop: false, at: 0.08, emit: 0.05, sprite: 'spark', count: Math.round(7 * k), life: [0.14, 0.24],
    from: { shape: 'arc', r: arcR + thickW * 0.5, a0: -arcSpan * 0.85, a1: arcSpan * 0.85, at: [arcCenterX, 0] },
    speed: calm ? [0.6, 1.3] : [1.3, 2.6], drag: 5, gravity: 2.2,
    size: [0.05, 0.062], aspect: [2, 3], sizeOver: fall(0.3), alphaOver: fade(0.1, 0.45),
    color: ['core', 'primary'], glow: 1,
  });

  // Dynamic guard light: opens smoothly with the shield, breathes gently in sync with the 2 s sheen, and
  // brightens noticeably as reactive stress approaches 1.
  fx.light({
    name: 'light', loop: false, dur: OPEN, pos: [offX + bowW * 0.25, 0], color: 'primary',
    intensity: (u) => (0.1 + 0.32 * ease.outCubic(u)) + 0.95 * stressNow() * ease.outCubic(u),
    radius: 2.6 * S * k,
    close: { alpha: ramp(1, 0, ease.out) },
  });
  fx.light({
    name: 'light', at: OPEN, dur: PERIOD, pos: [offX + bowW * 0.25, 0], color: 'primary',
    intensity: (u) => 0.42 + (calm ? 0.14 * (0.5 - 0.5 * Math.cos(u * TAU)) : 0.18 * Math.sin(u * Math.PI)) + 0.95 * stressNow(),
    radius: 2.6 * S * k,
    close: { alpha: ramp(1, 0, ease.out) },
  });

  fx.sound('shield', { volume: 0.65, pitch: 1.08 });
  fx.sound('whoosh', { when: 'stop', volume: 0.42, pitch: 0.92 });
  if (!calm) {
    fx.feel({ shake: 0.04, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'shield.guard',
  title: 'Guard stance',
  category: 'shield',
  use: 'A character holds up a directional guard facing +x: a curved translucent half-shield with a bright rim and drifting sheen hangs in front, brightens with fracture cracks under live "stress" input (0..1), and folds back on stop.',
  find: {
    en: ['guard', 'guard stance', 'block stance', 'directional shield', 'energy buckler', 'front shield', 'defend', 'half shield'],
    zh: ['格挡姿态', '防御盾', '举盾', '单向护盾', '半弧护盾', '防反架势'],
  },
  events: ['shield.on'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.16,
  extent: 2,
  center: [0.45, 0],
  // At size 2, curvature 1, thickness 1.8, offset 1.1 the quad reaches ~4.65 units from center [0.45, 0].
  extentMax: 4.8,
  elemental: true,
  params: {
    size: { default: 1, min: 0.55, max: 2, about: 'Height and scale of the curved half-shield in units; 1 is about as tall as a character.' },
    curvature: { default: 0.55, min: 0.05, max: 1, about: 'How deeply the shield bows forward along +x: 0.05 is a nearly flat wall, 1 is a deep half-dome.' },
    thickness: { default: 1, min: 0.45, max: 1.8, about: 'Breadth of the translucent barrier face behind the leading rim.' },
    rim: { default: 1, min: 0.45, max: 2.2, about: 'Thickness and prominence of the bright leading rim.' },
    offset: { default: 0.55, min: 0.25, max: 1.1, about: 'How far in front of the character (+x) the guard hangs, in units.' },
    sheen: { default: 1, min: 0.2, max: 2.2, about: 'Strength of the faint inner sheen drifting slowly across the shield every 2 s.' },
    stress: { default: 0, min: 0, max: 1, about: 'Guard strain 0..1: brightens the shield and adds glowing cracks of light; drive live via handle.set("stress", n).' },
    motes: { default: 4, min: 0, max: 16, about: 'Quiet shimmer motes drifting up along the guard rim per second.' },
  },
  variants: {
    strained: {
      about: 'A guard near breaking: a brightened amber barrier laced with glowing stress cracks and lively rim motes.',
      colors: ['#ffb84d', '#ff5938', '#fff4d1'],
      params: { stress: 0.85, rim: 1.5, motes: 12 },
      pitch: 1.15,
    },
    tower: {
      about: 'A tall, nearly flat bastion wall held well forward with a thick body and bold rim, for a heavy tank stance.',
      colors: ['#6bb8ff', '#2759a8', '#e6f4ff'],
      params: { size: 1.55, curvature: 0.15, thickness: 1.45, rim: 1.5, offset: 0.75 },
      pitch: 0.8,
    },
    buckler: {
      about: 'A compact, deeply curved parrying ward tucked close to the body with a crisp rim.',
      colors: ['#5cf0c8', '#157a73', '#e0fff6'],
      params: { size: 0.65, curvature: 0.9, rim: 1.35, offset: 0.38, motes: 2 },
      pitch: 1.25,
    },
    aegis: {
      about: 'A radiant golden sanctuary guard with a strong drifting sheen and star-shaped rim motes.',
      colors: ['#ffd94a', '#b86c14', '#fff8d6'],
      shapes: { mote: 'star' },
      params: { size: 1.25, curvature: 0.65, sheen: 2, motes: 10 },
      pitch: 1.1,
    },
    stealth: {
      about: 'A quiet, low-profile ward: thin rim, muted sheen and no drifting motes for an unobtrusive block.',
      colors: ['#7c96b8', '#2c3d59', '#d6e6ff'],
      opacity: 0.78,
      params: { rim: 0.6, thickness: 0.65, sheen: 0.4, motes: 0 },
      parts: { motes: { off: true } },
      volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
