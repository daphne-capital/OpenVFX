import { clamp01, defineEffect, ease, fall, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { memoryWash } from '../../shapes/ambient-memory.ts';

type Param = 'spread' | 'slipTime' | 'hold' | 'tint' | 'lift' | 'grain' | 'vignette' | 'ragged';

/** The whole effect in seconds. A slow setting is squeezed to fit. */
const DURATION = 5;
/** Seconds before the slip starts, and how long the picture takes to come back at the end. */
const LEAD = 0.15;
const RETURN = 0.9;

/**
 * The slip: a point lifts a memory and the picture ages outward from it. Shared by the full and the reduced-motion
 * version; `calm` has no moving front, no grain and no ring: the whole screen warms and fades back.
 *
 * Colours. Unrecoloured, the tints are the warm gold role darkened to brown (the wash and the grain a mid brown, the
 * vignette a deep one) under a cream veil of `core`: an old print. Given colours of its own (the whole play, or one
 * part), each part takes a role instead and is drawn as given, undarkened: the wash `primary`, the vignette
 * `secondary`, the grain `accent`, and the veil and the ring of light at the point `core`.
 */
function slip(fx: Fx<Param>, calm: boolean): void {
  const D = DURATION;
  const { spread, slipTime, hold } = fx.p;
  const total = LEAD + slipTime + hold + RETURN;
  const f = Math.min(1, (D - 0.05) / total);
  const slipAt = LEAD * f;
  const slipEnd = (LEAD + slipTime) * f;
  const backAt = (LEAD + slipTime + hold) * f;
  const backLen = RETURN * f;
  const flat = fx.look.solid > 0;

  // The calm version is a gentle warming that comes and goes: a screen that changes there and back by more than a
  // tenth in brightness counts as a flash, so it stays under that.
  const gentle = calm ? 0.3 : 1;
  const rag = calm ? 0 : fx.p.ragged * 0.35;
  const soft = 0.12 + 0.12 * (1 - Math.min(1, fx.look.solid));
  /** The front's reach that covers the whole screen at spread 1, with its ragged edge and the widest feather. The front's place is then a share of that. */
  const whole = (1.05 + soft * 1.6) / (1 - rag);
  const reach = (u: number): number => (calm ? spread * whole : ease.inOut(clamp01((u * D - slipAt) / (slipEnd - slipAt))) * spread * whole);
  /** 1 while the print stands, down to 0 as the picture comes back. A calm one also fades in. */
  const stands = (u: number): number => {
    const t = u * D;
    const out = 1 - ease.smooth(clamp01((t - backAt) / backLen));
    return calm ? out * ease.smooth(clamp01((t - slipAt) / Math.max(0.05, slipEnd - slipAt))) : t < backAt + backLen ? out : 0;
  };

  const paint = (part: string, role: 'primary' | 'secondary' | 'accent') => (fx.recoloured(part) ? role : 'gold');
  const dim = (part: string, d: number): number => (fx.recoloured(part) ? 1 : d);
  // Unrecoloured, the gold tints are turned toward brown; a colour the game gave is drawn as given.
  const warm = (part: string): number => (fx.recoloured(part) ? 0 : 1);

  // The flat tint: the old print's brown.
  fx.post(memoryWash, {
    name: 'wash', anchored: true, color: paint('wash', 'primary'), alpha: stands,
    p: { reach, soft, rag, fill: 0.5 * gentle * fx.p.tint * Math.min(1, fx.intensity), dim: dim('wash', 0.7), warm: warm('wash') },
  });
  // Light over it: lifts the shadows and softens the highlights to cream.
  if (fx.p.lift > 0) {
    fx.post(memoryWash, {
      name: 'veil', anchored: true, color: 'core', alpha: stands,
      p: { reach: calm ? reach : (u: number) => reach(u) * 0.92, soft: soft * 1.6, rag, fill: 0.26 * gentle * fx.p.lift },
    });
  }
  // Darkened corners, as on an old photograph.
  if (fx.p.vignette > 0) {
    fx.post(memoryWash, {
      name: 'vignette', anchored: true, color: paint('vignette', 'secondary'), alpha: stands,
      p: { reach, soft, rag, fill: 0, vig: 0.7 * gentle * fx.p.vignette, dim: dim('vignette', 0.3), warm: warm('vignette') },
    });
  }
  // Film flecks, only in the part of the picture that has aged.
  if (!calm && fx.p.grain > 0) {
    fx.post(memoryWash, {
      name: 'grain', anchored: true, color: paint('grain', 'accent'), alpha: stands,
      p: { reach, soft, rag, fill: 0, grain: 0.5 * fx.p.grain, dim: dim('grain', 0.45), warm: warm('grain') },
    });
  }
  // The moment of the lift: a ring of light opens round the point and is gone before the picture has aged.
  if (!calm) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'origin', at: slipAt, dur: 0.6 * f, size: 1.5, color: 'core', color2: 'core', glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: (u) => 0.12 * fx.look.chunk * (1 - ease.in(u)) },
      });
    } else {
      fx.shape(ring, {
        name: 'origin', at: slipAt, dur: 0.7 * f, size: 1.5, color: 'core', color2: 'core', glow: 0.8, alpha: fall(0.0, ease.out),
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.14, 0.03, ease.out), bloom: 0.8 },
      });
    }
  }
  fx.sound('sweep', { at: slipAt, volume: 0.35, pitch: 0.8 });
}

export default defineEffect({
  id: 'ambient.memory',
  title: 'Fading memory',
  category: 'ambient',
  kind: 'wash',
  objects: [],
  use: 'The game drifts into a memory or the past: play it on the point that triggers it and the picture ages outward from there into a warm, faded old print, then comes back.',
  find: {
    en: ['memory', 'flashback', 'nostalgia', 'sepia', 'old photograph', 'faded', 'remembering', 'past', 'old print'],
    zh: ['回忆', '闪回', '怀旧', '褪色', '老照片', '旧时光'],
  },
  events: ['scene.change'],
  source: 'memory/sepia-slip',
  timing: 'once',
  duration: DURATION,
  extent: 4,
  params: {
    spread: { default: 1, min: 0.35, max: 1, about: 'How far the aging travels from the point, as a share of the way to the screen\'s furthest corner: 1 reaches the whole screen, 0.35 a pool round the point.' },
    slipTime: { default: 2, min: 0.8, max: 3, about: 'Seconds the picture takes to slide into the past.' },
    hold: { default: 0.8, min: 0.3, max: 1.2, about: 'Seconds the aged picture stays before it comes back.' },
    tint: { default: 1, min: 0.2, max: 1.6, about: 'How deep the brown wash is: 0.2 a faint stain, 1.6 a heavy sepia.' },
    lift: { default: 1, min: 0, max: 1.6, about: 'How much cream haze lifts the shadows and softens the highlights; 0 for none.' },
    grain: { default: 1, min: 0, max: 2, about: 'How many film flecks and specks dust the aged picture; 0 for none.' },
    vignette: { default: 1, min: 0, max: 1.5, about: 'How dark the corners of the screen go, as on an old photograph; 0 for none.' },
    ragged: { default: 0.6, min: 0, max: 1, about: 'How uneven the edge of the aging is as it travels: 0 a clean circle, 1 a slow ragged tide.' },
  },
  variants: {
    faded: {
      about: 'A pale, washed-out memory: little brown, a thick cream haze and no vignette.',
      params: { tint: 0.35, lift: 1.5, vignette: 0.2, grain: 0.4 },
    },
    cyanotype: {
      about: 'An old blueprint photograph: a deep blue wash with pale blue haze.',
      colors: ['#2b64b8', '#0b2a63', '#8fc4ff', '#e6f2ff'], params: { tint: 1.3 },
    },
    scorched: {
      about: 'A heavy, burnt memory: deep brown, dark corners, thick grain and a slow ragged edge.',
      params: { tint: 1.6, vignette: 1.5, grain: 2, ragged: 1, lift: 0.3, slipTime: 2.6 },
    },
    rose: {
      about: 'A rose-tinted memory: a soft pink glow over the picture and gentle, pale corners.',
      colors: ['#ff7fa8', '#8a2a4f', '#ffc4d8', '#fff0f5'], params: { tint: 0.7, lift: 1.4, grain: 0.3, vignette: 0.6 },
    },
    snap: {
      about: 'A sudden flashback: the picture ages across the screen almost at once and holds a moment.',
      params: { slipTime: 0.8, hold: 1.2, ragged: 0.2 }, speed: 1.2,
    },
    goldenVignette: {
      about: 'A warm golden vignette that gilds the corners of the screen and softly fades away.',
      colors: ['#f7cb52', '#f2b824', '#ffe082', '#fff5d6'],
      params: { spread: 1, slipTime: 0.8, hold: 1.2, tint: 0.2, lift: 0, grain: 0, vignette: 1.2, ragged: 0 },
      parts: { wash: { off: true }, origin: { off: true } },
    },
    developingSmear: {
      about: 'A ragged chemical smear and milky haze spreading across a grainy developing photo and fading clear.',
      colors: ['#8c7258', '#3b2e22', '#c4b49e', '#f2eadc'],
      params: { spread: 0.5, slipTime: 0.9, hold: 0.5, tint: 1.3, lift: 1.3, grain: 1.4, vignette: 0.5, ragged: 1 },
      parts: { origin: { off: true } },
    },
  },
  build(fx) {
    slip(fx, false);
  },
  // Reduced motion: the whole screen warms and fades back with no moving edge, no flecks and no ring.
  reduced(fx) {
    slip(fx, true);
  },
});
