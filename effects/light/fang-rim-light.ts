import { defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { fangBody, fangRim } from '../../shapes/light-fang-rim-light.ts';

type Params =
  | 'fangLength'
  | 'fangGap'
  | 'girth'
  | 'curve'
  | 'rimThin'
  | 'flare'
  | 'litSide'
  | 'breath'
  | 'glintRate';

// Two seconds: whole steps in toon (30 at 15 fps) and pixel (24 at 12 fps), so loops never stutter.
const PERIOD = 2;
const OPEN = 0.3;
const RELEASE = 0.5;

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const size = 1.05 * k;
  const gap = fx.p.fangGap;
  const shapeP = { sep: gap, len: fx.p.fangLength, girth: fx.p.girth, curve: fx.p.curve };
  const breathe = pulse(1);
  const breath = fx.p.breath;
  const intro = (u: number): number => 0.3 + 0.7 * ease.outCubic(u);
  // The light rises and falls along the edge once per period; calm holds it a third of the way down.
  const sweep = (u: number): number => (calm ? 0.2 : u);
  const level = (u: number): number => (calm ? 0.85 : 1 - breath * (0.5 - 0.5 * breathe(u)));
  const shut = { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.48, 0]) };

  // 1. The fangs themselves (a prop): dark enamel with a faint sheen toward the tips.
  fx.shape(fangBody, {
    name: 'fangs', glow: 0, loop: false, dur: OPEN,
    pos: [0, 0], size: (u) => size * intro(u),
    color: 'secondary', color2: 'accent',
    p: shapeP,
    close: shut,
  });
  fx.shape(fangBody, {
    name: 'fangs', glow: 0, at: OPEN,
    pos: [0, 0], size,
    color: 'secondary', color2: 'accent',
    p: shapeP,
    close: shut,
  });

  // 2. The thin rim light along the lit edge, with a glint that rises and falls along it.
  const rimP = { ...shapeP, thin: fx.p.rimThin, lit: fx.p.litSide, flare: fx.p.flare };
  fx.shape(fangRim, {
    name: 'rimLine', loop: false, dur: OPEN,
    pos: [0, 0], size: (u) => size * intro(u),
    color: 'primary', color2: 'accent', color3: hot('rimLine'),
    glow: soft ? 0.9 : 0.15,
    p: { ...rimP, phase: 0, glow: soft ? 0.9 : 0 },
    close: shut,
  });
  fx.shape(fangRim, {
    name: 'rimLine', at: OPEN,
    pos: [0, 0], size,
    color: 'primary', color2: 'accent', color3: hot('rimLine'),
    glow: soft ? 0.95 : 0.18,
    alpha: level,
    p: { ...rimP, phase: sweep, glow: soft ? 0.95 : 0 },
    close: shut,
  });

  // 3. Tiny sparkles shed at the tips (life 1 s divides the 2 s period).
  const topY = 0.62 * size;
  const tipY = (0.62 - (0.55 + 0.75 * fx.p.fangLength)) * size;
  if (fx.p.glintRate > 0) {
    fx.sprites({
      name: 'tipGlints', sprite: 'flare', at: OPEN * 0.6,
      rate: fx.p.glintRate * n, life: [0.4, 1.0],
      from: { shape: 'box', w: (gap * 2 + 0.2) * size, h: 0.2 * size, at: [0, tipY + 0.08 * size] },
      dir: Math.PI / 2, spread: 1.2,
      speed: [0.05 * k, 0.2 * k],
      gravity: 0.3 * k, drag: 1.2,
      size: [0.07 * k, 0.13 * k],
      sizeOver: pix ? keys([0, 0.5], [0.25, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.2], [0.22, 1], [0.74, 0.76], [1, 0]),
      alphaOver: flat ? undefined : fade(0.12, 0.34),
      spin: calm ? 0 : [-1.2, 1.2],
      color: [hot('tipGlints'), 'accent', 'primary'],
      glow: soft ? 1 : 0.22,
      close: { size: keys([0, 1], [0.34, 0]) },
    });
    // Faint warm motes drifting up off the gum line.
    fx.sprites({
      name: 'gumMotes', sprite: 'mote', at: OPEN * 0.6,
      rate: fx.p.glintRate * 0.5 * n, life: [0.5, 1.0],
      from: { shape: 'line', from: [-gap * size, topY], to: [gap * size, topY] },
      dir: Math.PI / 2, spread: 0.7,
      speed: [0.1 * k, 0.3 * k],
      gravity: -0.5 * k, drag: 0.9,
      size: [0.04 * k, 0.07 * k],
      sizeOver: keys([0, 0.3], [0.25, 1], [0.75, 0.8], [1, 0]),
      alphaOver: flat ? undefined : fade(0.15, 0.35),
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.8 : 0.15,
      close: { size: keys([0, 1], [0.34, 0]) },
    });
  }

  fx.sound('sparkle', { at: 0.05, pitch: 1.1, volume: 0.3 });
  fx.sound('whoosh', { when: 'stop', pitch: 1.0, volume: 0.3 });
}

export default defineEffect({
  id: 'light.fang-rim-light',
  title: 'Thin Rim Light on Fangs',
  category: 'light',
  kind: 'rim',
  objects: ['fangs'],
  use: 'A thin hairline of rim light traces the edge of a pair of curved fangs while a brighter glint rises and falls along it, with tip sparkles. Place it on a mouth or beast close-up and stop it when the light fades.',
  find: {
    en: [
      'thin rim light on fangs',
      'rim light fangs',
      'fang edge glow',
      'glinting fangs',
      'vampire fangs light',
      'sharp teeth rim light',
      'thin rim light rising falling',
      'fang highlight',
      'edge light on teeth',
    ],
    zh: ['尖牙细边缘光', '獠牙轮廓光', '獠牙高光', '尖牙边缘闪光', '吸血鬼獠牙微光'],
  },
  events: ['ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.3,
  release: RELEASE,
  center: [0, 0],
  extent: 1.1,
  extentMax: 1.5,
  params: {
    fangLength: { default: 0.7, min: 0.25, max: 1.2, about: 'How long the fangs hang from the gum line.' },
    fangGap: { default: 0.42, min: 0.2, max: 0.7, about: 'Distance of each fang from the centre line.' },
    girth: { default: 1.0, min: 0.5, max: 1.8, about: 'How thick the fangs are at the root.' },
    curve: { default: 0.8, min: 0, max: 1.6, about: 'How far the fangs curve inward toward their tips; 0 for straight.' },
    rimThin: { default: 1.0, min: 0.4, max: 3.0, about: 'Thickness of the hairline rim light along the edge.' },
    flare: { default: 0.8, min: 0, max: 1.6, about: 'Strength and width of the bright glint travelling along the rim; 0 for an even line.' },
    litSide: { default: 0, min: -1, max: 1, about: 'Which edge faces the light: 1 outer edges, -1 inner edges, 0 both.' },
    breath: { default: 0.45, min: 0, max: 0.9, about: 'How far the rim light dims and brightens as it rises and falls; 0 for steady.' },
    glintRate: { default: 12, min: 0, max: 30, about: 'Tip sparkles and gum motes per second; 0 for none.' },
  },
  variants: {
    risingFalling: {
      about: 'A very thin rim light that swells up the fang and falls away again in a slow rise and fall.',
      speed: 0.6,
      params: { rimThin: 0.5, flare: 1.4, breath: 0.85, glintRate: 6 },
    },
    vampireBite: {
      about: 'Long blood-red fangs with a crimson rim and a hot white glint on the outer edges.',
      colors: ['#ff3a3a', '#2a0a14', '#fff0e0'],
      params: { fangLength: 1.1, girth: 1.2, curve: 1.2, litSide: 1, glintRate: 18 },
      pitch: 0.85,
    },
    frostTusks: {
      about: 'Short wide icy fangs wearing a cold cyan hairline with an even calm shine.',
      colors: ['#58d8ff', '#102a44', '#e8fbff'],
      params: { fangLength: 0.55, girth: 1.4, curve: 0.2, rimThin: 2.0, flare: 0.5, breath: 0.15, glintRate: 14 },
      glow: 1.3,
      speed: 0.8,
    },
    wolfSnarl: {
      about: 'Wide-set golden fangs under a thicker rim light, brisk and snarling.',
      colors: ['#ffb43a', '#2b1a0c', '#fff4c0'],
      params: { fangGap: 0.62, rimThin: 2.0, curve: 1.0, litSide: -1, glintRate: 22 },
      speed: 1.3,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
