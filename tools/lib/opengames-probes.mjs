// The engine-side proofs for tools/opengames-check.mjs, each run in a proof game's page (page.evaluate). The page
// has the game's probe (window.__openvfxProof), the engine's test hook (window.__GAME__) and OpenVFX's reference
// (window.OpenVfxRef). Every function returns plain numbers; the checker decides what passes.

/**
 * State: step the game a fixed number of ticks, optionally playing effects on the way, and return the finished
 * frame. Pages opened with and without OpenVFX compare these byte for byte.
 */
export function stateRun(job) {
  const P = window.__openvfxProof;
  const G = window.__GAME__;
  if (job.hostile && P.hostile) P.hostile(true);
  if (job.effects.length > 0) P.mount({ feel: false, sound: false });
  for (let k = 0; k < job.ticks; k += 1) {
    if (k === job.playAt) {
      for (const [i, id] of job.effects.entries()) {
        const at = job.at[i % job.at.length];
        P.play(id, { ...at, seed: 3 + i, text: '+5', hold: 0.5 });
        G.step(1 / 60);
        k += 1;
      }
    }
    G.step(1 / 60);
  }
  const s = P.stats();
  const pixels = P.readFinal();
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 1) sum = (sum * 31 + pixels[i]) >>> 0;
  return { active: s.active, glError: s.glError, time: G.info().time, hash: sum, length: pixels.length, pixels: Array.from(pixels) };
}

/** Compare two finished frames: count of differing bytes and the largest difference. */
export function diffFrames(a, b) {
  if (a.length !== b.length) return { differing: Math.max(a.length, b.length), max: 255 };
  let differing = 0;
  let max = 0;
  for (let i = 0; i < a.length; i += 1) {
    const d = Math.abs(a[i] - b[i]);
    if (d > 0) differing += 1;
    if (d > max) max = d;
  }
  return { differing, max };
}

/**
 * Feel: play an effect with camera feel and step tick by tick, recording the simulation clock, the effect clock
 * and how far the camera centre moved on screen. With feel off the same run is the control.
 */
export function feelRun(job) {
  const P = window.__openvfxProof;
  const G = window.__GAME__;
  P.mount({ feel: job.feel, sound: false, lights: false });
  for (let k = 0; k < 20; k += 1) G.step(1 / 60);
  const base = P.stats();
  const at = P.frameEffect ? P.frameEffect(2) : { x: 0, y: 0 };
  G.step(1 / 60);
  const rest = P.stats().centre;
  P.play(job.effect, { ...at, seed: 1 });
  const ticks = [];
  for (let k = 0; k < job.ticks; k += 1) {
    G.step(1 / 60);
    const s = P.stats();
    ticks.push({
      sim: G.info().time, vfx: +s.vfxTime.toFixed(5), shift: +Math.hypot(s.centre.x - rest.x, s.centre.y - rest.y).toFixed(3),
      shake: +Math.hypot(s.shake.x, s.shake.y).toFixed(3),
    });
  }
  let frozen = 0;
  let vfxMovedWhileFrozen = 0;
  for (let i = 1; i < ticks.length; i += 1) {
    if (ticks[i].sim === ticks[i - 1].sim) {
      frozen += 1;
      if (ticks[i].vfx !== ticks[i - 1].vfx) vfxMovedWhileFrozen += 1;
    }
  }
  const s = P.stats();
  return {
    effect: job.effect, feel: job.feel, frozen, vfxMovedWhileFrozen,
    maxShift: Math.max(...ticks.map((t) => t.shift)), maxShake: Math.max(...ticks.map((t) => t.shake)),
    shakes: s.fx?.shakes ?? 0, hitstopMs: s.fx?.hitstopMs ?? 0, reduced: base.reduced, ticks,
  };
}

/** Marks drawn by one effect at a fixed age: how density and reduced motion reach the effects. */
export function marksAt(job) {
  const P = window.__openvfxProof;
  const G = window.__GAME__;
  P.mount({ densityId: job.densityId, feel: false, sound: false, lights: false });
  G.step(1 / 60);
  const at = P.frameEffect ? P.frameEffect(2) : { x: 0, y: 0 };
  P.play(job.effect, { ...at, seed: 1 });
  for (let k = 0; k < job.ticks; k += 1) G.step(1 / 60);
  const s = P.stats();
  return { densityId: job.densityId ?? 'game', density: s.density, reduced: s.reduced, rebuilds: s.fx?.rebuilds ?? 0, marks: s.marks, items: s.items };
}

/** Sound: where an effect's sound went (engine preset or synth), and what the engine's audio graph carried. */
export function soundProbe() {
  const P = window.__openvfxProof;
  const s = P.stats();
  const tap = window.__audio;
  const sample = tap ? tap.sample() : null;
  return { fx: s.fx, contexts: tap ? tap.taps.length : -1, sample };
}

/**
 * Post (2D): at one effect moment, the stage's scene target and the finished frame with the post chain reduced to
 * tone mapping alone, then with bloom; the same again with the effect removed. All at one simulation time.
 */
export function post2d(job) {
  const P = window.__openvfxProof;
  const G = window.__GAME__;
  const R = window.OpenVfxRef;
  P.mount({ theme: job.theme, feel: false, sound: false });
  G.step(1 / 60);
  const at = P.frameEffect(job.radius);
  P.play(job.effect, { ...at, seed: 1, intensity: job.intensity ?? 1 });
  for (let k = 0; k < job.ticks; k += 1) G.step(1 / 60);
  const plain = { vignette: 0, scanlines: 0, grain: 0, ditherSteps: 0 };
  const frameWith = (overrides) => {
    P.post(overrides);
    P.arm();
    G.step(0);
    return { scene: P.capture, final: P.readFinal() };
  };
  const toneOnly = frameWith({ ...plain, bloomIntensity: 0 });
  const bloomOn = frameWith({ ...plain });
  P.mount({ theme: job.theme, feel: false, sound: false });
  const toneOnlyEmpty = frameWith({ ...plain, bloomIntensity: 0 });
  const bloomOnEmpty = frameWith({ ...plain });
  P.post(null);
  const c = toneOnly.scene;
  const w = c.width;
  const h = c.height;
  // The composite: col = ACES(1.12 * hdr), then a desaturation once the peak passes 1.35, then 8 bits.
  const aces = (x) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
  const composite = (r, g, b) => {
    const peak = Math.max(r, g, b);
    let o = [aces(r * 1.12), aces(g * 1.12), aces(b * 1.12)];
    const k = Math.min(0.36, Math.max(0, (peak - 1.35) * 0.18));
    const y = o[0] * 0.299 + o[1] * 0.587 + o[2] * 0.114;
    o = o.map((v) => v + (y - v) * k);
    return o;
  };
  let n = 0;
  let once = 0;
  let twice = 0;
  let clipped = 0;
  let hdrPixels = 0;
  let peak = 0;
  let halo = 0;
  let haloEmpty = 0;
  let ring = 0;
  for (let p = 0; p < w * h; p += 1) {
    const i = p * 4;
    const touched = Math.abs(c.after[i] - c.before[i]) + Math.abs(c.after[i + 1] - c.before[i + 1]) + Math.abs(c.after[i + 2] - c.before[i + 2]) > 1 / 255;
    const fin = toneOnly.final;
    if (touched) {
      n += 1;
      const pr = composite(c.after[i], c.after[i + 1], c.after[i + 2]);
      const p2 = composite(...pr);
      for (let ch = 0; ch < 3; ch += 1) {
        once += Math.abs(fin[i + ch] - pr[ch] * 255);
        twice += Math.abs(fin[i + ch] - p2[ch] * 255);
      }
      const m = Math.max(c.after[i], c.after[i + 1], c.after[i + 2]);
      if (m > 1) {
        hdrPixels += 1;
        if (fin[i] >= 255 && fin[i + 1] >= 255 && fin[i + 2] >= 255) clipped += 1;
      }
      if (m > peak) peak = m;
    }
    // What bloom adds to the finished frame, with the effect and with the same frame empty: the difference is the
    // effect's own glow.
    ring += 1;
    for (let ch = 0; ch < 3; ch += 1) {
      halo += bloomOn.final[i + ch] - toneOnly.final[i + ch];
      haloEmpty += bloomOnEmpty.final[i + ch] - toneOnlyEmpty.final[i + ch];
    }
  }
  const cells = [];
  if (job.sheet) {
    const blank = new Float32Array(w * h * 4);
    const asFloat = (bytes) => R.toPixels(bytes, w, h, false);
    R.sheetCell(job.row, 0, 'engine', blank, c.after, null, w, h);
    R.sheetCell(job.row, 1, 'engine', blank, asFloat(toneOnly.final), null, w, h);
    R.sheetCell(job.row, 2, 'engine', blank, asFloat(bloomOn.final), null, w, h);
    const glow = new Float32Array(w * h * 4);
    for (let i = 0; i < glow.length; i += 1) glow[i] = Math.max(0, (bloomOn.final[i] - toneOnly.final[i]) / 255) * 4;
    R.sheetCell(job.row, 3, 'engine', blank, glow, null, w, h);
    cells.push('scene target (post off)', 'tone mapped, no bloom', 'tone mapped + bloom', 'bloom x4');
  }
  return {
    effect: job.effect, theme: job.theme, hdrTarget: c.hdr, footprint: n, peak,
    toneOnceMad: n > 0 ? once / (n * 3) : 0, toneTwiceMad: n > 0 ? twice / (n * 3) : 0,
    hdrPixels, clippedToWhite: clipped,
    bloomPerPixel: ring > 0 ? halo / (ring * 3) : 0, bloomPerPixelEmpty: ring > 0 ? haloEmpty / (ring * 3) : 0, cells,
  };
}

/**
 * Post (3D): one effect moment drawn straight to the screen (bloom 0: no composer, no tone mapping on effects)
 * and through the composer (bloom pass, then OutputPass tone mapping); the same pair with the effect removed.
 */
export function post3d(job) {
  const P = window.__openvfxProof;
  const G = window.__GAME__;
  const R = window.OpenVfxRef;
  P.mount({ theme: job.theme, feel: false, sound: false, lights: false });
  G.step(1 / 60);
  const at = P.frameEffect(job.radius);
  P.play(job.effect, { ...at, seed: 1 });
  for (let k = 0; k < job.ticks; k += 1) G.step(1 / 60);
  const shot = (strength) => {
    P.bloom(strength);
    P.arm();
    G.step(0);
    return P.capture;
  };
  const direct = shot(0);
  const composed = shot(job.strength);
  const nearZero = shot(0.0011);
  P.mount({ theme: job.theme, feel: false, sound: false, lights: false });
  const directEmpty = shot(0);
  const composedEmpty = shot(job.strength);
  P.bloom(job.restore);
  const w = direct.width;
  const h = direct.height;
  let ring = 0;
  let halo = 0;
  let haloEmpty = 0;
  let n = 0;
  let directPeak = 0;
  let composedPeak = 0;
  // Footprint pixels with a channel at full scale: untonemapped effects saturate wherever they exceed 1, while one
  // pass of ACES saturates only the very brightest (its curve reaches 1 only for large inputs).
  let directSaturated = 0;
  let composedSaturated = 0;
  for (let p = 0; p < w * h; p += 1) {
    const i = p * 4;
    const touched = Math.abs(direct.after[i] - direct.before[i]) + Math.abs(direct.after[i + 1] - direct.before[i + 1]) + Math.abs(direct.after[i + 2] - direct.before[i + 2]) > 1 / 255;
    if (touched) {
      n += 1;
      directPeak = Math.max(directPeak, direct.after[i], direct.after[i + 1], direct.after[i + 2]);
      composedPeak = Math.max(composedPeak, nearZero.after[i], nearZero.after[i + 1], nearZero.after[i + 2]);
      if (Math.max(direct.after[i], direct.after[i + 1], direct.after[i + 2]) >= 254.5 / 255) directSaturated += 1;
      if (Math.max(nearZero.after[i], nearZero.after[i + 1], nearZero.after[i + 2]) >= 254.5 / 255) composedSaturated += 1;
    }
    // What bloom adds to the whole frame, with the effect and with the same frame empty.
    ring += 1;
    for (let ch = 0; ch < 3; ch += 1) {
      halo += (composed.after[i + ch] - nearZero.after[i + ch]) * 255;
      haloEmpty += (composedEmpty.after[i + ch] - nearZero.before[i + ch]) * 255;
    }
  }
  if (job.sheet) {
    const blank = new Float32Array(w * h * 4);
    R.sheetCell(job.row, 0, 'engine', blank, direct.after, null, w, h);
    R.sheetCell(job.row, 1, 'engine', blank, nearZero.after, null, w, h);
    R.sheetCell(job.row, 2, 'engine', blank, composed.after, null, w, h);
    const glow = new Float32Array(w * h * 4);
    for (let i = 0; i < glow.length; i += 1) glow[i] = Math.max(0, composed.after[i] - nearZero.after[i]) * 4;
    R.sheetCell(job.row, 3, 'engine', blank, glow, null, w, h);
  }
  return {
    effect: job.effect, theme: job.theme, footprint: n, directPeak: Math.round(directPeak * 255), composedPeak: Math.round(composedPeak * 255),
    directSaturated, composedSaturated,
    bloomPerPixel: ring > 0 ? halo / (ring * 3) : 0, bloomPerPixelEmpty: ring > 0 ? haloEmpty / (ring * 3) : 0,
    directEmptyEqualsBefore: directEmpty.before.every((v, i) => v === directEmpty.after[i]),
  };
}

/** Lights (3D): the same moment with the effect's lights on and off; only the lit scene should differ. */
export function lights3d(job) {
  const P = window.__openvfxProof;
  const G = window.__GAME__;
  const shot = (lights) => {
    P.mount({ feel: false, sound: false, lights });
    P.look(job.eye, job.target);
    G.step(1 / 60);
    P.play(job.effect, { x: job.at[0], y: job.at[1], z: job.at[2], seed: 1 });
    for (let k = 0; k < job.ticks; k += 1) G.step(1 / 60);
    P.arm();
    G.step(0);
    return { capture: P.capture, lit: P.stats().lights };
  };
  const on = shot(true);
  const off = shot(false);
  let gain = 0;
  let brighter = 0;
  const a = on.capture.after;
  const b = off.capture.after;
  for (let i = 0; i < a.length; i += 4) {
    const d = (a[i] + a[i + 1] + a[i + 2] - b[i] - b[i + 1] - b[i + 2]) * 255 / 3;
    gain += d;
    if (d > 2) brighter += 1;
  }
  return { litLights: on.lit, unlitLights: off.lit, meanGain: gain / (a.length / 4), brighterPixels: brighter };
}

/**
 * Warps (2D, Canvas 2D): the shockwave of explosion.blast bends the game's picture. At each moment, the engine's
 * frame against the reference given the same scene image, and against the reference drawn without one (no bend):
 * the engine should match the first and differ from the second where the ripple passes.
 */
export function warpRun(job) {
  const P = window.__openvfxProof;
  const G = window.__GAME__;
  const R = window.OpenVfxRef;
  P.mount({ theme: job.theme, feel: false, sound: false, lights: false });
  G.step(1 / 60);
  const at = P.frameEffect(job.radius);
  const play = { ...at, seed: 1, intensity: 1, rotation: 0 };
  P.play(job.effect, play);
  const rows = [];
  let col = 0;
  const last = Math.max(...job.ticks);
  for (let k = 0; k <= last; k += 1) {
    const want = job.ticks.includes(k);
    if (want) P.arm();
    G.step(1 / 60);
    if (!want) continue;
    const c = P.capture;
    const s = P.stats();
    const refJob = {
      effect: job.effect, theme: job.theme, unit: s.unit, seed: s.seed, density: s.density, reducedMotion: s.reduced,
      yDown: s.yDown, sceneImage: s.sceneImage, play, startTime: P.startTime, times: [...P.times], viewProj: c.viewProj,
      width: c.width, height: c.height, dpr: c.dpr, before: c.before,
    };
    const withScene = R.reference(refJob);
    const without = R.reference({ ...refJob, before: undefined });
    const same = R.compare(c.before, c.after, withScene, c.width, c.height);
    const flat = R.compare(c.before, c.after, without, c.width, c.height);
    rows.push({ tick: k, warps: s.warps, sceneImage: s.sceneImage, mad: same.mad, over16: same.over16, noBendMad: flat.mad, noBendOver16: flat.over16 });
    if (job.sheet) {
      R.sheetCell(job.row, col * 4, 'engine', c.before, c.before, null, c.width, c.height);
      R.sheetCell(job.row, col * 4 + 1, 'engine', c.before, c.after, null, c.width, c.height);
      R.sheetCell(job.row, col * 4 + 2, 'diff', c.before, c.after, without, c.width, c.height);
      R.sheetCell(job.row, col * 4 + 3, 'diff', c.before, c.after, withScene, c.width, c.height);
      col += 1;
    }
  }
  return rows;
}
