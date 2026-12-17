import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { bunkRail, curtainPanel, hemSliver } from '../../shapes/ambient-hostel-bunk-curtains.ts';

type Params =
  | 'panels'
  | 'stripeWidth'
  | 'slideSpeed'
  | 'fabricSheen'
  | 'rowWidth'
  | 'hemSliver'
  | 'dustMotes'
  | 'lintCount';

const DURATION = 1.3;

/** Shared builder for full and reduced-motion versions (`calm` removes overshoot sway and softens particles). */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.panels);
  const stripe = fx.p.stripeWidth;
  const speed = fx.p.slideSpeed;
  const sheen = fx.p.fabricSheen;
  const rowW = fx.p.rowWidth;
  const sliverK = fx.p.hemSliver;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const activeDur = Math.max(0.88, Math.min(1.16, 1.12 / Math.pow(speed, 0.3)));
  const panelH = 1.38;
  const topY = 0.72;
  const botY = topY - panelH;
  const halfRow = rowW * 0.5;
  const bayW = rowW / count;

  // ---- 1. Warm reading-lamp sliver glowing beneath the bunk curtains' hem (`hemLamp`)
  // Starts wider while bays are open, then narrows into a cozy thin lamplight sliver as the striped panels settle.
  const lampHalfW = halfRow / 0.76;
  const lampHalfH = 0.36 + 0.16 * sliverK;

  fx.shape(hemSliver, {
    name: 'hemLamp',
    at: 0,
    dur: activeDur,
    pos: [0, botY - 0.04],
    size: [lampHalfW, lampHalfH],
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.92 * Math.min(sliverK, 1.35) : 0,
    alpha: flat ? 1 : keys([0, 0.88], [0.15, 1], [0.76, 0.92], [0.95, 0], [1, 0]),
    p: {
      span: 0.76,
      thick: (u) => {
        const base = (0.16 + 0.1 * sliverK) * (1 - 0.48 * ease.out(Math.min(1, u * 1.45)));
        return flat && u > 0.84 ? 0 : base;
      },
      warmth: sliverK,
      fade: flat ? keys([0, 1], [0.74, 1], [0.85, 0], [1, 0]) : keys([0, 1], [0.76, 1], [1, 0.1]),
    },
  });

  // ---- 2. Staggered row of striped cotton bunk curtain panels sliding shut left-to-right (`curtains`)
  const panelQuadW = (bayW * 0.96) / 1.44;
  const panelQuadH = panelH / 1.38;
  const panelCenterY = topY - 0.72 * panelQuadH;

  for (let i = 0; i < count; i += 1) {
    const stagger = (i * 0.1) / Math.sqrt(speed);
    const dur = Math.max(0.52, activeDur - stagger - 0.02);
    const slideEnd = Math.max(0.28, Math.min(0.54, 0.44 / Math.sqrt(speed)));
    const bayLeft = -halfRow + i * bayW;
    const panelCenterX = bayLeft + 0.74 * panelQuadW;

    const openCurve = (u: number): number => {
      const p = Math.min(1, u / slideEnd);
      const base = 0.16 + 0.84 * (calm ? ease.outCubic(p) : ease.outBack(p));
      if (!calm && u > slideEnd && u < slideEnd + 0.22) {
        const s = (u - slideEnd) / 0.22;
        return Math.min(1.06, 1 + Math.sin(s * Math.PI) * -0.045 * (1 - s));
      }
      return Math.min(1.06, base);
    };

    const swayCurve = (u: number): number => {
      if (calm) return 0;
      if (u < slideEnd) return -0.9 * Math.sin((u / slideEnd) * Math.PI);
      const after = (u - slideEnd) / Math.max(0.25, 1 - slideEnd);
      return Math.sin(after * Math.PI * 3) * Math.exp(-after * 4.0) * 0.75;
    };

    fx.shape(curtainPanel, {
      name: 'curtains',
      at: stagger,
      dur,
      pos: [panelCenterX, panelCenterY],
      size: [panelQuadW, panelQuadH],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: soft ? 0.34 * Math.min(sheen, 1.3) : 0,
      alpha: flat ? 1 : keys([0, 0.85], [0.08, 0.98], [0.74, 0.95], [0.95, 0], [1, 0]),
      p: {
        open: openCurve,
        stripe,
        sheen,
        sway: swayCurve,
        // Sync all staggered panels to retract cleanly together before the rail exits
      fade: flat
        ? (u) => {
            const t = stagger + u * dur;
            const endStart = activeDur * 0.72;
            const endZero = activeDur * 0.82;
            if (t <= endStart) return 1;
            if (t >= endZero) return 0;
            return 1 - (t - endStart) / Math.max(0.02, endZero - endStart);
          }
        : keys([0, 0.95], [0.76, 1], [1, 0.1]),
      },
    });

    // Brass ring-rattle glint right as each panel hits its rail stop (`railGlints`)
    const stopAt = Math.min(activeDur * 0.7, stagger + dur * slideEnd * 0.92);
    fx.shape(burst, {
      name: 'railGlints',
      at: stopAt,
      dur: 0.2,
      pos: [bayLeft + bayW * 0.94, topY + 0.02],
      size: ramp(0.11, 0.32, ease.outExpo),
      rot: 0.25 + i * 0.4,
      color: 'accent',
      color2: 'core',
      glow: soft ? 0.95 : 0,
      alpha: flat ? keys([0, 1], [0.5, 1], [0.84, 0], [1, 0]) : fall(0.22, ease.out),
      p: {
        radius: flat ? keys([0, 0.85], [0.5, 0.95], [0.86, 0], [1, 0]) : 0.92,
        spikes: 5,
        sharp: 2.3,
        inner: ramp(0.28, 0.08),
        jitter: 0.2,
      },
    });
  }

  // ---- 3. Overhead metal bunk rail with sliding brass curtain rings (`bunkRail`)
  const railQuadW = halfRow / 0.78;
  const railQuadH = 0.28;
  fx.shape(bunkRail, {
    name: 'bunkRail',
    at: 0,
    dur: activeDur,
    pos: [0, topY + 0.02],
    size: [railQuadW, railQuadH],
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.45 : 0,
    alpha: flat ? 1 : keys([0, 0.95], [0.76, 0.95], [0.95, 0], [1, 0]),
    p: {
      span: 0.78,
      rings: count * 3 + 2,
      slide: ramp(0.18, 1, ease.outCubic),
      scale: flat ? keys([0, 1], [0.78, 1], [0.88, 0], [1, 0]) : keys([0, 1], [0.76, 1], [1, 0.2]),
    },
  });

  // ---- 4. Soft horizontal cloth-sweep & rail motion ribbons (`draftRibbons`)
  const ribDur = Math.max(0.4, activeDur * 0.68);
  for (let i = 0; i < 2; i += 1) {
    const isRail = i === 0;
    const yBase = isRail ? topY + 0.08 : botY + 0.14;
    const ribW = (isRail ? 0.07 : 0.092) * (0.75 + 0.25 * sheen) * (flat ? Math.min(chunk, 1.25) : 1);
    fx.ribbon({
      name: 'draftRibbons',
      at: 0.04 + i * 0.08,
      dur: ribDur,
      segments: 18,
      path: (s, u) => {
        const x = -halfRow + rowW * s;
        const wave = calm ? 0 : Math.sin(s * TAU * 1.5 - u * TAU * 2.2 + i) * (isRail ? 0.025 : 0.065) * (1 - u);
        return [x, yBase + wave];
      },
      head: ramp(0.15, 1, ease.outCubic),
      tail: keys([0, 0], [0.34, 0.08], [0.82, 0.68], [1, 1]),
      width: keys([0, 0], [0.14, ribW], [0.66, ribW * 0.72], [0.86, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI),
      color: isRail ? ['core', 'accent', 'primary'] : ['secondary', 'primary', 'accent'],
      alpha: flat ? 1 : keys([0, 0.85], [0.7, 0.9], [1, 0]),
      glow: soft ? 0.78 : 0,
    });
  }

  // ---- 5. Cozy dormitory dust motes shaken loose into the warm reading-lamp glow (`dustMotes`)
  const moteCount = Math.round(fx.p.dustMotes * fx.intensity);
  if (moteCount >= 1) {
    fx.sprites({
      name: 'dustMotes',
      at: 0.05,
      sprite: 'mote',
      count: moteCount,
      emit: Math.min(0.42, activeDur * 0.4),
      life: [0.38, Math.min(0.68, activeDur * 0.6)],
      from: { shape: 'box', w: rowW * 0.96, h: panelH * 0.82, at: [0, topY - panelH * 0.52] },
      dir: 0.15,
      spread: 1.5,
      speed: calm ? [0.22, 0.5] : [0.4, 1.05],
      gravity: 1.5,
      drag: 1.85,
      wobble: calm ? undefined : { amp: 0.14, freq: 2.0 },
      size: [0.054, 0.09],
      sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.68, 0.82], [1, 0]) : bump(0.26),
      alphaOver: pix ? undefined : fade(0.12, 0.35),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.9 : 0,
    });
  }

  // ---- 6. Fine cotton threads & static lint shaken off the settling hems (`lintFibres`)
  const lintCount = Math.round(fx.p.lintCount * fx.intensity);
  if (lintCount >= 1) {
    fx.sprites({
      name: 'lintFibres',
      at: 0.12,
      sprite: 'spark',
      count: lintCount,
      emit: Math.min(0.38, activeDur * 0.36),
      life: [0.32, Math.min(0.58, activeDur * 0.52)],
      from: { shape: 'line', from: [-halfRow * 0.9, botY + 0.08], to: [halfRow * 0.9, botY + 0.08] },
      dir: 0.1,
      spread: 1.3,
      speed: calm ? [0.3, 0.65] : [0.55, 1.35],
      gravity: 2.3,
      drag: 2.2,
      rot: 'velocity',
      size: [0.048, 0.078],
      aspect: [1.6, 2.8],
      sizeOver: pix ? keys([0, 0.45], [0.16, 1], [0.68, 0.8], [1, 0]) : bump(0.24),
      alphaOver: pix ? undefined : fade(0.1, 0.34),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.82 : 0,
    });
  }

  // ---- 7. Warm reading-lamp light dimming into a low cozy sliver, subtle rattle feel, and cloth sounds
  fx.light({
    name: 'light',
    at: 0,
    dur: activeDur,
    pos: [0, botY + 0.2],
    color: 'accent',
    intensity: (u) => (0.55 + 0.5 * sliverK) * (1 - 0.5 * ease.out(u)),
    radius: rowW * 1.15 + 1,
  });

  fx.feel({
    at: 0.06,
    shake: Math.min(0.12, 0.045 * k),
    zoom: 0.006,
  });

  fx.sound('sweep', { at: 0, pitch: 1.04, volume: 0.52 });
  fx.sound('coin', { at: 0.24 / Math.sqrt(speed), pitch: 1.48, volume: 0.26 });
  fx.sound('whoosh', { at: Math.min(0.55, activeDur * 0.45), pitch: 0.82, volume: 0.34 });
}

export default defineEffect({
  id: 'ambient.hostel-bunk-curtains',
  title: 'Hostel Bunk Curtains',
  category: 'ambient',
  kind: 'strips',
  objects: ['curtains', 'bunkRail'],
  source: 'hostel-bunk-curtains/bunk-curtain-stripe-sweep',
  use: 'A row of striped cotton hostel bunk curtains slides shut one panel after another along a brass-ring rail, settling with a gentle sway over a warm sliver of reading lamplight.',
  find: {
    en: [
      'bunk curtains',
      'hostel curtains',
      'striped curtains',
      'curtain slide',
      'dormitory',
      'reading lamp',
      'fabric drape',
      'curtain rail',
      'cozy room',
    ],
    zh: ['宿舍床帘', '条纹窗帘', '床帘拉上', '旅舍', '阅读灯光', '拉帘'],
  },
  events: ['ui.confirm', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  extentMax: 2.55,
  elemental: true,
  params: {
    panels: { default: 3, min: 2, max: 4, about: 'Number of bunk curtain panels sliding shut in sequence; rounded to a whole number.' },
    stripeWidth: { default: 0.22, min: 0.1, max: 0.42, about: 'Width of the woven cotton stripes on each curtain: 0.1 fine pinstripes, 0.42 bold bands.' },
    slideSpeed: { default: 1, min: 0.5, max: 1.75, about: 'How briskly the row of curtains slides shut along the bunk rail.' },
    fabricSheen: { default: 0.85, min: 0.2, max: 1.6, about: 'Warm reading-lamp sheen and pleated fold contrast glowing across the cotton fabric.' },
    rowWidth: { default: 2.5, min: 1.6, max: 3.3, about: 'Total horizontal span of the bunk curtain rail and panels in units.' },
    hemSliver: { default: 0.75, min: 0.2, max: 1.35, about: 'Brightness and width of the warm reading-lamp sliver peeking beneath the settled curtain hem.' },
    dustMotes: { default: 16, min: 0, max: 38, about: 'Cozy dormitory dust motes shaken loose into the lamplight; 0 for none.' },
    lintCount: { default: 12, min: 0, max: 28, about: 'Fine cotton threads and static lint flicked loose as the hems overshoot and settle; 0 for none.' },
  },
  variants: {
    duskDorm: {
      about: 'A cozy blue-dusk hostel dorm: indigo-navy striped cotton closing over a warm amber reading-lamp sliver.',
      colors: ['#4b6cb7', '#1e2c52', '#ffc252', '#fff4d4'],
      params: { panels: 3, stripeWidth: 0.2, fabricSheen: 1.15, hemSliver: 1.2, dustMotes: 24 },
    },
    vintageLinen: {
      about: 'Warm ochre and terracotta ticking stripes: slow gentle slide with broad pleats and soft drifting lint.',
      colors: ['#e09f4c', '#8f3f24', '#ffe299', '#fff8e6'],
      speed: 0.82,
      params: { stripeWidth: 0.34, slideSpeed: 0.75, fabricSheen: 1.3, lintCount: 22 },
    },
    nightTrain: {
      about: 'Compact sleeper-berth curtains: two narrow emerald-teal panels snapping briskly shut with no loose lint.',
      colors: ['#2fa88f', '#134744', '#a8ffdf', '#ffffff'],
      speed: 1.25,
      params: { panels: 2, rowWidth: 1.85, slideSpeed: 1.55, stripeWidth: 0.14, lintCount: 0 },
      parts: { lintFibres: { off: true } },
    },
    satinSlide: {
      about: 'Two panels of violet satin slide shut with a silvery sheen along the folds.',
      colors: ['#8653de', '#422084', '#cfcbff', '#ffffff'],
      speed: 0.8,
      glow: 0.65,
      params: { panels: 2, rowWidth: 2.85, stripeWidth: 0.42, slideSpeed: 0.7, fabricSheen: 1.25, dustMotes: 0, lintCount: 0 },
      parts: { hemLamp: { off: true }, bunkRail: { off: true }, railGlints: { off: true }, draftRibbons: { off: true }, light: { off: true } },
    },
    sunlitHostel: {
      about: 'A wide morning bunk row: four bright rose-and-coral striped curtains sweeping across with lively dust motes.',
      colors: ['#ff6f7d', '#9e2b54', '#ffd873', '#fff7e0'],
      params: { panels: 4, rowWidth: 3.1, stripeWidth: 0.16, fabricSheen: 1.45, hemSliver: 1.0, dustMotes: 32 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
