import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { lensHaze, nervousEyes, viewfinder } from '../../shapes/liquid-lens.ts';

const TOTAL = 1.8;
// The moment the lens lurches in, and how long the one jerky step takes.
const LURCH = 0.38;
const STEP = 0.07;
// Half-size of the viewfinder's square quad, and of the eyes' quad, in units.
const SQ = 2.2;
const SE = 1.5;

type Param = 'zoomStep' | 'blur' | 'shake' | 'glance' | 'sweat' | 'lines' | 'brow' | 'frame';

export default defineEffect({
  id: 'liquid.mockumentary',
  title: 'Mockumentary and Documentary Style',
  category: 'liquid',
  use: 'An awkward moment seen through a handheld camera: the lens lurches in on someone who flinches, the edges soften into haze and their eyes slide sideways. Play it on the character who cringes.',
  find: {
    en: ['mockumentary', 'documentary', 'awkward', 'cringe', 'zoom in', 'handheld camera', 'camera zoom', 'flinch', 'viewfinder', 'side eye'],
    zh: ['伪纪录片', '纪录片', '尴尬', '推镜头', '手持摄影', '斜眼', '取景框'],
  },
  events: ['hit.blocked', 'ui.error', 'enemy.alert'],
  timing: 'once',
  duration: TOTAL,
  extent: 2.3,
  extentMax: 2.3,
  source: 'mockumentary/lean-in-on-the-flinch',
  params: {
    zoomStep: { default: 0.6, min: 0.2, max: 1, about: 'How far the lens lurches in, in the one jerky step: low is a nudge, high fills the frame with the face.' },
    blur: { default: 1, min: 0.3, max: 1.8, about: 'How wide the soft haze round the face is: low is a crisp edge close in, high a long gentle falloff.' },
    shake: { default: 0.5, min: 0, max: 1, about: 'How hard the handheld shake is, in the viewfinder and in the camera; 0 holds it steady.' },
    glance: { default: 1, min: 0.2, max: 1, about: 'How far the eyes slide sideways, as a share of the way to the corner.' },
    sweat: { default: 3, min: 0, max: 8, about: 'Beads of nervous sweat on the brow; 0 for none.' },
    lines: { default: 10, min: 0, max: 24, about: 'Speed lines that rush in at the lurch; 0 for none.' },
    brow: { default: 0.6, min: 0, max: 1.5, about: 'How worried the brows are: how steeply their inner ends rise.' },
    frame: { default: 1, min: 0.7, max: 1.1, about: 'How wide the viewfinder\'s corners stand before the lurch, as a share of the usual width.' },
  },
  variants: {
    flinch: {
      about: 'A violent flinch: a big lurch, a hard shake, a quick glance and heavy sweat.',
      params: { zoomStep: 1, shake: 1, lines: 20, sweat: 7 }, shake: 1.6, speed: 1.3,
    },
    slow: {
      about: 'A slow, excruciating lean-in: a small step, long haze, a gentle shake and the eyes sliding at their own pace.',
      speed: 0.7, params: { zoomStep: 0.35, blur: 1.6, shake: 0.15, lines: 3, glance: 0.6 },
    },
    nightVision: {
      about: 'Night-vision green: a tight green frame, thick haze and no sweat or speed lines.',
      colors: ['#7dff7a', '#1b5e20', '#d9ffd0', '#eaffe6'], params: { blur: 1.4, sweat: 0, lines: 0 },
    },
    mini: {
      about: 'A small glance at the corner of the screen: a little frame with fewer lines and a single bead.',
      scale: 0.6, params: { lines: 4, sweat: 1, shake: 0.3 },
    },
    tape: {
      about: 'Worn tape: a loose, wide frame that shakes badly under a brown haze, with eyes that barely move.',
      colors: ['#d9b88a', '#6b4a2e', '#f6e7c8', '#fff6e0'], params: { frame: 1.1, shake: 1, glance: 0.3, brow: 1.2 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const dir = fx.rand.sign();
    const pix = fx.look.theme.pixel > 0;
    const zoom = fx.p.zoomStep;
    const wide = 0.9 * fx.p.frame;
    const tight = wide * (1 - 0.5 * zoom);
    const s = (u: number): number => u * TOTAL;

    // The lens: loose and drifting before the lurch, one jerky step in with a small overshoot, then creeping on.
    const half = (u: number): number => {
      const t = s(u);
      if (t < LURCH) return wide * (1 - 0.03 * (t / LURCH));
      const k = clamp01((t - LURCH) / STEP);
      const settle = clamp01((t - LURCH - STEP) / 0.25);
      const overshoot = 0.07 * Math.sin(settle * Math.PI) * (1 - settle);
      const at = wide * 0.97 + (tight - wide * 0.97) * ease.outCubic(k);
      return (at - overshoot * tight) * (1 - 0.06 * clamp01((t - LURCH) / 1.2));
    };
    // Handheld shake: deterministic wobble that dies away after the lurch, with the lurch itself a hard kick.
    const wob = (t: number, f: number, ph: number): number => Math.sin(t * f + ph) + 0.5 * Math.sin(t * f * 2.3 + ph * 1.7);
    const shakeAt = (u: number): readonly [number, number] => {
      const t = s(u);
      const amp = 0.05 * fx.p.shake * (0.35 + 1.6 * Math.exp(-Math.max(0, t - LURCH) * 4) * (t >= LURCH ? 1 : 0));
      return [amp * wob(t, 38, 0.3), amp * 0.8 * wob(t, 31, 1.9)];
    };

    fx.shape(viewfinder, {
      name: 'frame', dur: TOTAL, pos: shakeAt, size: SQ, color: 'primary', color2: 'core', glow: 0.5,
      alpha: keys([0, 0], [0.05, 1], [0.88, 1], [1, 0]),
      p: { half, arm: 0.26 * 1.0, thick: Math.max(0.05, 0.05 * fx.look.chunk ** 0.5), plus: (u) => (s(u) > LURCH + STEP ? 1 : 0) },
    });

    // The haze that softens everything but the face: it closes in as the lens does.
    fx.post(lensHaze, {
      name: 'haze', anchored: true, at: LURCH - 0.05, dur: TOTAL - LURCH + 0.05, color: 'accent', color2: 'secondary',
      alpha: keys([0, 0], [0.4, 1], [0.8, 1], [1, 0]),
      p: {
        inner: (u) => 3.4 - (3.4 - (1.5 - 0.5 * zoom)) * ease.outCubic(clamp01(u / 0.3)),
        soft: 1.2 * fx.p.blur, strength: 0.42,
      },
    });

    // The eyes: they appear with the lurch, then slide sideways, away from the lens.
    const eyeT = (u: number): number => s(u) - LURCH;
    fx.shape(nervousEyes, {
      name: 'eyes', at: LURCH + 0.02, dur: TOTAL - LURCH - 0.02, pos: (u) => {
        const j = shakeAt(u);
        return [j[0] * 0.5, 0.15 + j[1] * 0.5];
      }, size: SE, color: 'core', color2: 'secondary', color3: 'accent', glow: 0.3,
      alpha: keys([0, 0], [0.06, 1], [0.86, 1], [1, 0]),
      p: {
        look: (u) => dir * fx.p.glance * ease.inOut(clamp01((eyeT(u) - 0.35) / 0.45)),
        lid: (u) => 0.04 + 0.16 * ease.smooth(clamp01((eyeT(u) - 0.1) / 0.4)),
        brow: fx.p.brow, gap: 0.42, rx: 0.3, ry: 0.22, pupil: 0.11, thick: 0.05 * Math.sqrt(fx.look.chunk),
      },
    });

    // A recording light in the corner of the frame, blinking.
    fx.shape(disc, {
      name: 'rec', dur: TOTAL, pos: (u) => {
        const j = shakeAt(u);
        return [-0.78 * SQ * half(u) / 0.9 + j[0], 0.78 * SQ * half(u) / 0.9 + j[1]];
      }, size: 0.16, color: 'bad', color2: 'core', glow: 0.8,
      alpha: (u) => (s(u) < 0.05 || s(u) > TOTAL - 0.25 ? 0 : Math.floor(s(u) * 1.5) % 2 === 0 ? 1 : 0), p: { radius: 0.8, hole: -1, bloom: 0.6 },
    });

    // Speed lines rushing in at the lurch.
    if (fx.p.lines >= 1) {
      fx.sprites({
        name: 'lines', sprite: 'spark', at: LURCH - 0.03, count: fx.p.lines * n, emit: 0.05, life: [0.16, 0.28],
        from: { shape: 'ring', r: 1.9 }, speed: 0, pull: { to: [0, 0], over: keys([0, 0], [1, 0.7]) }, rot: 'radial',
        size: [0.05, 0.08], aspect: [4, 7], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 0.8,
      });
    }
    // Beads of sweat on the brow, running down.
    if (fx.p.sweat >= 1) {
      fx.sprites({
        name: 'sweat', sprite: 'drop', at: LURCH + 0.35, count: fx.p.sweat * n, emit: 0.4, life: [0.5, 0.8],
        from: { shape: 'box', w: 1.5, h: 0.2, at: [0, 0.75] }, dir: Math.PI / 2, spread: 1.2, speed: [0.5, 1.1], gravity: 4, drag: 0.6,
        size: [0.06, 0.1], sizeOver: fall(0.4), alphaOver: pix ? undefined : fall(0.5), color: ['accent', 'core'], glow: 0.4,
      });
    }

    fx.feel({ at: LURCH, shake: 0.35 * fx.p.shake, zoom: 0.04 + 0.1 * zoom });
    fx.sound('whoosh', { at: LURCH - 0.04, volume: 0.5 });
    fx.sound('pop', { at: LURCH + 0.05, volume: 0.3 });
  },
});
