import type { Frame, LightItem } from './frame.ts';
import { reducedLights } from './frame.ts';
import type { Sheet } from './flipbook.ts';
import type { Picture } from './types.ts';

/** One vec4 for the grid, four for colour roles and four pairs for point lights. */
export const SHEET_FLOATS = 13 * 4;
export const NO_PANEL = { sheetLightLimit: 0 };

export function asSheet(pic: Picture): Sheet | null {
  return 'palette' in pic && 'columns' in pic && 'rows' in pic ? pic as Sheet : null;
}

/** Both GPU hosts use this on picture runs, including a reset for an ordinary picture after a sheet.
 * Like the Canvas scene-light path, skip reduced-motion flashes. Keep the first four in draw order. */
export function sheetUniforms(out: Float32Array, pic: Picture, lights: readonly LightItem[], frame?: Pick<Frame, 'sheetLightLimit' | 'sheetLights'>): Picture | null {
  out.fill(0);
  const sheet = asSheet(pic);
  if (!sheet) return null;
  out[0] = sheet.columns;
  out[1] = sheet.rows;
  out[2] = sheet.loop ? sheet.frames : -sheet.frames;
  if (!sheet.matter) return null;
  out[3] = 1;
  const { secondary, primary, accent, core } = sheet.palette;
  out.set(secondary, 4);
  out.set(primary, 8);
  out.set(accent, 12);
  out.set(core, 16);
  const panel = frame?.sheetLightLimit === 0 ? null : sheet.sixWay;
  const end = panel ? 20 + (frame?.sheetLightLimit ?? 4) * 8 : SHEET_FLOATS;
  const scene = panel && frame?.sheetLights;
  let i = 20;
  for (let j = 0; j < lights.length + (scene?.length ?? 0); j++) {
    const l = j < lights.length ? lights[j]! : scene![j - lights.length]!;
    if (reducedLights.has(l) || !(l.radius > 0 && l.intensity > 0)) continue;
    out[i++] = l.x; out[i++] = l.y; out[i++] = l.z; out[i++] = l.radius;
    out[i++] = l.r; out[i++] = l.g; out[i++] = l.b; out[i++] = l.intensity;
    if (i >= end) break;
  }
  return i > 20 && panel ? panel : null;
}

/** Canvas uses a single cell and the particle colour through the sheet's density mask. */
export function canvasCell(pic: Picture, cursor: number, size: readonly [number, number]): Picture {
  const sheet = asSheet(pic);
  if (!sheet) return pic;
  const [x, y, w, h] = pic.region ?? [0, 0, size[0], size[1]];
  const cw = w / sheet.columns, ch = h / sheet.rows;
  const i = Math.min(Math.floor(cursor), sheet.frames - 1);
  return { image: pic.image, matter: !!sheet.matter, region: [x + i % sheet.columns * cw, y + Math.floor(i / sheet.columns) * ch, cw, ch] };
}
