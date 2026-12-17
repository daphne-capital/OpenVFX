import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { cardboardFlap, tissueBox, tissueSheet } from '../../shapes/ambient-tissue-box-flutter.ts';

type Param =
  | 'flapAngle'
  | 'hingeSoftness'
  | 'shadowDepth'
  | 'boxWidth'
  | 'sheetHeight'
  | 'sheetFlutter'
  | 'whisperReach'
  | 'lintCount';

/**
 * The cardboard flap of a pastel tissue box lifts slowly on its left hinge, casting a soft
 * shadow across the top sheet before easing back down with a small paper whisper.
 * `calm` is the reduced-motion version.
 */
function tissueBoxFlutter(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const maxAngle = fx.p.flapAngle;
  const soft = fx.p.hingeSoftness;
  const shDepth = fx.p.shadowDepth;
  const bw = fx.p.boxWidth * k;
  const sh = fx.p.sheetHeight * k;
  const flutter = fx.p.sheetFlutter;
  const whisper = fx.p.whisperReach;
  const dur = fx.duration;

  // Box geometry anchors: sturdy box rests cleanly in lower half; left hinge sits at left rim of oval slot.
  const boxH = 0.74 * k;
  const boxY = -0.36 * k;
  const slotY = boxY + boxH * 0.31;
  const hingeX = -bw * 0.44;
  const hingeY = slotY + 0.04 * k;
  // End cleanly by 1.47 s (89% of 1.65 s) so even 12 fps pixel art has spotless trailing frames.
  const activeDur = dur * 0.89;

  // Physically motivated hinge curve: lifts smoothly from flat (0) to upright (1), pauses upright,
  // then eases softly back down to flat (0) with an optional gentle paper settle tap.
  const hingeCurve = (u: number): number => {
    const upEnd = clamp01(0.32 + 0.12 * ((soft - 0.35) / 1.40));
    const holdEnd = clamp01(upEnd + 0.12 + 0.10 * ((soft - 0.35) / 1.40));
    const downEnd = clamp01(holdEnd + 0.24 + 0.08 * ((soft - 0.35) / 1.40));
    if (u <= 0.05) return 0;
    if (u < upEnd) {
      const t = (u - 0.05) / Math.max(upEnd - 0.05, 0.05);
      return calm ? ease.smooth(t) : (soft < 0.8 ? ease.outCubic(t) : ease.inOut(t));
    }
    if (u < holdEnd) {
      const t = (u - upEnd) / Math.max(holdEnd - upEnd, 0.04);
      const breath = calm ? 0 : Math.sin(t * Math.PI) * 0.04 * (1.2 - 0.35 * soft);
      return 1 + breath;
    }
    if (u < downEnd) {
      const t = (u - holdEnd) / Math.max(downEnd - holdEnd, 0.06);
      return Math.max(0, 1 - (calm ? ease.smooth(t) : ease.inOut(t)));
    }
    if (!calm && soft < 1.15 && u < Math.min(0.92, downEnd + 0.08)) {
      const t = (u - downEnd) / 0.08;
      return Math.sin(t * Math.PI) * 0.07 * (1.15 - soft);
    }
    return 0;
  };

  const flapAngleAt = (u: number): number => Math.min(1.68, maxAngle * hingeCurve(u));
  const flapLift = (u: number): number => Math.sin(Math.min(1.57, flapAngleAt(u)));
  const entryScale = (u: number): number => (u < 0.07 ? 0.86 + 0.14 * ease.outCubic(u / 0.07) : 1);
  const bodyAlpha = keys([0, 0], [0.06, 1], [0.84, 1], [0.95, 0], [1, 0]);

  // 1. Pastel cardboard tissue box with oval top dispenser slot and dynamic lid shadow.
  fx.shape(tissueBox, {
    name: 'boxBody',
    at: 0,
    dur: activeDur,
    pos: [0, boxY],
    size: [(u) => bw * 1.26 * entryScale(u), (u) => boxH * 1.26 * entryScale(u)],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: bodyAlpha,
    glow: 0.35,
    p: {
      shadow: (u) => shDepth * (0.14 + 0.86 * flapLift(u)),
      shadowReach: (u) => flapLift(u),
      bloom: 0.45,
    },
  });

  // 2. Soft folded top tissue sheet peeking cleanly from the dispenser slot, rippling gently
  // and receiving the soft moving shadow cast rightward by the upright flap.
  const sheetW = bw * 0.56;
  fx.shape(tissueSheet, {
    name: 'topSheet',
    at: 0,
    dur: activeDur,
    pos: (u) => [bw * 0.06, slotY + sh * 0.42 + flapLift(u) * 0.06 * k],
    size: [(u) => sheetW * 1.26 * entryScale(u), (u) => sh * 0.64 * 1.26 * entryScale(u)],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    alpha: bodyAlpha,
    glow: 0.52,
    p: {
      sway: (u) => {
        const env = bump(0.46)(u);
        return (calm ? 0.35 : 1.0) * Math.sin(u * (calm ? 4.2 : 9.4)) * env * (0.45 + 0.55 * flutter);
      },
      flutter: (u) => flutter * (0.35 + 0.65 * flapLift(u)),
      shadow: (u) => shDepth * (0.14 + 0.86 * flapLift(u)),
      shadowReach: (u) => flapLift(u),
      bloom: 0.52,
    },
  });

  // 3. Hinged perforated cardboard lid flap pivoting cleanly around its left hinge from flat
  // across the top slot up to standing upright, then easing back down flat.
  // In cardboardFlap GLSL, pivot sits at q = (-0.34, -0.44) inside q = uv * 1.28 -> uv = (-0.2656, -0.3438).
  const flapQuad = bw * 0.88;
  const flapCenterX = hingeX + flapQuad * 0.2656;
  const flapCenterY = hingeY + flapQuad * 0.3438;
  fx.shape(cardboardFlap, {
    name: 'lidFlap',
    at: 0,
    dur: activeDur,
    pos: [flapCenterX, flapCenterY],
    size: (u) => flapQuad * entryScale(u),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: bodyAlpha,
    glow: 0.48,
    p: {
      angle: (u) => flapAngleAt(u),
      curl: (u) => (calm ? 0.08 : 0.26) * Math.sin(u * Math.PI * 2.0) * flapLift(u),
      bloom: 0.52,
    },
  });

  // 4. Scored cardboard hinge fold sheen ribbon catching soft light right along the left hinge crease.
  fx.ribbon({
    name: 'hingeCrease',
    at: 0.05,
    dur: activeDur * 0.84,
    path: (s, u) => {
      const a = flapAngleAt(u);
      const x = hingeX + (s - 0.5) * 0.20 * k * Math.cos(a * 0.4);
      const y = hingeY - 0.06 * k + s * 0.26 * k;
      return [x, y];
    },
    head: ramp(0.55, 1, ease.outCubic),
    tail: ramp(0.45, 0, ease.outCubic),
    width: (u) => 0.095 * k * (0.40 + 0.60 * flapLift(u)) * fade(0.14, 0.24)(u),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['primary', 'core', 'accent'],
    alpha: fade(0.14, 0.24),
    glow: 0.84,
    segments: 12,
  });

  // 5. Two delicate curved paper-whisper air ribbons: one lifting arc tracing the swinging flap tip,
  // and a quiet settling paper-whisper sigh curling rightward as the flap eases back down.
  const reach = whisper * k;
  const flapLenWorld = flapQuad * (0.94 / 1.28);
  fx.ribbon({
    name: 'paperWhisper',
    at: 0.14,
    dur: 0.64,
    path: (s, u) => {
      const a = 0.10 + s * Math.min(1.55, maxAngle * 0.96);
      const r = flapLenWorld * (1.08 + 0.20 * ease.outCubic(u)) * (0.74 + 0.26 * whisper);
      const x = hingeX + Math.cos(a) * r;
      const y = hingeY + Math.sin(a) * r;
      return [x, y];
    },
    head: ramp(0.08, 1, calm ? ease.smooth : ease.outCubic),
    tail: ramp(0, 0.76, ease.inOut),
    width: (u) => (0.076 + 0.048 * whisper) * k * bump(0.36)(u),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['accent', 'core', 'primary'],
    alpha: keys([0, 0], [0.20, 0.94], [0.70, 0.70], [1, 0]),
    glow: 0.84,
    segments: 18,
  });

  fx.ribbon({
    name: 'paperWhisper',
    at: 0.72,
    dur: 0.64,
    path: (s, u) => {
      const drift = ease.outCubic(u) * 0.55 * reach;
      const x = hingeX + flapLenWorld * 0.45 + s * 0.92 * reach + drift * 0.45;
      const y = hingeY + (0.48 - 0.34 * ease.smooth(u)) * k + Math.sin(s * Math.PI * 1.4) * 0.16 * reach;
      return [x, y];
    },
    head: ramp(0.08, 1, calm ? ease.smooth : ease.outCubic),
    tail: ramp(0, 0.76, ease.inOut),
    width: (u) => (0.068 + 0.044 * whisper) * k * bump(0.38)(u),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['primary', 'core', 'accent'],
    alpha: keys([0, 0], [0.22, 0.90], [0.72, 0.64], [1, 0]),
    glow: 0.80,
    segments: 18,
  });

  fx.light({
    name: 'paperWhisper',
    at: 0.10,
    dur: activeDur * 0.84,
    pos: [0, hingeY + 0.35 * k],
    color: 'accent',
    intensity: keys([0, 0], [0.35, calm ? 0.65 : 1.1], [1, 0]),
    radius: 3.2 * k,
  });

  // 6. Fine paper-lint specks lifted gently by the swinging cardboard flap and settling softly back
  // onto the box under real gravity (so Styling.gravity, wind and floor reach them naturally).
  if (fx.p.lintCount >= 1) {
    fx.sprites({
      name: 'lintMotes',
      sprite: 'mote',
      at: 0.18,
      emit: 0.40,
      count: fx.p.lintCount * 0.65 * n,
      life: [0.54, 0.84],
      from: { shape: 'line', from: [-bw * 0.46, hingeY + 0.14 * k], to: [bw * 0.46, hingeY + 0.14 * k] },
      dir: Math.PI / 2,
      spread: calm ? 0.85 : 1.45,
      speed: calm ? [0.45 * k, 1.05 * k] : [0.75 * k, 1.75 * k],
      drag: 1.9,
      gravity: (calm ? 1.45 : 2.35) * k,
      size: [0.058 * k, 0.098 * k],
      sizeOver: keys([0, 0.45], [0.25, 1], [0.78, 0.82], [1, 0]),
      wobble: { amp: calm ? 0.03 : 0.07, freq: 1.6 },
      color: ['core', 'accent', 'primary'],
      alphaOver: fall(0.54, ease.out),
      glow: 0.78,
    });

    fx.sprites({
      name: 'lintMotes',
      sprite: 'petal',
      at: 0.22,
      emit: 0.38,
      count: fx.p.lintCount * 0.35 * n,
      life: [0.48, 0.78],
      from: { shape: 'line', from: [-bw * 0.40, hingeY + 0.24 * k], to: [bw * 0.40, hingeY + 0.24 * k] },
      dir: Math.PI / 2,
      spread: calm ? 0.9 : 1.55,
      speed: calm ? [0.40 * k, 0.95 * k] : [0.70 * k, 1.55 * k],
      drag: 2.1,
      gravity: (calm ? 1.35 : 2.15) * k,
      size: [0.062 * k, 0.102 * k],
      rot: [0, 6.28],
      spin: calm ? [-0.5, 0.5] : [-1.8, 1.8],
      sizeOver: bump(0.32),
      wobble: { amp: calm ? 0.04 : 0.09, freq: 1.8 },
      color: ['accent', 'core', 'secondary'],
      alphaOver: fall(0.52),
      glow: 0.58,
    });
  }

  // Quiet paper hinge and whisper audio cues.
  if (!calm) {
    fx.feel({ at: 0.14, shake: 0.03 });
  }
  fx.sound('whoosh', { at: 0.12, pitch: 1.35, volume: 0.36 });
  fx.sound('sweep', { at: 0.74, pitch: 1.18, volume: 0.32 });
  fx.sound('pop', { at: 1.18, pitch: 0.92, volume: 0.26 });
}

export default defineEffect({
  id: 'ambient.tissue-box-flutter',
  title: 'Tissue Box Flutter',
  category: 'ambient',
  kind: 'peel',
  objects: ['boxBody', 'lidFlap'],
  source: 'tissue-box-flutter/lilac-tissue-box-flap-lift',
  use: 'Play for a gentle domestic breeze, a hinged paper box opening and closing quietly, or a soft pastel tabletop ambience beat.',
  find: {
    en: ['tissue box', 'cardboard flap', 'paper flutter', 'pastel box', 'hinge lift', 'paper whisper', 'soft shadow'],
    zh: ['纸巾盒', '纸盒翻盖', '纸巾轻颤', '柔光阴影', '纸页轻响', '粉彩纸盒'],
  },
  events: ['chest.open', 'ui.select', 'item.drop'],
  timing: 'once',
  duration: 1.65,
  extent: 2.25,
  extentMax: 3.3,
  center: [0, 0.14],
  elemental: true,
  params: {
    flapAngle: {
      default: 1.38,
      min: 0.45,
      max: 1.65,
      about: 'How high the cardboard flap lifts on its hinge in radians; 1.65 stands fully upright.',
    },
    hingeSoftness: {
      default: 1.0,
      min: 0.35,
      max: 1.75,
      about: 'How softly the hinge cushions the lift and settle: 0.35 snaps briskly, 1.75 lingers gently upright.',
    },
    shadowDepth: {
      default: 0.92,
      min: 0.15,
      max: 1.4,
      about: 'How deeply the raised cardboard flap casts its soft shadow across the top tissue sheet and box lid.',
    },
    boxWidth: {
      default: 1.62,
      min: 1.0,
      max: 2.15,
      about: 'Half-width of the cardboard tissue box in units.',
    },
    sheetHeight: {
      default: 0.86,
      min: 0.45,
      max: 1.32,
      about: 'How tall the folded top tissue sheet rises out of the dispenser slot in units.',
    },
    sheetFlutter: {
      default: 1.0,
      min: 0.25,
      max: 1.8,
      about: 'How lively the paper ripple and sway is along the top tissue sheet as the flap moves.',
    },
    whisperReach: {
      default: 1.0,
      min: 0.45,
      max: 1.65,
      about: 'How wide the soft paper-whisper air ribbons curl off the lifting and settling flap.',
    },
    lintCount: {
      default: 18,
      min: 0,
      max: 44,
      about: 'How many tiny paper-lint specks lift into the draft and settle back onto the box; 0 for none.',
    },
  },
  variants: {
    lilacPastel: {
      about: 'Soft lilac cardboard box with creamy white tissue and a gentle, unhurried hinged flap lift.',
      colors: ['#c8a8eb', '#7e63a8', '#f2e8ff', '#ffffff'],
      params: { flapAngle: 1.48, hingeSoftness: 1.38, shadowDepth: 1.1, sheetFlutter: 0.85, lintCount: 22 },
    },
    mintBreeze: {
      about: 'Cool mint tissue box in an open-window draft: brisk high flap lift, lively flutter and wide paper whispers.',
      colors: ['#86e3c0', '#3d8f75', '#d9fff0', '#ffffff'],
      params: { flapAngle: 1.62, hingeSoftness: 0.48, sheetHeight: 1.2, sheetFlutter: 1.65, whisperReach: 1.5, lintCount: 36 },
    },
    peachWarm: {
      about: 'Warm peach bedside box under a low lamp: wide cardboard silhouette casting a deep shadow across a tall tissue.',
      colors: ['#ffbfa0', '#b5634b', '#ffe8cc', '#fffaf2'],
      params: { boxWidth: 1.98, shadowDepth: 1.35, sheetHeight: 1.12, flapAngle: 1.52, hingeSoftness: 1.15 },
    },
    stillMini: {
      about: 'A compact travel tissue box with a quiet shallow flap peek, no paper-whisper ribbons and no lint.',
      scale: 0.78,
      params: { boxWidth: 1.1, flapAngle: 0.62, sheetHeight: 0.56, sheetFlutter: 0.45, lintCount: 0, whisperReach: 0.6 },
      parts: { paperWhisper: { off: true } },
    },
    closingBoxShadow: {
      about: 'A cool slate hinged box opening and closing with a deep shadow sliding across the recessed lid.',
      colors: ['#a49ec4', '#231c3d', '#d4d0eb', '#f0eef9'],
      params: { boxWidth: 1.85, flapAngle: 1.58, hingeSoftness: 1.3, shadowDepth: 1.4, whisperReach: 0.48, lintCount: 0 },
      parts: {
        topSheet: { off: true },
        paperWhisper: { colors: ['#5c547d', '#241e3d', '#3e3759'], brightness: 0.55 },
      },
    },
    paperSheetBreeze: {
      about: 'A single warm ivory paper sheet lifting and rippling alone in a gentle breeze without the box.',
      colors: ['#9ed0ff', '#bfb095', '#fcf2d4', '#ffffff'],
      scale: 1.12,
      params: { boxWidth: 2.1, sheetHeight: 1.32, sheetFlutter: 1.8, flapAngle: 1.65, hingeSoftness: 1.15, shadowDepth: 0.15, whisperReach: 1.45, lintCount: 8 },
      parts: {
        boxBody: { off: true },
        lidFlap: { off: true },
        hingeCrease: { off: true },
        topSheet: { offset: [-0.08, -0.22], stretch: [1.22, 1.25] },
        paperWhisper: { offset: [0, -0.22] },
      },
    },
    warmPaperPatch: {
      about: 'A kraft paper flap lifts to reveal a small honey-colored paper patch beneath it.',
      colors: ['#ffca88', '#d68951', '#ffbc58', '#ffedb5'],
      glow: 0.12,
      scale: 1.5,
      params: { boxWidth: 1.76, flapAngle: 0.75, hingeSoftness: 1.35, sheetHeight: 0.48, sheetFlutter: 0.25, shadowDepth: 1.08, lintCount: 0 },
      parts: {
        boxBody: { off: true },
        hingeCrease: { off: true },
        paperWhisper: { off: true },
        topSheet: { offset: [-0.34, -0.14], stretch: [0.81, 1.08] },
      },
    },
    whitePaperRibbon: {
      about: 'A slender white paper ribbon fluttering in a breeze with soft curling air trails and no box.',
      colors: ['#f2f2f4', '#c8c8ce', '#ffffff', '#ffffff'],
      params: { boxWidth: 1.0, sheetHeight: 1.32, sheetFlutter: 1.8, flapAngle: 1.65, hingeSoftness: 0.55, shadowDepth: 0.22, whisperReach: 1.65, lintCount: 0 },
      parts: {
        boxBody: { off: true },
        lidFlap: { off: true },
        hingeCrease: { off: true },
        topSheet: { offset: [-0.46, 0.06], rotation: -1.42, stretch: [0.72, 2.6] },
        paperWhisper: { offset: [-0.22, -0.2], stretch: [1.3, 1.05], colors: ['#e6e6ea', '#fafafa', '#d4d4dc'], brightness: 0.88 },
      },
    },
  },
  build(fx) {
    tissueBoxFlutter(fx, false);
  },
  reduced(fx) {
    tissueBoxFlutter(fx, true);
  },
});
