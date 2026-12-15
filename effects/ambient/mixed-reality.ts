import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { cupShadow, holoCup, holoTea, tableAnchor, windowLight } from '../../shapes/ambient-hologram.ts';

type Params =
  | 'cupSize' | 'lightAngle' | 'swing' | 'reach' | 'tilt' | 'table' | 'shadowDark' | 'beam' | 'grain' | 'scan'
  | 'steam' | 'flicker';

// The table's box in the ground shapes' own coordinates (-1..1): half-width, near edge, far edge.
const TX = 0.9;
const NY = 0.7;
const FY = 0.55;
// Seconds the hologram takes to build itself before the standing cup takes over.
const OPEN = 0.4;
const DEG = Math.PI / 180;

/** Both versions share one builder; `calm` is the reduced-motion one: no flicker and no drifting steam. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const solid = flat ? 1 : 0;
  // The cup: `S` is half the cup's quad in units; its saucer sits half a cup below the quad's middle.
  const S = 0.8 * fx.p.cupSize;
  const lift = 0.72 * S;
  const tableQuad = fx.p.table / TX;
  const tilt = fx.p.tilt * DEG;
  const flick = calm ? 0 : fx.p.flicker;
  const grain = fx.p.grain;
  const rb = (0.55 * S) / tableQuad;

  // The light's direction drifts across the period; the shadow points along it and the window's light leans with it.
  const angle = (u: number): number => (fx.p.lightAngle + fx.p.swing * (u - 0.5)) * DEG;
  const slide = (u: number): number => {
    const hw = 0.55 * fx.p.beam;
    const reach = TX + hw + 0.4;
    return -reach + 2 * reach * u;
  };
  // The shadow grows from a stub to a long streak while the light crosses the cup, and is cut off at the far edge.
  const shadowLen = (u: number): number => {
    const t = Math.min(1, Math.max(0, (u - 0.3) / 0.4));
    return (0.9 + 1.5 * ease.inOut(t)) * fx.p.reach * fx.p.cupSize;
  };
  const table = { tx: TX, ny: NY, fy: FY, solid };
  // How a standing part leaves: its own strength falls to nothing, and the layer then fades (soft styles) or shrinks
  // away in the last quarter (flat ones, which cannot fade), so nothing is left drawn at the end.
  const leave = (p: Record<string, (u: number) => number>) => ({
    p, ...(flat ? { size: keys([0, 1], [0.75, 1], [0.9, 0]) } : { alpha: ramp(1, 0.0) }),
  });
  const out = leave({ amt: keys([0, 1], [0.7, 0]) });

  // ---- Pinned: a ring pulses out of the cup's base onto the table the moment it lands.
  if (flat) {
    fx.shape(solidRing, {
      name: 'anchor', space: 'ground', loop: false, dur: 0.4, size: 0.9 * S, rot: tilt, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.3, 1, ease.outCubic), width: ramp(0.16, 0.02, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'anchor', space: 'ground', loop: false, dur: 0.5, size: 1.1 * S, rot: tilt, color: 'primary', color2: 'core', glow: 0.8,
      alpha: fall(0.2, ease.out), p: { radius: ramp(0.2, 0.95, ease.outCubic), width: ramp(0.18, 0.03, ease.outCubic) },
    });
  }
  // The tracking marks the room scan leaves on the table stay as long as the cup does.
  fx.shape(tableAnchor, {
    name: 'anchor', space: 'ground', size: tableQuad, rot: tilt, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.5,
    close: out,
    p: { ...table, ring: (0.62 * S) / tableQuad, turns: calm ? 0 : 1, amt: 1 },
  });

  // ---- The window's light slides over the wood, and the cup's shadow stretches along the grain and slips off.
  fx.shape(windowLight, {
    name: 'light', space: 'ground', size: tableQuad, rot: tilt, color: 'accent', color2: 'core', color3: 'secondary', glow: 0.6,
    close: out,
    p: {
      ...table, hw: 0.55 * fx.p.beam, hh: 0.42 * fx.p.beam, grain, amt: 1,
      cx: slide, lean: (u) => 0.6 * Math.cos(angle(u)),
    },
  });
  fx.shape(cupShadow, {
    name: 'shadow', space: 'ground', size: tableQuad, rot: tilt, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
    close: out,
    p: {
      ...table, rb, grain, ang: angle, len: (u) => shadowLen(u) / tableQuad,
      amt: (u) => fx.p.shadowDark * keys([0, 0], [0.3, 0], [0.38, 1], [0.62, 1], [0.7, 0])(u),
    },
  });

  // ---- The hologram: it scans itself into being from the saucer up, then stands, scanlines crawling, with the tea
  // rippling. Over the release it scans itself away again, top down.
  fx.shape(holoCup, {
    name: 'cup', loop: false, dur: OPEN + 0.05, pos: [0, lift], size: 1.3 * S, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.5,
    p: { scan: fx.p.scan, flick: 0, solid, reveal: ramp(0, 1, ease.outCubic) },
  });
  fx.shape(holoCup, {
    name: 'cup', at: OPEN, pos: [0, lift], size: 1.3 * S, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.5,
    close: leave({ reveal: keys([0, 1], [0.7, 0]) }),
    p: { scan: fx.p.scan, flick, solid, reveal: 1 },
  });
  fx.shape(holoTea, {
    name: 'tea', at: OPEN, pos: [0, lift], size: 1.3 * S, color: 'accent', color2: 'core', glow: 0.6,
    close: { size: keys([0, 1], [0.2, 0]) },
    p: { ripples: 3, solid },
  });

  // ---- Wisps of hologram steam rise off the tea and drift.
  fx.sprites({
    name: 'steam', at: OPEN, sprite: 'mote', rate: fx.p.steam * fx.intensity, life: [1, 1.5], from: { shape: 'disc', r: 0.35 * S, at: [0, 1.1 * S] },
    dir: Math.PI / 2, spread: 0.5, speed: [0.1, 0.3], gravity: -0.35, drag: 0.5, size: [0.05 * S / 0.8, 0.1 * S / 0.8],
    sizeOver: fade(0.15, 0.5), alphaOver: fade(0.2, 0.5), wobble: calm ? undefined : { amp: 0.12, freq: 2 },
    color: ['accent', 'core'], glow: 1, close: { size: fall(0.3, ease.in) },
  });

  fx.sound('sparkle', { volume: 0.5 });
  fx.sound('sweep', { when: 'stop', volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.mixed-reality',
  title: 'Pinned hologram cup',
  category: 'ambient',
  use: 'A virtual object pinned to a real table in an AR view: it scans in, stays put and is lit by a sliding window light, its shadow slipping off the far edge.',
  find: {
    en: [
      'augmented reality', 'mixed reality', 'hologram', 'ar anchor', 'pinned object', 'virtual object on table',
      'window light shadow', 'tabletop ar', 'hologram cup',
    ],
    zh: ['增强现实', '混合现实', '全息', '桌面锚点', '全息杯子', '窗光阴影'],
  },
  events: ['ui.target', 'objective'],
  timing: 'sustained',
  duration: 6,
  release: 0.6,
  attack: 0.1,
  extent: 2.3,
  extentMax: 3.6,
  source: 'mixed-reality/pinned-cup-shadow',
  params: {
    cupSize: { default: 1, min: 0.6, max: 1.5, about: 'Size of the hologram cup; 1 is about a character wide.' },
    lightAngle: { default: 62, min: 25, max: 110, about: 'Direction the window light travels, in degrees from the right; the shadow lies along it.' },
    swing: { default: 28, min: 0, max: 60, about: 'Degrees the light turns while it crosses; 0 holds one direction.' },
    reach: { default: 1, min: 0.5, max: 1.8, about: 'Length of the shadow: 0.5 a short stub, 1.8 a long streak.' },
    tilt: { default: 0, min: -20, max: 20, about: 'Degrees the table plane is turned: the light, shadow and tracking marks turn with it.' },
    table: { default: 1.9, min: 1.4, max: 2.6, about: 'Half the width of the table the cup stands on, in units; the shadow is cut off at its edge.' },
    shadowDark: { default: 1, min: 0.3, max: 1, about: 'How dark the cup\'s shadow is.' },
    beam: { default: 1, min: 0.6, max: 1.5, about: 'Size of the window light on the table.' },
    grain: { default: 1, min: 0, max: 1.5, about: 'How strongly the oak grain streaks show through the light and shadow; 0 for none.' },
    scan: { default: 14, min: 6, max: 26, about: 'Scanlines across the hologram: 6 broad bands, 26 a fine mesh.' },
    steam: { default: 3, min: 0, max: 8, about: 'Wisps of hologram steam rising off the tea each second; 0 for none.' },
    flicker: { default: 0.5, min: 0, max: 1, about: 'How much the hologram flickers and slides sideways in glitch slices; 0 holds it steady.' },
  },
  variants: {
    toxic: {
      about: 'A sickly green hologram with a fine mesh and a glitching flicker, for a corrupted or hacked object.',
      colors: ['#7cff4a', '#1fb86a', '#eaff9a'], params: { scan: 24, flicker: 1, steam: 6 },
    },
    dusk: {
      about: 'Low evening sun: a warm light with a long shadow that swings wide, for a sunset scene.',
      colors: ['#ff9a4a', '#ff4d6d', '#ffe3b0'], params: { lightAngle: 35, swing: 50, reach: 1.7, beam: 1.4 },
    },
    mini: {
      about: 'A small cup on a small table, with a faint shadow and little steam, for a desk toy.',
      params: { cupSize: 0.6, table: 1.4, shadowDark: 0.5, steam: 1 },
    },
    tilted: {
      about: 'The table is propped up at an angle and the light turns steeply, for a view from a moving headset.',
      params: { tilt: 16, swing: 55, flicker: 0.1 },
    },
    ghost: {
      about: 'Only the hologram, with no window light or shadow, glitching hard, for a plain placement preview.',
      params: { flicker: 1, scan: 20 }, parts: { light: { off: true }, shadow: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
