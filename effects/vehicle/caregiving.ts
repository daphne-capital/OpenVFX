import { defineEffect, fade, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { corridorWalls, corridorWedges } from '../../shapes/vehicle-caregiving.ts';

type Params = 'hallLength' | 'hallWidth' | 'doorSpacing' | 'sides' | 'reach' | 'spread' | 'lean' | 'warmth' | 'linger' | 'walk' | 'lampSize' | 'dust';

/** One walk down the hall. 6 s is a whole number of frames at both 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 6;
const RELEASE = 0.6;
/** Units ahead of a doorway at which it starts to open as the carer comes up. */
const AHEAD = 1;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Both versions share one builder; `calm` is the reduced-motion one: the carer stands, swaying, mid-hall. */
function make(fx: Fx<Params>, calm: boolean): void {
  const len = fx.p.hallLength / 2;
  const wall = fx.p.hallWidth / 2;
  const sides = Math.round(fx.p.sides);
  const warm = fx.p.warmth;
  const lampR = 0.7 * fx.p.lampSize;
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const lamp: [number, number] = [len - 0.3, 0];
  // A quad that holds the hall and a little more, so the walls' ends and the wedges are never clipped.
  const sx = len + 0.45;
  const sy = wall + 0.45;

  // Unrecoloured, the light is the theme's gold, as a lamp's meaning asks; given colours of its own (the whole play
  // or the part), the light takes the main colour, so every colour of a game's list shows on something.
  const own = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'gold');
  const lightPaint = own('wedges', 'primary');
  const lampPaint = own('lamp', 'primary');
  const carerPaint: Role = fx.recoloured('carer') ? 'accent' : 'core';

  // Where the carer is along the hall (x, units), from outside the near end to past the lamp, and the lamp's level.
  const walk = Math.min(0.98, fx.p.walk);
  const at = (u: number): number => {
    if (calm) return 0.15 * len + 0.6 * Math.sin(TAU * u);
    const w = Math.min(1, Math.max(0, (u - 0.02) / walk));
    return -len - AHEAD + w * (2 * len + AHEAD + fx.p.linger);
  };
  const level = (u: number): number => {
    if (calm) return 0.75;
    const pn = (at(u) + len) / (2 * len);
    const top = 1 + fx.p.linger / (2 * len);
    return 0.22 + 0.78 * smooth(0.1, 1, pn) * (1 - smooth(1, top, pn));
  };
  const presence = (u: number): number => {
    const c = at(u);
    return smooth(-len, -len + 0.8, c) * (1 - smooth(len - 1.3, len - 0.5, c));
  };

  const closing = flat ? { size: (e: number) => Math.max(0, 1 - 1.4 * e) } : { alpha: (e: number) => Math.max(0, 1 - 1.4 * e) };
  const hall = {
    len, wall, spacing: fx.p.doorSpacing, door: 0.22, sides,
  };

  // ---- the hall: its walls, doorway gaps and a faint floor
  fx.shape(corridorWalls, {
    name: 'walls', size: [sx, sy], color: 'secondary', color2: 'accent', glow: 0.3, alpha: 0.85, close: closing,
    p: { ...hall, thick: 0.07 * chunk, floor: 1 },
  });

  // ---- the wedges of doorway light, opening ahead of the carer and closing behind her
  fx.shape(corridorWedges, {
    name: 'wedges', size: [sx, sy], color: lightPaint, color2: 'core', color3: 'secondary', glow: 0.9, close: closing,
    p: {
      ...hall, reach: fx.p.reach * 2 * wall, spread: fx.p.spread, lean: fx.p.lean, carer: at,
      linger: fx.p.linger, ahead: AHEAD, warm: warm,
    },
  });

  // ---- the night-light at the far end, brightening as she comes
  const lampSize = (u: number): number => lampR * (0.7 + 0.45 * level(u)) * (0.75 + 0.25 * warm);
  if (soft) {
    fx.shape(glow, {
      name: 'lamp', pos: lamp, size: lampSize, color: lampPaint, color2: 'core', glow: 1,
      alpha: (u) => Math.min(1, (0.15 + 0.6 * level(u)) * (0.6 + 0.4 * warm)), p: { power: 1.4 }, close: closing,
    });
  } else {
    // A ring that opens as the lamp brightens: solid, so it never ghosts.
    fx.shape(solidRing, {
      name: 'lamp', pos: lamp, size: lampR * 1.5, color: lampPaint, color2: 'accent', glow: 0,
      p: { radius: (u) => 0.28 + 0.5 * level(u), width: 0.07 * chunk }, close: closing,
    });
  }
  fx.shape(disc, {
    name: 'lamp', pos: lamp, size: (u) => 0.32 * fx.p.lampSize * (0.8 + 0.4 * level(u)) * Math.sqrt(chunk), color: lampPaint, color2: 'core', glow: 1,
    p: { radius: 0.5, hole: -1 }, close: closing,
  });
  fx.light({ name: 'lamp', pos: lamp, color: lampPaint, intensity: (u) => 0.2 + 0.8 * level(u) * (0.5 + 0.5 * warm), radius: 3 * lampR + 1 });

  // ---- the carer: a small warm hand-lamp going down the hall
  const carerAt = (u: number): [number, number] => [at(u), 0];
  if (soft) {
    fx.shape(glow, {
      name: 'carer', pos: carerAt, size: 0.75, color: carerPaint, color2: 'core', glow: 1,
      alpha: (u) => 0.75 * presence(u), p: { power: 1.3 }, close: closing,
    });
  } else {
    fx.shape(disc, {
      name: 'carer', pos: carerAt, size: (u) => 0.42 * Math.sqrt(chunk) * presence(u), color: carerPaint, color2: 'core', glow: 1,
      p: { radius: 0.5, hole: -1 }, close: closing,
    });
  }

  // ---- dust turning slowly in the lamplight, all down the hall
  if (!calm) {
    const pix = fx.look.theme.pixel > 0;
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [2, 3],
      from: { shape: 'box', w: 2 * len - 0.6, h: 2 * wall - 0.3 }, dir: 0, spread: Math.PI, speed: [0.05, 0.22], drag: 0.2,
      size: [0.04, 0.08], sizeOver: fade(0.3, 0.35), alphaOver: pix ? undefined : fade(0.3, 0.35),
      wobble: { amp: 0.06, freq: 0.6 }, color: ['core', 'accent'], glow: 1, close: { size: (e: number) => Math.max(0, 1 - e * 3) },
    });
  }

  fx.sound('sparkle', { volume: 0.3 });
  fx.sound('rise', { when: 'stop', volume: 0.25 });
}

export default defineEffect({
  id: 'vehicle.caregiving',
  title: 'Lamp along the corridor',
  category: 'vehicle',
  kind: 'lightcast',
  objects: ['walls'],
  use: 'A night hallway seen from above: a night-light brightens at the far end as a carer walks to it, and each doorway she passes opens a warm wedge of light.',
  find: {
    en: ['corridor', 'hallway', 'night light', 'night rounds', 'nurse', 'carer', 'ward at night', 'doorway light', 'lamp', 'caregiving'],
    zh: ['走廊', '夜灯', '夜间查房', '护理', '护士', '门缝灯光', '看护'],
  },
  events: ['ambient.fireflies', 'ambient.dust'],
  source: 'caregiving/lamp-along-the-corridor',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 3.5,
  // Half the longest hall (4) plus the quad's margin; the widest hall's quad is still shorter than that.
  extentMax: 5.4,
  params: {
    hallLength: { default: 6, min: 3.5, max: 8, about: 'Length of the hall in units; the doorways and the walk stretch with it.' },
    hallWidth: { default: 2.2, min: 1.4, max: 3.2, about: 'Width of the hall between its walls, in units.' },
    doorSpacing: { default: 1.5, min: 1, max: 3, about: 'Distance between doorways along a wall, in units; a long hall never shows more than 8 per wall.' },
    sides: { default: 2, min: 1, max: 2, about: 'Walls with doorways: 1 for one wall only, 2 for both. Rounded to a whole number.' },
    reach: { default: 0.65, min: 0.35, max: 1, about: 'How far each wedge of doorway light reaches across the floor, as a share of the hall width.' },
    spread: { default: 0.25, min: 0.1, max: 0.8, about: 'How widely a wedge fans out from its door: 0.1 a narrow shaft, 0.8 a broad fan.' },
    lean: { default: 0.25, min: -0.5, max: 0.5, about: 'Which way the wedges lean along the hall: positive toward the lamp, negative back toward the start, 0 straight across.' },
    warmth: { default: 1, min: 0.4, max: 2, about: 'How warm and strong the light is: the hot centre of each wedge and the size and strength of the night-light.' },
    linger: { default: 2, min: 0.8, max: 4, about: 'How far behind the carer a wedge stays lit before it fades, in units.' },
    walk: { default: 0.8, min: 0.5, max: 0.95, about: 'Share of each round the carer spends walking; the rest is the night-light resting dim.' },
    lampSize: { default: 1, min: 0.5, max: 1.6, about: 'Size of the night-light and its pool of light at the end of the hall.' },
    dust: { default: 6, min: 0, max: 20, about: 'Motes of dust turning in the light each second; 0 for none.' },
  },
  variants: {
    ward: {
      about: 'A long hospital ward corridor with many close doors and cool, pale light.',
      colors: ['#cfe8ff', '#7fb8ff', '#e9f6ff', '#ffffff'], params: { hallLength: 8, doorSpacing: 1.1, spread: 0.2, warmth: 0.6, dust: 3 },
    },
    cottage: {
      about: 'A short home hallway with one row of doors and broad amber fans of light.',
      colors: ['#ffb44a', '#ff7a2b', '#ffd98a', '#fff1c9'],
      params: { hallLength: 4, hallWidth: 2.8, sides: 1, reach: 1, spread: 0.65, warmth: 1.6, dust: 14, lampSize: 1.5 },
    },
    vigil: {
      about: 'A slow, patient round: the light lingers long behind the carer and the lamp rests bright.',
      params: { linger: 4, walk: 0.95, lean: 0, lampSize: 1.4 }, speed: 0.7,
    },
    corridorTrail: {
      about: 'A white light races down a narrow corridor, leaving a short trail of blue chevrons.',
      colors: ['#168eff', '#305885', '#c3fbff', '#f4ffff'], speed: 1.6,
      params: { hallLength: 8, hallWidth: 1.4, doorSpacing: 1, reach: 0.58, spread: 0.8, lean: -0.35, linger: 2.9, walk: 0.88, dust: 2, warmth: 0.55 },
      parts: { lamp: { off: true }, carer: { size: 1.35 }, wedges: { colors: ['#198eff', '#17479d', '#37afff', '#67c9ff'] } },
    },
    quiet: {
      about: 'A minimal hallway with no carer or dust, only the lamp and the doors that open for her.',
      params: { warmth: 0.5, reach: 0.5, spread: 0.2 }, parts: { carer: { off: true }, dust: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
