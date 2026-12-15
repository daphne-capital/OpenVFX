// Runs inside headless Chrome for tools/permute.mjs: contact sheets of generated styles, elements and whole looks.
// Unlike tools/stage/stage.ts, each cell takes its theme and element as data (a generated one has no id to look up),
// and each cell is one effect at one moment. Each cell is also measured, so the tool can point at the weakest ones.
import { EFFECTS } from '../../effects/index.ts';
import { mountCanvas } from '../../hosts/canvas.ts';
import type { CanvasHost } from '../../hosts/canvas.ts';
import type { EffectDef, Element, Styling, Theme } from '../../core/types.ts';

export interface Cell {
  effect: string;
  theme: Theme;
  element: Element | null;
  bg: 'dark' | 'mid' | 'light';
  /** Seconds into the play. A loop or sustained effect is stopped where the standard run stops it. */
  t: number;
  seed?: number;
  style?: Styling;
  /** A word or two drawn in the cell's corner. */
  note?: string;
}
export interface Row { label: string; cells: Cell[] }
export interface SheetSpec { cell: number; rows: Row[] }
/** What one cell shows, measured: share of pixels seen over the background, blown out to white, and how vivid the seen ones are. */
export interface CellStats { row: number; col: number; seen: number; white: number; vivid: number; light: number }

const BG = { dark: [17, 19, 27], mid: [109, 117, 128], light: [233, 236, 239] } as const;
const byId = new Map<string, EffectDef>(EFFECTS.map((e) => [e.id, e]));
const cyclic = (def: EffectDef): boolean => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
/** When the standard run stops a cyclic effect (the same rule as tools/lib/behave.mjs). */
const stopAtOf = (def: EffectDef): number => (cyclic(def) ? Math.max(def.duration * 2, 1.2) : Infinity);

/** Hosts by pixels per unit: a few WebGL contexts in all, as browsers keep only a handful alive. */
const hosts = new Map<number, { host: CanvasHost; canvas: HTMLCanvasElement }>();
function hostFor(unit: number, cell: number, theme: Theme): { host: CanvasHost; canvas: HTMLCanvasElement } {
  const key = Math.round(unit * 1000);
  const hit = hosts.get(key);
  if (hit) return hit;
  if (hosts.size >= 6) {
    const [oldKey, old] = hosts.entries().next().value as [number, { host: CanvasHost }];
    old.host.dispose();
    old.host.gl.getExtension('WEBGL_lose_context')?.loseContext();
    hosts.delete(oldKey);
  }
  const canvas = document.createElement('canvas');
  canvas.width = cell;
  canvas.height = cell;
  const host = mountCanvas(canvas, { theme, effects: EFFECTS, seed: 7, unit: key / 1000, density: 1, pixelRatio: 1, flashSafe: false, warm: false });
  host.resize(cell, cell, 1);
  const made = { host, canvas };
  hosts.set(key, made);
  return made;
}

/** Draw one cell: the effect in its own theme, element and backdrop, at its moment. */
function drawCell(c: Cell, cell: number): HTMLCanvasElement {
  const def = byId.get(c.effect);
  if (!def) throw new Error(`Unknown effect "${c.effect}"`);
  const unit = cell / 2 / (def.extent * 1.08);
  const { host, canvas } = hostFor(unit, cell, c.theme);
  const vfx = host.vfx;
  vfx.clear();
  vfx.setTime(0);
  const center = def.center ?? [0, 0];
  const handle = vfx.play(def, {
    ...(c.style ?? {}), x: cell / 2 - center[0] * unit, y: cell / 2 + center[1] * unit, seed: c.seed ?? 1, text: '+25',
    theme: c.theme, element: c.element, backdrop: c.bg === 'light' ? 'light' : 'dark',
  });
  const stopAt = stopAtOf(def);
  if (c.t >= stopAt) {
    vfx.setTime(stopAt);
    handle.stop();
  }
  vfx.setTime(c.t);
  host.render();
  return canvas;
}

/** A contact sheet: one labelled row per Row, one cell per Cell. Returns the PNG as a data URL and each cell measured. */
function sheet(spec: SheetSpec): { url: string; stats: CellStats[] } {
  const cell = spec.cell;
  const labelH = 16;
  const cols = Math.max(1, ...spec.rows.map((r) => r.cells.length));
  const out = document.createElement('canvas');
  out.width = cols * cell;
  out.height = spec.rows.length * (cell + labelH);
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.textBaseline = 'middle';
  const stats: CellStats[] = [];
  spec.rows.forEach((row, r) => {
    const y = r * (cell + labelH);
    ctx.fillStyle = '#1d2230';
    ctx.fillRect(0, y, out.width, labelH);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '11px Consolas, monospace';
    ctx.fillText(row.label, 4, y + labelH / 2);
    row.cells.forEach((c, col) => {
      const x = col * cell;
      const bg = BG[c.bg];
      ctx.fillStyle = `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`;
      ctx.fillRect(x, y + labelH, cell, cell);
      ctx.drawImage(drawCell(c, cell), x, y + labelH);
      const px = ctx.getImageData(x, y + labelH, cell, cell).data;
      let seen = 0;
      let white = 0;
      let vivid = 0;
      let light = 0;
      for (let o = 0; o < px.length; o += 4) {
        const red = px[o] ?? 0;
        const green = px[o + 1] ?? 0;
        const blue = px[o + 2] ?? 0;
        if (Math.max(Math.abs(red - bg[0]), Math.abs(green - bg[1]), Math.abs(blue - bg[2])) <= 24) continue;
        seen += 1;
        if (red >= 245 && green >= 245 && blue >= 245) white += 1;
        const hi = Math.max(red, green, blue);
        const lo = Math.min(red, green, blue);
        vivid += hi > 0 ? (hi - lo) / hi : 0;
        light += (red + green + blue) / 765;
      }
      const area = cell * cell;
      stats.push({
        row: r, col, seen: Number((seen / area).toFixed(4)), white: seen > 0 ? Number((white / seen).toFixed(3)) : 0,
        vivid: seen > 0 ? Number((vivid / seen).toFixed(3)) : 0, light: seen > 0 ? Number((light / seen).toFixed(3)) : 0,
      });
      ctx.font = '10px Consolas, monospace';
      ctx.fillStyle = c.bg === 'light' ? '#333' : '#8b93a5';
      if (c.note) ctx.fillText(c.note, x + 3, y + labelH + 8);
      ctx.strokeStyle = 'rgba(128,128,128,0.3)';
      ctx.strokeRect(x + 0.5, y + labelH + 0.5, cell - 1, cell - 1);
    });
  });
  return { url: out.toDataURL('image/png'), stats };
}

/** Each effect's timing, for the tool to pick its moments. */
const effects = (): { id: string; timing: string; duration: number; stopAt: number; elemental: boolean }[] =>
  EFFECTS.map((e) => ({ id: e.id, timing: e.timing, duration: e.duration, stopAt: stopAtOf(e), elemental: e.elemental === true }));

const api = { sheet, effects };

declare global {
  interface Window { __permute: typeof api }
}
window.__permute = api;
