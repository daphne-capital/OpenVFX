import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Param = 'width' | 'curl' | 'notes' | 'length' | 'sweep' | 'linger' | 'glints' | 'sway';

const TAU = Math.PI * 2;
const UP = Math.PI / 2;
/** One hummed phrase. 2 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 2;
/** Seconds the tail takes to close up on the head once the phrase is over. */
const CLOSE = 0.5;
/** Seconds the ending takes after stop(): the ribbon narrows shut. */
const RELEASE = 0.4;
const SHUT = { size: keys([0, 1], [0.7, 0]) };
const SHUT_BAND = { size: keys([0, 1], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) };

function phrase(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const notes = Math.round(fx.p.notes);
  const L = fx.p.length;
  const curl = fx.p.curl;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const sweepT = fx.p.sweep * (calm ? 1.2 : 1);
  const linger = fx.p.linger;
  // The loops are a stretched cycloid: its loop radius is `curl` times the step it takes per radian, so below 1 the
  // ribbon only waves and above 1 each note ties a loop that crosses itself.
  const R = L / (TAU * notes);
  const D = curl * R;
  const sway = fx.p.sway;
  const w = fx.p.width;

  /** The ribbon at place s (0 tail end .. 1 head end) over the layer's time u: loops at the middle of each note. */
  const path = (s: number, u: number): [number, number] => {
    const th = TAU * notes * s - Math.PI;
    const x = R * (th - (Math.PI * notes - Math.PI)) - D * Math.sin(th);
    const y = D * Math.cos(th) + sway * Math.sin(TAU * (1.3 * s - u));
    return [x, y];
  };
  // Each note thickens the band where its loop turns and thins it between, so the width bends with the notes; the
  // two ends close to a point.
  const taper = (s: number): number => {
    const note = Math.sin(Math.PI * ((notes * s) % 1)) ** 2;
    return (0.35 + 0.65 * note) * Math.sin(Math.PI * s) ** 0.5;
  };
  // The head sings across the stage in `sweep` seconds; the tail waits `linger` seconds past the phrase and then
  // closes up on the head, so the ribbon is empty at both ends of the period and the loop joins up.
  const head = (u: number): number => ease.out(Math.min(1, (u * PERIOD) / sweepT));
  const t1 = sweepT * 0.6 + linger;
  const tail = (u: number): number => ease.in(Math.min(1, Math.max(0, (u * PERIOD - t1) / CLOSE)));

  // The glow the ribbon casts: wider and fainter in soft light, a solid inked border in flat themes.
  fx.ribbon({
    name: 'halo', path, head, tail, taper, width: soft ? 2.3 * w : 1.5 * w + 0.05, color: 'secondary',
    alpha: soft ? 0.28 : 1, glow: 1, segments: 90, close: SHUT_BAND,
  });
  // The phrase itself: tail to head, secondary through the main colour to the accent.
  fx.ribbon({
    name: 'ribbon', path, head, tail, taper, width: w, color: ['secondary', 'primary', 'accent'], alpha: 1, glow: 0.8, segments: 90, close: SHUT_BAND,
  });

  // Each note catches the light as the head ties its loop: a glint where the loop turns and motes that drift up from
  // it. Placed where the loop is drawn and timed to when the head reaches it; a loop's own life stays under a second
  // so the stream closes with the period.
  const per = fx.p.glints;
  for (let k = 0; k < notes; k++) {
    const s = (k + 0.5) / notes;
    // The time the head passes place s: ease.out inverted by search, so the glint is never drawn ahead of the ribbon.
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (ease.out(mid) < s) lo = mid;
      else hi = mid;
    }
    const at = Math.min(PERIOD - 0.7, hi * sweepT + 0.02);
    const [x, y] = path(s, at / PERIOD);
    if (per >= 1) {
      fx.sprites({
        name: 'glints', sprite: 'flare', at, count: Math.max(1, Math.round(per * 0.5)) * n, emit: 0.1, life: [0.2, 0.4],
        from: { shape: 'disc', r: 0.2 + D, at: [x, y] }, speed: [0.2, 0.8], drag: 2,
        size: [0.1, 0.17], sizeOver: keys([0, 0.3], [0.25, 1], [0.6, 0.8], [1, 0]), rot: [0, TAU],
        color: ['core', 'accent', 'primary'], glow: 1, close: SHUT,
      });
      fx.sprites({
        name: 'notes', sprite: 'mote', at: at + 0.05, count: Math.max(1, Math.round(per * 0.8)) * n, emit: 0.2, life: [0.5, 0.9],
        from: { shape: 'disc', r: 0.15 + 0.5 * D, at: [x, y] }, dir: UP, spread: 1, speed: [0.5, 1.3], gravity: -0.4, drag: 0.8,
        size: [0.05, 0.1], sizeOver: bump(0.25), alphaOver: pix ? undefined : fade(0.1, 0.5), wobble: { amp: 0.08, freq: 1.2 },
        color: ['secondary', 'primary', 'accent', 'core'], glow: 1, close: SHUT,
      });
    }
  }

  fx.light({ name: 'light', pos: [0, 0], color: 'primary', radius: 2 + 0.4 * L, intensity: keys([0, 0], [0.25, 0.6], [0.7, 0.4], [1, 0]), close: { alpha: keys([0, 1], [1, 0]) } });
  fx.sound('sweep', { volume: 0.4 });
}

export default defineEffect({
  id: 'arcane.bardic',
  title: 'Hummed phrase',
  category: 'arcane',
  kind: 'trail',
  objects: [],
  use: 'A bard hums or sings a phrase and it draws itself as a glowing ribbon across the stage, tying a loop for each note. Play it on the singer and let it run while they sing.',
  find: {
    en: ['song', 'melody', 'hum', 'bard', 'music ribbon', 'sound wave', 'singing', 'notes', 'musical magic', 'chant'],
    zh: ['歌声', '旋律', '哼唱', '吟游诗人', '音符', '音乐魔法', '丝带'],
  },
  events: ['buff.luck', 'buff.speed'],
  source: 'bardic/hummed-phrase-loop',
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.2,
  // With the longest phrase (8 units), the widest ribbon and the deepest loops and sway the ribbon reaches 4.3.
  extentMax: 4.4,
  params: {
    width: { default: 0.3, min: 0.1, max: 0.5, about: 'Thickness of the ribbon where a note swells it.' },
    curl: { default: 1.5, min: 0.5, max: 2.4, about: 'How far each note bends the ribbon: under 1 it only waves, above 1 each note ties a loop that crosses itself.' },
    notes: { default: 3, min: 2, max: 8, about: 'How many notes the phrase has, one loop each. Rounded to a whole number.' },
    length: { default: 5, min: 2.5, max: 8, about: 'How far across the stage the phrase reaches, in units.' },
    sweep: { default: 0.8, min: 0.5, max: 1.1, about: 'Seconds the ribbon takes to draw itself across.' },
    linger: { default: 0.5, min: 0.1, max: 0.7, about: 'Seconds the finished ribbon glows before it draws itself in again.' },
    glints: { default: 6, min: 0, max: 12, about: 'How brightly each loop catches the light, as glints and drifting motes; 0 for none.' },
    sway: { default: 0.35, min: 0, max: 0.9, about: 'How far the whole ribbon rises and dips along its length; 0 for flat.' },
  },
  variants: {
    lullaby: {
      about: 'A slow lullaby: a long soft ribbon that lingers, with wide gentle loops in pale blue.',
      colors: ['#9ad7ff', '#6b8cff', '#e6f2ff', '#ffffff'], speed: 0.8, params: { curl: 1.2, linger: 0.7, sway: 0.6, notes: 3, glints: 3 },
    },
    jig: {
      about: 'A quick jig: a dense line of tight, bright loops in gold and pink.',
      colors: ['#ffc93c', '#ff5aa8', '#fff1b0', '#ffffff'], params: { notes: 8, curl: 2, width: 0.16, sweep: 0.5, length: 6 },
    },
    dirge: {
      about: 'A dirge: a thick, low violet ribbon with two heavy loops and no glints.',
      colors: ['#7a3dff', '#3b1a8a', '#d6b8ff'], params: { notes: 2, width: 0.46, curl: 1.8, sway: 0.1, length: 4 }, parts: { glints: { off: true } },
    },
    wind: {
      about: 'A plain breeze: a long, thin ribbon that only waves, with no loops.',
      colors: ['#7dffc8', '#1fbf86', '#e6fff4'], params: { curl: 0.5, width: 0.2, length: 7, notes: 5, sway: 0.8 },
    },
    spineWave: {
      about: 'A vertical looping light wave in warm gold and pearl that glides smoothly upward as if along a back.',
      colors: ['#ffe082', '#ff9b54', '#fff7d6', '#ffffff'],
      speed: 0.85,
      glow: 1.7,
      params: { notes: 4, curl: 1.75, width: 0.28, length: 5.5, sweep: 0.9, linger: 0.5, sway: 0.45, glints: 0 },
      parts: {
        halo: { rotation: 1.5708 },
        ribbon: { rotation: 1.5708 },
      },
    },
    pitchMist: {
      about: 'A pale curl of mist rises and dips with each sung note, leaving wisps drifting above it.',
      colors: ['#b3cdd8', '#98bfcc', '#d1dce7', '#e0edf2'],
      edge: 1, glow: 0.18, speed: 0.74,
      params: { notes: 3, curl: 2.1, width: 0.38, length: 6, sweep: 1.1, linger: 0.45, sway: 0.8, glints: 8 },
      parts: {
        ribbon: { off: true }, glints: { off: true }, light: { off: true },
        notes: { size: 6.5, colors: ['#253843', '#1c2a35', '#2a3c48', '#17222e'], glow: 0 },
      },
    },
    twinTrails: {
      about: 'Two bright glowing trails in amber gold and electric cyan that weave and loop together across the air.',
      colors: ['#ff9c3b', '#ff5e2b', '#ffe699', '#ffffff'],
      edge: 0.2,
      glow: 1.8,
      params: { notes: 4, curl: 1.8, width: 0.22, length: 5.6, sweep: 0.72, linger: 0.32, sway: 0.4, glints: 3 },
      parts: {
        halo: {
          colors: ['#2ee8ff', '#1cd4ff', '#c8fbff'],
          size: 0.62,
          glow: 1.8,
          delay: 0.14,
          offset: [0.15, -0.22],
          stretch: [1, 1.18],
        },
      },
    },
  },
  build(fx) {
    phrase(fx, false);
  },
  reduced(fx) {
    phrase(fx, true);
  },
});
