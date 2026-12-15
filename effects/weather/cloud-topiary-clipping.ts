import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { cumulusHedge, gardenShears } from '../../shapes/weather-cloud-topiary-clipping.ts';

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

export default defineEffect({
  id: 'weather.cloud-topiary-clipping',
  title: 'Cloud Topiary Clipping',
  category: 'weather',
  source: 'cloud-topiary-clipping/cumulus-shears-snip',
  use:
    'Play on a cloud bank, hedge, or sky prop when floating garden shears swing in to snip overgrown vapour into a sculpted topiary edge.',
  find: {
    en: ['cloud topiary', 'shears', 'snip', 'cumulus', 'garden shears', 'trim', 'cloud fluff', 'sculpt'],
    zh: ['修剪云', '云朵园艺', '大剪刀', '积云修剪', '剪云', '云絮'],
  },
  events: ['attack.slash', 'ui.confirm', 'pickup.item'],
  timing: 'once',
  duration: 1.75,
  elemental: true,
  extent: 1.85,
  extentMax: 2.9,
  params: {
    bladeSpeed: {
      default: 1.0,
      min: 0.6,
      max: 1.8,
      about: 'How swiftly the garden shears swing in and complete their snips',
    },
    snipCount: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Number of rhythmic shear snips along the cloud hedge (1 to 3)',
    },
    crumbSpread: {
      default: 1.0,
      min: 0.45,
      max: 1.75,
      about: 'Outward spray width and speed of severed cloud fluff crumbs',
    },
    cloudSize: {
      default: 1.0,
      min: 0.7,
      max: 1.35,
      about: 'Scale of the cumulus cloud bank being trimmed into topiary',
    },
    shearScale: {
      default: 1.0,
      min: 0.7,
      max: 1.35,
      about: 'Size of the silver garden shears relative to the cloud bank',
    },
    cutGlow: {
      default: 1.0,
      min: 0.25,
      max: 1.75,
      about: 'Brightness of the metallic blade glint and freshly sheared vapour seam',
    },
    crumbs: {
      default: 20,
      min: 0,
      max: 40,
      about: 'Severed fluffy cloud off-cuts tumbling away from the trim line; 0 for none',
    },
    mistWisps: {
      default: 16,
      min: 0,
      max: 34,
      about: 'Buoyant vapour curls rising off the freshly trimmed edge; 0 for none',
    },
  },
  variants: {
    sunlitParterre: {
      about: 'Warm ivory and gold morning topiary trim with crisp triple snips and buoyant sunlit mist.',
      colors: ['#f5d78e', '#c97b36', '#4bb8ff', '#fffdf0'],
      params: { snipCount: 3, bladeSpeed: 1.35, cutGlow: 1.5, crumbs: 30, mistWisps: 28 },
    },
    stormNimbus: {
      about: 'Moody slate-indigo thunderhead pruning with a heavy single chop, wide crumbs and bright lightning glints.',
      colors: ['#4a6399', '#1e2b52', '#ffe047', '#f0f7ff'],
      params: { snipCount: 1, bladeSpeed: 1.6, crumbSpread: 1.6, cloudSize: 1.24, shearScale: 1.22, crumbs: 36, mistWisps: 12 },
      scale: 1.06,
    },
    bonsaiSnip: {
      about: 'Compact, delicate single-snip bonsai cloud trim with tidy shears and gentle scatter.',
      params: { cloudSize: 0.74, shearScale: 0.76, snipCount: 1, crumbSpread: 0.52, cutGlow: 0.45, crumbs: 6, mistWisps: 6 },
      scale: 0.84,
    },
    roseGarden: {
      about: 'Blush-coral sunset cloud hedge sculpted with emerald-handled shears and abundant drifting mist.',
      colors: ['#ff7a9e', '#9c2d5c', '#2cd49c', '#fff0f5'],
      params: { snipCount: 3, cloudSize: 1.2, crumbSpread: 1.45, cutGlow: 1.4, crumbs: 28, mistWisps: 30 },
      parts: { cutSeam: { size: 1.35 } },
    },
    frostBoxwood: {
      about: 'Crisp glacier-blue winter cloud carving with slow deliberate cuts and heavy tumbling ice-fluff crumbs.',
      colors: ['#5cb8f5', '#215994', '#7df0ff', '#f2fbff'],
      params: { bladeSpeed: 0.68, snipCount: 2, shearScale: 1.26, crumbSpread: 1.35, cutGlow: 1.25, crumbs: 34, mistWisps: 14 },
    },
  },
  build(fx) {
    const p = fx.p;
    const flat = fx.look.solid > 0;
    const k = Math.sqrt(fx.intensity);
    const D = fx.duration;

    const snips = Math.max(1, Math.min(3, Math.round(p.snipCount)));
    const cloudQuad = 1.24 * p.cloudSize * (0.88 + 0.12 * k);
    const cloudCx = 0.04;
    const cloudCy = -0.20;
    const trimUvY = 0.14;
    const trimWorldY = cloudCy + trimUvY * cloudQuad;

    // Snip timing window driven by bladeSpeed: finishes early enough that all crumbs & wisps settle before D.
    const snipStart = 0.09;
    const snipSpan = Math.max(0.28, Math.min(0.54, 0.44 / p.bladeSpeed));
    const snipEnd = snipStart + snipSpan;

    // Step-by-step cut progress synced cleanly to each blade closure.
    const cutProgress = (u: number): number => {
      if (u <= snipStart) return 0;
      if (u >= snipEnd) return 1;
      const local = ((u - snipStart) / snipSpan) * snips;
      const idx = Math.floor(local);
      const frac = local - idx;
      // Cut advances sharply during the closing snap half of each snip cycle (frac 0.45 -> 0.85).
      const stepCut = ease.outCubic(clamp01((frac - 0.42) / 0.44));
      return clamp01((idx + stepCut) / snips);
    };

    // Blade opening angle: opens wide on approach, snaps crisply shut at frac = 0.76 of each snip.
    const bladeOpen = (u: number): number => {
      if (u < snipStart) return 0.18 + 0.34 * ease.out(clamp01(u / snipStart));
      if (u > snipEnd) return 0.04 + 0.14 * ease.out(clamp01((u - snipEnd) / 0.14));
      const local = ((u - snipStart) / snipSpan) * snips;
      const frac = local - Math.floor(local);
      if (frac < 0.45) return 0.12 + 0.42 * ease.out(frac / 0.45);
      if (frac < 0.80) return 0.54 * (1 - ease.inCubic((frac - 0.45) / 0.35));
      return 0.03 + 0.09 * ((frac - 0.80) / 0.20);
    };

    // Peak metallic click glint right as the blades snap shut on each snip.
    const bladeGlint = (u: number): number => {
      if (u < snipStart || u > snipEnd + 0.06) return 0.25 * p.cutGlow;
      const local = ((u - snipStart) / snipSpan) * snips;
      const frac = local - Math.floor(local);
      const snap = Math.exp(-Math.pow((frac - 0.78) / 0.11, 2));
      return (0.28 + 1.35 * snap) * p.cutGlow;
    };

    // 1. Sculpted cumulus cloud bank being pared into a formal topiary hedge.
    const cloudScaleCurve = flat ? keys([0, 0.3], [0.08, 1], [0.78, 1], [0.91, 0], [1, 0]) : 1;
    const cloudAlpha = flat
      ? keys([0, 1], [0.91, 1], [0.93, 0], [1, 0])
      : keys([0, 0], [0.08, 1], [0.76, 1], [0.95, 0], [1, 0]);
    fx.shape(cumulusHedge, {
      name: 'cumulusCloud',
      dur: D,
      pos: [cloudCx, cloudCy],
      size: typeof cloudScaleCurve === 'number' ? cloudQuad : (u) => cloudQuad * cloudScaleCurve(u),
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      alpha: cloudAlpha,
      glow: flat ? 0 : 0.22,
      p: {
        cut: cutProgress,
        trimY: trimUvY,
        rimGlow: (u) => p.cutGlow * (0.4 + 0.8 * cutProgress(u)),
      },
    });

    // 2. Razor-crisp glowing cut-line ribbon tracing the freshly sheared vapour edge across the cloud crest.
    const cutW = (0.084 + 0.030 * p.cutGlow) * (0.85 + 0.15 * k);
    const leftCutX = cloudCx - 0.72 * cloudQuad;
    const rightCutX = cloudCx + 0.72 * cloudQuad;
    fx.ribbon({
      name: 'cutSeam',
      at: D * snipStart,
      dur: D * (0.88 - snipStart),
      segments: 16,
      color: ['accent', 'accent', 'accent'],
      glow: flat ? 0 : 0.85,
      head: (u) => cutProgress(snipStart + u * (0.88 - snipStart)),
      tail: (u) => ease.inCubic(clamp01((u - 0.62) / 0.30)),
      taper: (s) => Math.sin(s * Math.PI),
      width: flat
        ? keys([0, cutW * 0.45], [0.10, cutW], [0.72, cutW], [0.86, 0], [1, 0])
        : keys([0, cutW * 0.35], [0.12, cutW], [0.66, cutW * 0.88], [0.92, 0], [1, 0]),
      alpha: flat
        ? keys([0, 1], [0.86, 1], [0.89, 0], [1, 0])
        : keys([0, 0], [0.08, 0.96], [0.70, 0.82], [0.94, 0], [1, 0]),
      path: (s) => [leftCutX + (rightCutX - leftCutX) * s, trimWorldY],
    });

    // 3. Silver garden shears swinging out of the cloud's left flank, snapping across the trim line, and exiting cleanly.
    const shearAt = D * 0.03;
    const shearDur = D - shearAt;
    const shearBase = 0.98 * p.shearScale * (0.88 + 0.12 * k);
    const shearExit = Math.min(0.86, snipEnd + 0.20);
    const shearScaleCurve = flat
      ? keys([0, 0.28], [0.07, 1], [snipEnd + 0.08, 1], [shearExit, 0], [1, 0])
      : keys([0, 0.72], [0.07, 1], [snipEnd + 0.08, 1], [shearExit, 0.72], [1, 0.72]);
    const shearAlpha = flat
      ? keys([0, 1], [shearExit, 1], [shearExit + 0.02, 0], [1, 0])
      : keys([0, 0], [0.06, 1], [snipEnd + 0.08, 1], [shearExit + 0.04, 0], [1, 0]);
    fx.shape(gardenShears, {
      name: 'gardenShears',
      at: shearAt,
      dur: shearDur,
      pos: (u) => {
        const gu = 0.03 + u * 0.97;
        const travel = cutProgress(gu);
        const entrySwing = (1 - ease.outCubic(clamp01(gu / snipStart))) * -0.26;
        const exitLift = ease.inCubic(clamp01((gu - (snipEnd + 0.04)) / 0.18)) * 0.34;
        const x = leftCutX - 0.12 * shearBase + (rightCutX - leftCutX) * 0.72 * travel + entrySwing + exitLift * 0.55;
        const y = trimWorldY + 0.04 + exitLift;
        return [x, y];
      },
      rot: (u) => {
        const gu = 0.03 + u * 0.97;
        const entryRot = (1 - ease.outCubic(clamp01(gu / snipStart))) * 0.32;
        const exitRot = ease.inCubic(clamp01((gu - (snipEnd + 0.04)) / 0.18)) * -0.28;
        return -0.06 + entryRot + exitRot;
      },
      size: (u) => shearBase * shearScaleCurve(u),
      color: 'core',
      color2: 'accent',
      color3: 'secondary',
      alpha: shearAlpha,
      glow: flat ? 0 : 0.34,
      p: {
        open: (u) => bladeOpen(0.03 + u * 0.97),
        glint: (u) => bladeGlint(0.03 + u * 0.97),
      },
    });

    // 4. Per-snip metallic glint sparks & severed fluffy cloud crumbs tumbling away with real gravity!
    const totalCrumbs = Math.round(p.crumbs * fx.intensity);
    const totalSparks = Math.max(snips * 3, Math.round((7 + 6 * p.cutGlow) * fx.intensity));
    for (let i = 0; i < snips; i++) {
      const snapU = snipStart + ((i + 0.76) / snips) * snipSpan;
      const snapX = leftCutX + (rightCutX - leftCutX) * ((i + 0.5) / snips);

      // Metallic click sparks at each snip point.
      fx.sprites({
        name: 'shearSparks',
        sprite: 'spark',
        at: D * snapU,
        emit: 0.04,
        count: Math.max(3, Math.round(totalSparks / snips)),
        from: { shape: 'point', at: [snapX, trimWorldY] },
        dir: 0.4,
        spread: 2.3,
        speed: [1.0 * p.crumbSpread, 2.3 * p.crumbSpread],
        drag: 2.6,
        gravity: 1.5,
        rot: 'velocity',
        life: [0.20, 0.36],
        size: [0.042, 0.078],
        aspect: [2.0, 3.4],
        sizeOver: keys([0, 0.4], [0.18, 1], [0.85, 0.2], [1, 0]),
        color: ['core', 'accent', 'primary'],
        alpha: 1,
        alphaOver: flat ? 1 : keys([0, 1], [0.7, 0.85], [1, 0]),
        glow: flat ? 0 : 0.92,
      });

      // Severed fluffy white cumulus off-cuts tumbling off the trim line (real downward gravity for forces-kept & floor-kept).
      if (totalCrumbs > 0) {
        fx.sprites({
          name: 'cloudCrumbs',
          sprite: 'puff',
          at: D * snapU,
          emit: 0.06,
          count: Math.max(2, Math.round(totalCrumbs / snips)),
          from: { shape: 'line', from: [snapX - 0.18, trimWorldY + 0.04], to: [snapX + 0.20, trimWorldY + 0.16] },
          dir: 0.9,
          spread: 1.75,
          speed: [0.55 * p.crumbSpread, 1.55 * p.crumbSpread],
          drag: 1.35,
          gravity: 2.15,
          spin: [-3.5, 3.5],
          life: [0.28, 0.46],
          size: [0.09, 0.175],
          sizeOver: keys([0, 0.55], [0.18, 1], [0.78, 0.65], [1, 0]),
          color: ['accent', 'core', 'primary'],
          alpha: 1,
          alphaOver: flat ? 1 : keys([0, 0.96], [0.72, 0.78], [1, 0]),
          glow: flat ? 0 : 0.18,
        });
      }

      // Metallic snip click audio & subtle tactile tick on each closure.
      fx.sound('slash', { at: D * snapU, pitch: 1.35 + i * 0.12, volume: 0.58 });
      fx.sound('pop', { at: D * (snapU + 0.02), pitch: 1.45, volume: 0.35 });
    }

    // 5. Buoyant mist curls lifting upward off the freshly trimmed flat hedge (negative gravity for forces-kept).
    const wispCount = Math.round(p.mistWisps * fx.intensity);
    if (wispCount > 0) {
      fx.sprites({
        name: 'mistWisps',
        sprite: 'mote',
        at: D * (snipStart + 0.12),
        emit: D * Math.min(0.36, snipSpan * 0.78),
        count: wispCount,
        from: { shape: 'line', from: [leftCutX + 0.1, trimWorldY], to: [rightCutX - 0.1, trimWorldY] },
        dir: Math.PI * 0.5,
        spread: 1.4,
        speed: [0.22 * p.crumbSpread, 0.72 * p.crumbSpread],
        drag: 1.4,
        gravity: -1.35,
        wobble: { amp: 0.25, freq: 3.4 },
        life: [0.26, 0.46],
        size: [0.045, 0.085],
        sizeOver: keys([0, 0.2], [0.22, 1], [0.76, 0.5], [1, 0]),
        color: ['accent', 'core', 'primary'],
        alpha: 1,
        alphaOver: flat ? 1 : keys([0, 0], [0.16, 0.9], [0.72, 0.6], [1, 0]),
        glow: flat ? 0 : 0.75,
      });
    }

    // 6. Bright metallic flash light synced to the shear snips.
    fx.light({
      name: 'snipLight',
      dur: D,
      pos: [cloudCx, trimWorldY + 0.1],
      color: 'accent',
      radius: 2.3,
      intensity: (u) => 0.9 * bladeGlint(u) * fx.intensity * keys([0, 0], [0.08, 1], [0.80, 0.45], [0.95, 0], [1, 0])(u),
    });

    fx.feel({ at: D * (snipStart + (0.76 / snips) * snipSpan), shake: 0.055, zoom: 0.018 });
    fx.sound('whoosh', { at: 0.02, pitch: 1.15 * p.bladeSpeed, volume: 0.48 });
  },
  reduced(fx) {
    const p = fx.p;
    const flat = fx.look.solid > 0;
    const D = fx.duration;
    const snips = Math.max(1, Math.min(3, Math.round(p.snipCount)));
    const cloudQuad = 1.24 * p.cloudSize;
    const cloudCx = 0.04;
    const cloudCy = -0.20;
    const trimUvY = 0.14;
    const trimWorldY = cloudCy + trimUvY * cloudQuad;
    const snipStart = 0.09;
    const snipSpan = Math.max(0.28, Math.min(0.54, 0.44 / p.bladeSpeed));

    const cloudScale = flat ? keys([0, 0.45], [0.12, 1], [0.78, 1], [0.91, 0], [1, 0]) : 1;
    fx.shape(cumulusHedge, {
      name: 'cumulusCloud',
      dur: D,
      pos: [cloudCx, cloudCy],
      size: typeof cloudScale === 'number' ? cloudQuad : (u) => cloudQuad * cloudScale(u),
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      alpha: flat ? keys([0, 1], [0.91, 1], [0.93, 0], [1, 0]) : keys([0, 0], [0.14, 1], [0.78, 1], [0.95, 0], [1, 0]),
      glow: flat ? 0 : 0.16,
      p: {
        cut: ramp(0.15, 1.0, ease.out),
        trimY: trimUvY,
        rimGlow: 0.65 * p.cutGlow,
      },
    });

    const shearBase = 0.82 * p.shearScale;
    const shearScale = flat ? keys([0, 0.4], [0.12, 1], [0.72, 1], [0.84, 0], [1, 0]) : 1;
    fx.shape(gardenShears, {
      name: 'gardenShears',
      dur: D,
      pos: [cloudCx - 0.18, trimWorldY + 0.04],
      rot: -0.06,
      size: typeof shearScale === 'number' ? shearBase : (u) => shearBase * shearScale(u),
      color: 'core',
      color2: 'accent',
      color3: 'secondary',
      alpha: flat ? keys([0, 1], [0.84, 1], [0.86, 0], [1, 0]) : keys([0, 0], [0.14, 0.95], [0.72, 0.85], [0.88, 0], [1, 0]),
      glow: flat ? 0 : 0.22,
      p: { open: ramp(0.32, 0.04, ease.out), glint: 0.5 * p.cutGlow },
    });

    fx.light({
      name: 'snipLight',
      dur: D,
      pos: [cloudCx, trimWorldY + 0.1],
      color: 'accent',
      radius: 2.0,
      intensity: (u) => 0.65 * p.cutGlow * keys([0, 0], [0.15, 1], [0.78, 0.5], [0.95, 0], [1, 0])(u),
    });

    fx.sound('whoosh', { at: 0.02, pitch: 1.15 * p.bladeSpeed, volume: 0.48 });
    for (let i = 0; i < snips; i++) {
      const snapU = snipStart + ((i + 0.76) / snips) * snipSpan;
      fx.sound('slash', { at: D * snapU, pitch: 1.35 + i * 0.12, volume: 0.58 });
      fx.sound('pop', { at: D * (snapU + 0.02), pitch: 1.45, volume: 0.35 });
    }
  },
});
