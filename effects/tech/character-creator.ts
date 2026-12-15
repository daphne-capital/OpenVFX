import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

/** One drag of the slider and back. 4 s is a whole number of drawings at 12 and 15 a second. */
const PERIOD = 4;
const RELEASE = 0.5;
const ATTACK = 0.4;
/** Where the track and its handle stand, left of the face. */
const TRACK_X = -2.05;
/** Bottom of the track and the brows' resting height, in units. */
const TRACK_Y = -0.9;
const BROW_Y = 0.42;
/** Seconds into the period when the handle reaches the end of the track. */
const TOP = 0.5;

/**
 * How far along the track the handle is, 0 to 1: dragged slowly up, stopping against the end of the track, held there
 * a moment, then eased back down. It is 0 at both ends of the period, so the loop has no jump.
 */
function lift(u: number): number {
  if (u < TOP) return ease.inOut(u / TOP);
  if (u < 0.64) return 1;
  return 1 - ease.inOut((u - 0.64) / 0.36);
}

export default defineEffect({
  id: 'tech.character-creator',
  title: 'Brow slider sweep',
  category: 'tech',
  use: 'A character creator shows a face feature slider being dragged: the handle runs up its metal track while the brows lift into a ridge and the eye sockets darken. Play it beside the face preview and stop it when the player lets go.',
  find: {
    en: ['character creator', 'brow slider', 'face slider', 'character customization', 'customise face', 'slider drag', 'eyebrow height', 'avatar editor'],
    zh: ['捏脸', '眉毛滑块', '角色创建', '角色自定义', '面部调整', '滑块'],
  },
  events: ['ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.3,
  center: [-0.4, 0.25],
  extentMax: 3.2,
  params: {
    browHeight: { default: 0.6, min: 0.2, max: 1, about: 'How far the brows lift when the slider reaches the end of its track, in units.' },
    travel: { default: 2, min: 1.2, max: 3, about: 'Length of the slider track the handle is dragged along, in units.' },
    shadow: { default: 1, min: 0, max: 1.5, about: 'How deep the shading across the eye sockets gets as the brows lift; 0 for none.' },
    arch: { default: 0.7, min: 0.2, max: 1.2, about: 'How strongly the brows curve into a ridge: 0.2 nearly flat, 1.2 a high arch.' },
    thick: { default: 1, min: 0.5, max: 2, about: 'Thickness of the brow ridges.' },
    ticks: { default: 7, min: 3, max: 12, about: 'Number of tick marks along the track. Rounded to a whole number.' },
    handleSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the slider handle.' },
    sparks: { default: 10, min: 0, max: 24, about: 'Sparks thrown when the handle hits the end of the track; 0 for none.' },
  },
  variants: {
    chrome: { about: 'A cold chrome editor: silver-blue track and handle with a pale brow ridge.', colors: ['#cfe3ff', '#5b6f8f', '#7ad7ff', '#ffffff'], params: { ticks: 10, handleSize: 0.9 } },
    heavy: { about: 'A heavy, brooding brow: a thick low ridge with deep dark sockets and a long track.', params: { thick: 1.7, shadow: 1.5, arch: 0.4, travel: 2.8, browHeight: 0.4 } },
    surprised: { about: 'Wide surprise: brows flung high in tall arches with a burst of sparks at the end of the track.', colors: ['#ffd23c', '#c97a00', '#fff2a6'], params: { browHeight: 1, arch: 1.2, sparks: 22, shadow: 0.4, thick: 0.7 } },
    mini: { about: 'A compact slider for a small panel: a short track, few ticks, fine brows.', params: { travel: 1.3, ticks: 4, thick: 0.6, handleSize: 0.7, browHeight: 0.3 }, scale: 0.8 },
    quiet: { about: 'Only the face and its brows: no track, ticks, handle or sparks.', parts: { track: { off: true }, ticks: { off: true }, handle: { off: true }, sparks: { off: true } } },
  },
  source: 'character-creator/brow-slider-sweep',
  build(fx) {
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';
    const T = fx.p.travel;
    const BH = fx.p.browHeight;
    const nTicks = Math.max(2, Math.round(fx.p.ticks));
    const topY = TRACK_Y + T;
    const shut = { size: keys([0, 1], [0.6, 0]) };
    const shutRibbon = { size: keys([0, 1], [0.6, 0]), alpha: keys([0, 1], [0.85, 0]) };
    const handleAt = (u: number): [number, number] => [TRACK_X, TRACK_Y + T * lift(u)];

    // ---- The slider: a metal track, tick marks along it and a round handle that is dragged up and back.
    fx.ribbon({
      name: 'track', path: (s) => [TRACK_X, TRACK_Y + s * T], width: (u) => 0.12 * Math.sqrt(chunk) * (0.85 + 0.3 * lift(u)), color: ['secondary', 'primary', 'secondary'],
      glow: 0.4, segments: 8, close: shutRibbon,
    });
    for (let i = 0; i < nTicks; i++) {
      const y = TRACK_Y + (T * i) / (nTicks - 1);
      const end = i === 0 || i === nTicks - 1;
      const half = end ? 0.24 : 0.15;
      fx.ribbon({
        name: 'ticks', path: (s) => [TRACK_X - half + 2 * half * s, y], width: (u) => 0.05 * chunk * (1 + 1.6 * Math.max(0, 1 - Math.abs(TRACK_Y + T * lift(u) - y) / 0.4)), color: end ? hot : 'primary',
        glow: 0.3, segments: 2, close: shutRibbon,
      });
    }
    // The handle rides the track, with a ring round it that rests on the position it has reached.
    if (flat) {
      fx.shape(solidRing, {
        name: 'handle', pos: handleAt, size: 0.45 * fx.p.handleSize, color: 'primary', color2: hot, glow: 0,
        p: { radius: 0.78, width: 0.2 * Math.sqrt(chunk) }, close: shut,
      });
    } else {
      fx.shape(ring, {
        name: 'handle', pos: handleAt, size: 0.5 * fx.p.handleSize, color: 'primary', color2: hot, glow: 0.8, alpha: 0.9,
        p: { radius: 0.62, width: 0.14, bloom: 0.6 }, close: shut,
      });
    }
    fx.shape(disc, {
      name: 'handle', pos: handleAt, size: 0.3 * fx.p.handleSize, color: 'accent', color2: hot, glow: 0.5, p: { radius: 0.7, bloom: 0.5 }, close: shut,
    });

    // ---- The face: two eyes, the shading across their sockets and two brows that lift with the handle.
    for (const side of [-1, 1]) {
      const ex = side * 0.72;
      fx.shape(disc, {
        name: 'eyes', pos: [ex, -0.1], size: [0.4, 0.27], color: hot, color2: hot, glow: 0.3, p: { radius: 0.72, bloom: 0.3 }, close: shut,
      });
      fx.shape(disc, {
        name: 'eyes', pos: [ex + 0.02 * side, -0.1], size: 0.15, color: 'accent', color2: 'accent', glow: 0.5, p: { radius: 0.75, bloom: 0.3 }, close: shut,
      });
    }
    // The shading: a lens over the top of each socket that deepens as the brow lifts, as the metal track runs out.
    for (const side of [-1, 1]) {
      const shade = (u: number): number => Math.min(1.4, fx.p.shadow * (0.15 + 0.85 * lift(u)));
      fx.shape(disc, {
        name: 'sockets', pos: [side * 0.72, 0.06], size: [(u) => 0.5 * (shade(u) > 0 ? 1 : 0), (u) => 0.05 + 0.2 * shade(u)],
        color: 'secondary', color2: 'secondary', glow: 0.4, alpha: flat ? 1 : 0.85, p: { radius: 0.6, bloom: 0.4 }, close: shut,
      });
    }
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'brow',
        path: (s, u) => {
          const raise = lift(u);
          const x = side * (0.2 + 1.05 * s);
          // The ridge peaks nearer the outer end and arches more as it lifts.
          const bow = fx.p.arch * (0.18 + 0.3 * raise) * Math.sin(Math.PI * Math.min(1, s * 1.15));
          return [x, BROW_Y + BH * raise + bow - 0.08 * s];
        },
        width: (u) => 0.16 * fx.p.thick * Math.sqrt(chunk) * (0.9 + 0.2 * lift(u)),
        taper: (s) => 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, 0.1 + s * 0.95)),
        color: ['secondary', 'primary', 'primary'], glow: 0.5, segments: 18, close: shutRibbon,
      });
    }

    // ---- Sparks thrown from the handle as it hits the end of the track, with a real fall.
    if (fx.p.sparks > 0) {
      fx.sprites({
        name: 'sparks', at: TOP * PERIOD - 0.08, sprite: 'spark', count: fx.p.sparks * n, emit: 0.1, life: [0.25, 0.45],
        from: { shape: 'point', at: [TRACK_X, topY] }, dir: Math.PI / 2, spread: 2.2, speed: [1.5, 3.4], drag: 2, gravity: 4,
        size: [0.04, 0.07], aspect: [2, 4], sizeOver: fade(0.1, 0.5), alphaOver: pix ? undefined : fade(0.1, 0.5), color: ['core', 'accent', 'primary'], glow: 1,
        close: { size: keys([0, 1], [0.35, 0]) },
      });
    }
    fx.shape(glow, {
      name: 'handle', pos: handleAt, size: 0.9 * fx.p.handleSize, color: 'accent', color2: hot, glow: 1, alpha: (u) => (flat ? 0 : 0.3 * bump(0.5)(u) * 0 + 0.22),
      p: { power: 1.6 }, close: shut,
    });
    fx.sound('charge', { volume: 0.35 });
    fx.sound('pop', { at: TOP * PERIOD, volume: 0.3 });
  },
});
