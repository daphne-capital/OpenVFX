import { bump, clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Particle, Role, Vec2 } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { chisel, lightShaft, slateSlab } from '../../shapes/light-slate.ts';

/** Whole play, in seconds. */
const D = 1.9;
/** The chisel strikes here, and the crack runs from the strike for CRACK seconds. */
const STRIKE = 0.14;
const CRACK = 0.3;
/** The sheet starts to part from the block here, and takes PART seconds to come to rest. */
const PART_AT = 0.42;
const PART = 0.7;
/** Half the length of the beam of light, in units, and where its middle is. */
const BEAM_HALF = 2.3;
const BEAM_AT: Vec2 = [0.3, 0.5];

type Param = 'width' | 'sheet' | 'splitAngle' | 'parting' | 'dust' | 'chips' | 'beam' | 'lightAngle';

export default defineEffect({
  id: 'light.welsh',
  title: 'Splitting slate',
  category: 'light',
  kind: 'debris',
  objects: ['block', 'sheet', 'chisel'],
  use: 'A stonemason splits a block of slate along its grain: a mining or crafting hit, a quarry cutscene, a rock that gives way. Play it on the middle of the block; it parts into a thin sheet and pale dust drifts through a shaft of light.',
  find: {
    en: ['splitting slate', 'slate', 'chisel', 'stone split', 'quarry', 'cleave', 'rock cracking', 'dust in a light beam', 'stonemason', 'mining'],
    zh: ['劈开石板', '板岩', '凿子', '采石', '石头裂开', '光束中的尘埃'],
  },
  events: ['break.stone', 'hit.light'],
  timing: 'once',
  duration: D,
  extent: 3.2,
  extentMax: 5.4,
  source: 'welsh/splitting-slate',
  params: {
    width: { default: 2.4, min: 1.4, max: 3.6, about: 'Length of the block along its grain, in units; its height follows.' },
    sheet: { default: 0.3, min: 0.12, max: 0.7, about: 'Thickness of the sheet that splits off the top of the block, in units: thin as a roof tile or thick as a flagstone.' },
    splitAngle: { default: 0.14, min: -0.5, max: 0.5, about: 'Angle the grain and the split run at, in radians: 0 is level, positive rises to the right, negative falls.' },
    parting: { default: 1, min: 0.4, max: 2, about: 'How far the sheet slides, lifts and tilts away from the block, as a share of the usual distance.' },
    dust: { default: 36, min: 0, max: 80, about: 'How many motes of pale dust drift out of the split; 0 for none.' },
    chips: { default: 12, min: 2, max: 32, about: 'How many chips of stone fly off along the crack, and sparks at the strike.' },
    beam: { default: 0.55, min: 0.25, max: 1.1, about: 'Half the width of the shaft of light, in units; the dust shows brightest inside it.' },
    lightAngle: { default: -0.75, min: -1.3, max: -0.3, about: 'Slope of the shaft of light in radians; more negative is steeper, falling to the right.' },
  },
  variants: {
    flagstone: {
      about: 'A thick flagstone split from a heavy block: a long slab, a broad sheet and a slow, heavy parting.',
      scale: 1.2, speed: 0.8, params: { width: 3.2, sheet: 0.6, parting: 0.7, chips: 22 },
    },
    roofTile: {
      about: 'A fine roof tile split off a small block: a thin sheet that flies far, with little dust.',
      colors: ['#7f9bb0', '#c9dbe8', '#ffffff'], params: { width: 1.8, sheet: 0.13, parting: 1.8, dust: 8, chips: 5 },
    },
    gold: {
      about: 'A seam of gold in the rock: warm stone cracking open in a late, golden shaft of light.',
      colors: { primary: '#ffb300', secondary: '#b7701a', accent: '#ffe27a', core: '#fff4c4' },
      params: { dust: 46, beam: 0.9, lightAngle: -0.45 },
    },
    soilCut: {
      about: 'A cut cracks through dark topsoil above bands of clay, scattering crumbs and dust.',
      colors: { primary: '#92512f', secondary: '#a45c35', accent: '#e29b55', core: '#edbb7a' },
      glow: 0, scale: 1.2, params: { width: 3.2, sheet: 0.68, splitAngle: 0, parting: 0.44, dust: 60, chips: 28, beam: 1 },
      parts: {
        block: { colors: ['#974623', '#ad5c2e', '#d68f4a', '#ecb777'] },
        sheet: { colors: ['#513321', '#4e2d1e', '#896043', '#ac724c'] },
        chisel: { colors: ['#53545b', '#93938e', '#c2c1b3'] },
        shaft: { off: true }, tap: { off: true },
      },
    },
    underlitSlate: {
      about: 'Amber light from a fissure catches the underside of a layered slate ledge.',
      colors: { primary: '#ff680e', secondary: '#343348', accent: '#ffad4d', core: '#fff2a0' },
      scale: 1.55, speed: 0.72, glow: 1.4,
      params: { width: 2.8, sheet: 0.7, splitAngle: -0.09, parting: 0.4, dust: 14, beam: 1 },
      parts: {
        sheet: { colors: ['#413142', '#29273b', '#ffc68e', '#ffbc63'] },
        block: { colors: ['#ee5309', '#783321', '#ffb144', '#ffe58c'] },
        crack: { size: 1.35 },
        shaft: { off: true }, chisel: { off: true }, tap: { off: true }, chips: { off: true },
      },
    },
    quake: {
      about: 'A violent split: a steep angle, a wide scatter of chips and a cloud of dust, with no chisel.',
      params: { splitAngle: -0.4, chips: 30, dust: 64, parting: 1.5 }, parts: { chisel: { off: true } }, shake: 1.5,
    },
  },
  build(fx) {
    const n = fx.intensity;
    const a = fx.p.splitAngle;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const hw = fx.p.width / 2;
    const bodyH = 0.34 * fx.p.width;
    const t = fx.p.sheet;
    const part = fx.p.parting;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    // The block is centred on the effect's origin: its split line sits this far above the middle of its height.
    const cy = (t - bodyH) / 2;
    /** A point in the block's own frame (x along the grain, y across it, 0 on the split line) in the effect's frame. */
    const at = (lx: number, ly: number): Vec2 => {
      const y = ly - cy;
      return [lx * ca - y * sa, lx * sa + y * ca];
    };
    const ph = fx.rand.range(0, 6.28);
    const ph2 = fx.rand.range(0, 6.28);

    // Slate is a grey stone unless the game gives it colours of its own, when the stone takes the second colour.
    const stone = (part2: string): Role => (fx.recoloured(part2) ? 'secondary' : 'dark');
    const layersC = (part2: string): Role => (fx.recoloured(part2) ? 'accent' : 'light');
    const faceC: Role = 'core';

    // The beam of light: fixed in the world, whatever angle the block lies at.
    const bAng = fx.p.lightAngle;
    const bw = fx.p.beam;
    const bc = Math.cos(bAng);
    const bs = Math.sin(bAng);
    /** 1 on the axis of the beam, fading to 0 at its edge. */
    const inBeam = (x: number, y: number): number => {
      const across = Math.abs((x - BEAM_AT[0]) * -bs + (y - BEAM_AT[1]) * bc);
      return 1 - ease.smooth(clamp01((across - 0.5 * bw) / (0.7 * bw)));
    };

    // ---- the shaft of light, fixed behind the dust
    fx.shape(lightShaft, {
      name: 'shaft', at: 0.18, dur: 1.55, pos: BEAM_AT, rot: bAng, size: [BEAM_HALF, bw], color: 'core', color2: 'accent', color3: 'primary',
      alpha: keys([0, 0], [0.22, 0.9], [0.78, 0.9], [1, 0]), glow: 0.9, p: { rays: 3, gap: 0.55 },
    });
    fx.light({ name: 'shaft', at: 0.18, dur: 1.55, pos: BEAM_AT, color: 'core', radius: 4, intensity: keys([0, 0], [0.25, 0.8], [0.75, 0.8], [1, 0]) });

    // ---- the block: a body below the split line and a thin sheet above it, which parts from the body
    const slabSize = (halfH: number): Vec2 => [hw + 0.14, halfH + 0.14];
    const slabAlpha = keys([0, 0], [0.05, 1], [0.72, 1], [0.93, 0]);
    const slabEnd = keys([0, 1], [0.72, 1], [1, 0.9]);
    const body = {
      hw, hh: bodyH / 2, cut: 1, rough: 0.05, layers: 6,
    };
    fx.shape(slateSlab, {
      name: 'block', dur: D, pos: at(0, -bodyH / 2), rot: a, size: slabSize(bodyH / 2), color: stone('block'), color2: layersC('block'), color3: faceC,
      alpha: slabAlpha, p: body,
      // The body settles a hair as the sheet comes away.
    });
    const sheetPos = (u: number): Vec2 => {
      const k = ease.outCubic(clamp01((u * D - PART_AT) / PART));
      return at(0.85 * part * k, t / 2 + 0.3 * part * k);
    };
    fx.shape(slateSlab, {
      name: 'sheet', dur: D, pos: (u) => sheetPos(u),
      rot: (u) => a + 0.2 * part * ease.outCubic(clamp01((u * D - PART_AT) / PART)) * slabEnd(u),
      size: slabSize(t / 2), color: stone('sheet'), color2: layersC('sheet'), color3: faceC,
      alpha: slabAlpha, p: { hw, hh: t / 2, cut: -1, rough: 0.05, layers: 14 },
    });

    // ---- the chisel: it comes in along the grain, strikes once, rebounds and draws back
    const HL = 0.7;
    const tip = (u: number): number => {
      const k = keys([0, 1.1], [STRIKE / 0.5, 0], [0.4, 0.22], [0.6, 0.1], [1, 1.3])(u);
      return -hw + 0.12 - k;
    };
    fx.shape(chisel, {
      name: 'chisel', dur: 0.5, pos: (u) => at(tip(u) - HL, 0), rot: a, size: [HL + 0.1, 0.3], color: 'core', color2: 'accent', color3: 'primary',
      alpha: keys([0, 0], [0.12, 1], [0.7, 1], [1, 0]), p: { len: HL, wide: 0.11 },
    });

    // ---- the strike: a flash and a handful of sparks thrown back off the steel
    const strike = at(-hw + 0.1, 0);
    fx.shape(burst, {
      name: 'tap', at: STRIKE - 0.02, dur: 0.12, pos: strike, size: ramp(0.35, 0.75, ease.outExpo), rot: fx.rand.angle(), color: 'core', color2: 'accent',
      alpha: fall(0.3), glow: 0.9, p: { spikes: 6, sharp: 1.5, inner: ramp(0.4, 0.15), jitter: 0.4 },
    });
    fx.sprites({
      name: 'chips', sprite: 'spark', at: STRIKE, count: Math.max(2, Math.round(fx.p.chips * 0.4)) * n, emit: 0.04, life: [0.18, 0.34],
      from: { shape: 'point', at: strike }, dir: a + Math.PI * 0.62, spread: 1.4, speed: [2.5, 6], drag: 4, gravity: 6,
      size: [0.04, 0.07], aspect: [2.5, 4], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 1,
    });

    // ---- the crack, running along the grain from the strike to the far end
    const jag = (s: number): number => 0.035 * Math.sin(s * 19 + ph) + 0.02 * Math.sin(s * 43 + ph2);
    const crackPath = (s: number): Vec2 => {
      const x = lerp(-hw + 0.1, hw, s);
      return at(x, jag(s) * (1 - Math.abs(2 * s - 1) * 0.3));
    };
    const headT = (sec: number): number => ease.outCubic(clamp01(sec / CRACK));
    fx.ribbon({
      name: 'crack', at: STRIKE, dur: 1.0, path: (s) => crackPath(s), head: (u) => headT(u * 1.0), tail: keys([0, 0], [0.58, 0], [1, 1]),
      width: keys([0, 0.05], [0.3, 0.14 * chunk], [0.62, 0.09 * chunk], [1, 0]), taper: (s) => 0.35 + 0.65 * Math.sin(Math.PI * clamp01(s)) ** 0.4,
      color: ['core', 'primary'], alpha: keys([0, 1], [0.7, 1], [1, 0]), glow: 1, segments: 24,
    });
    fx.shape(glow, {
      name: 'crack', at: STRIKE, dur: CRACK + 0.12, pos: (u) => crackPath(headT(u * (CRACK + 0.12))), size: ramp(0.45, 0.25), color: 'core', color2: 'primary',
      alpha: keys([0, 1], [CRACK / (CRACK + 0.12), 1], [1, 0]), glow: 1, p: { power: 1.4 },
    });

    // ---- chips thrown from the crack as it opens, and the dust that rises and drifts through the beam
    const from0 = at(-hw, 0);
    const from1 = at(hw, 0);
    fx.sprites({
      name: 'chips', sprite: 'shard', at: STRIKE + 0.04, count: fx.p.chips * n, emit: CRACK, life: [0.45, 0.8],
      from: { shape: 'line', from: from0, to: from1 }, dir: a + Math.PI / 2, spread: 1.7, speed: [0.8, 2.6], drag: 1.4, gravity: 5.5,
      size: [0.04, 0.09], aspect: [1, 1.8], sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]), alphaOver: fall(0.6), rot: [0, 6.28], spin: [-6, 6],
      color: [stone('chips'), stone('chips'), 'primary', 'accent'], glow: 0.2,
    });

    // Dust is only seen where the light finds it: a mote is dimmer and smaller outside the beam.
    const lit = (p: Particle): void => {
      const k = inBeam(p.x, p.y);
      p.alpha *= 0.22 + 0.78 * k;
      p.size *= 0.7 + 0.5 * k;
    };
    const dustDir = Math.atan2(Math.sin(a) + 0.22, Math.cos(a));
    if (fx.p.dust >= 1) {
      fx.sprites({
        name: 'dust', sprite: 'mote', at: STRIKE + 0.08, count: fx.p.dust * n, emit: 0.5, life: [0.6, 1],
        from: { shape: 'line', from: from0, to: from1 }, dir: dustDir, spread: 1.1, speed: [0.6, 1.7], drag: 0.6, gravity: 0.3,
        size: [0.07, 0.13], sizeOver: keys([0, 0.3], [0.2, 1], [0.8, 1], [1, 0]), alphaOver: bump(0.3),
        wobble: { amp: 0.06, freq: 1.3 }, color: ['core', 'primary', 'accent', 'accent'], glow: 0.8, each: lit,
      });
      fx.sprites({
        name: 'dust', sprite: 'puff', at: STRIKE + 0.06, count: Math.max(1, fx.p.dust * (flat ? 0.08 : 0.18)) * n, emit: 0.4, life: [0.6, 0.9],
        from: { shape: 'line', from: from0, to: from1 }, dir: dustDir, spread: 1.0, speed: [0.4, 1], drag: 1.2, gravity: -0.1,
        size: flat ? [0.1, 0.16] : [0.14, 0.24], sizeOver: ramp(0.6, 1.3), alphaOver: bump(0.3), alpha: 0.4, color: ['core', 'secondary'], glow: 0.3, each: lit,
      });
    }

    fx.feel({ at: STRIKE, shake: 0.12, hitstop: 30 });
    fx.sound('hit', { at: STRIKE, pitch: 1.5, volume: 0.8 });
    fx.sound('sweep', { at: PART_AT, pitch: 0.8, volume: 0.35 });
  },
});
