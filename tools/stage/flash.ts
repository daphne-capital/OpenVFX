// Flash measurement after WCAG 2.3.1, shared by the gate's browser stage (tools/stage/stage.ts measure()) and by Node
// tools (tools/lib/look.mjs, tools/flash-compare.mjs). Pure functions: no DOM, no Node APIs.
//
// The rules, from WCAG 2.2 (https://www.w3.org/TR/WCAG22/), success criterion 2.3.1 "Three Flashes or Below
// Threshold" and the definition it links, "general flash and red flash thresholds":
//   - "no more than three general flashes and / or no more than three red flashes within any one-second period"
//   - "the combined area of flashes occurring concurrently occupies no more than a total of .006 steradians within any
//     10 degree visual field on the screen (25% of any 10 degree visual field on the screen) at typical viewing distance"
//   - "A general flash is defined as a pair of opposing changes in relative luminance of 10% or more of the maximum
//     relative luminance (1.0) where the relative luminance of the darker image is below 0.80"
//   - Note 1: "using a 341 x 256 pixel rectangle anywhere on the displayed screen area when the content is viewed at
//     1024 x 768 pixels will provide a good estimate of a 10 degree visual field"
//   - Note 2: "A transition is the change in relative luminance (or relative luminance/color for red flashing) between
//     adjacent peaks and valleys in a plot of relative luminance (or relative luminance/color for red flashing)
//     measurement against time. A flash consists of two opposing transitions."
//   - Note 3: a red flash is "a pair of opposing transitions where, one transition is either to or from a state with a
//     value R/(R + G + B) that is greater than or equal to 0.8, and the difference between states is more than 0.2
//     (unitless) in the CIE 1976 UCS chromaticity diagram"
//   - Relative luminance: sRGB decoded with 0.04045 / 12.92 / 2.4, then 0.2126 R + 0.7152 G + 0.0722 B.
//
// How they are measured here:
//   - The picture is cut into cells of FLASH.cell pixels. Per cell and frame: mean linear R, G, B (so its mean relative
//     luminance and its chromaticity) and the share of its pixels that are saturated red.
//   - Each cell's peaks and valleys are followed however many frames a swing takes. A transition is a move of 0.1 away
//     from the last extreme with the darker side below 0.8; for red, a move of half the cell into or out of saturated
//     red, between colours more than 0.2 apart in CIE 1976 u'v'. Further steps the same way extend the same transition.
//   - A transition counts only when, within FLASH.together seconds either side, transitions the same way cover more
//     than a quarter of a 10 degree field that contains the cell. The screen is taken as shown 1024 px wide (Note 1),
//     so on the gate's 256 x 144 screen a field is 11 x 8 cells of 8 px and more than a quarter of it is 22 cells.
//   - Counting is per cell: the result is the most counted transitions any one cell has inside any one second. Seven
//     transitions are more than three flashes, and fail.
// Detail finer than a cell is averaged before anything is counted, so a fine pattern that flickers in balance is not
// counted; WCAG exempts such patterns when their squares are under 0.1 degree, which is about one pixel here.

/** Every threshold of the flash check, in one place. */
export const FLASH = {
  /** Cell edge in pixels. */
  cell: 8,
  /** A general transition: a change in relative luminance of at least this... */
  change: 0.1,
  /** ...where the darker state is below this. */
  dark: 0.8,
  /** A saturated red pixel: linear R / (R + G + B) at least this... */
  redRatio: 0.8,
  /** ...and linear R - G - B at least this, so near-black noise is not red (IRIS's red step: 20 on its 0..320 scale). */
  redFloor: 20 / 320,
  /** A red transition: the share of a cell's pixels that are saturated red moves by at least this... */
  redShare: 0.5,
  /** ...between two colours more than this far apart in CIE 1976 u'v'. */
  chroma: 0.2,
  /** Note 1's 10 degree field, in pixels of a picture shown this many pixels wide. */
  fieldWidth: 341,
  fieldHeight: 256,
  reference: 1024,
  /** A flash counts when it covers more than this share of a 10 degree field. */
  fieldShare: 0.25,
  /** Transitions this many seconds apart or less are concurrent. */
  together: 0.05,
  /** Transitions allowed in one cell inside one second: three flashes. */
  transitions: 6,
  /** docs/AUTHORING.md, "No saturated red full-screen flashes": turning saturated red over more than this share fails. */
  redScreen: 0.5,
} as const;

export interface FlashGrid {
  width: number;
  height: number;
  cell: number;
  cols: number;
  rows: number;
  /** Pixels in each cell (cells on the right and bottom edges may be partial). */
  pixels: Float32Array;
}

/** Values kept per cell and frame: mean linear R, G, B, and the share of saturated red pixels. */
export const STATS = 4;

export function flashGrid(width: number, height: number, cell: number = FLASH.cell): FlashGrid {
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const pixels = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) pixels[r * cols + c] = (Math.min(width, (c + 1) * cell) - c * cell) * (Math.min(height, (r + 1) * cell) - r * cell);
  }
  return { width, height, cell, cols, rows, pixels };
}

/** A clip's measurements: STATS numbers per cell per frame, frame after frame. */
export interface FlashSeries {
  grid: FlashGrid;
  frames: number;
  stats: Float32Array;
}

export function flashSeries(grid: FlashGrid, frames: number): FlashSeries {
  return { grid, frames, stats: new Float32Array(frames * grid.cols * grid.rows * STATS) };
}

const LINEAR = new Float64Array(256);
for (let i = 0; i < 256; i += 1) {
  const c = i / 255;
  LINEAR[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/**
 * Measure one frame into `series` at index `frame`. `px` holds 8-bit sRGB pixels row by row, `stride` values a pixel
 * (4 for canvas RGBA, 3 for RGB video frames).
 */
export function measureFrame(series: FlashSeries, frame: number, px: ArrayLike<number>, stride: number): void {
  const { width, height, cell, cols, rows, pixels } = series.grid;
  const out = series.stats;
  const base = frame * cols * rows * STATS;
  out.fill(0, base, base + cols * rows * STATS);
  for (let y = 0; y < height; y += 1) {
    const row = Math.floor(y / cell) * cols;
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * stride;
      const r = LINEAR[px[o] ?? 0] ?? 0;
      const g = LINEAR[px[o + 1] ?? 0] ?? 0;
      const b = LINEAR[px[o + 2] ?? 0] ?? 0;
      const k = base + (row + Math.floor(x / cell)) * STATS;
      out[k] = (out[k] ?? 0) + r;
      out[k + 1] = (out[k + 1] ?? 0) + g;
      out[k + 2] = (out[k + 2] ?? 0) + b;
      if (r >= FLASH.redRatio * (r + g + b) && r - g - b >= FLASH.redFloor) out[k + 3] = (out[k + 3] ?? 0) + 1;
    }
  }
  for (let c = 0; c < cols * rows; c += 1) {
    const n = pixels[c] ?? 1;
    for (let j = 0; j < STATS; j += 1) out[base + c * STATS + j] = (out[base + c * STATS + j] ?? 0) / n;
  }
}

/** What a counter found. */
export interface FlashCount {
  /** Most counted transitions in one cell inside any one second: the number WCAG limits (to 6, three flashes). */
  transitions: number;
  /** The same in flashes: transitions / 2. */
  flashes: number;
  pass: boolean;
  /** The cell [column, row] where that second is, and when it starts (seconds from the first measured frame). */
  cell: [number, number] | null;
  at: number;
  /** Most counted transitions in one cell over the whole clip. */
  total: number;
  /** Counted transitions in all cells together. */
  counted: number;
  /** Largest share of one 10 degree field that changed the same way at once (a flash needs more than 0.25). */
  field: number;
  /** Largest share of the whole screen that changed the same way at once, and that brightened (red: turned red) at once. */
  screen: number;
  onset: number;
}

const lumAt = (s: FlashSeries, f: number, c: number): number => {
  const k = (f * s.grid.cols * s.grid.rows + c) * STATS;
  return 0.2126 * (s.stats[k] ?? 0) + 0.7152 * (s.stats[k + 1] ?? 0) + 0.0722 * (s.stats[k + 2] ?? 0);
};

const redAt = (s: FlashSeries, f: number, c: number): number => s.stats[(f * s.grid.cols * s.grid.rows + c) * STATS + 3] ?? 0;

/** CIE 1976 u'v' of a cell's mean colour; near black, the D65 white point (black has no colour of its own). */
function uv(s: FlashSeries, f: number, c: number): [number, number] {
  const k = (f * s.grid.cols * s.grid.rows + c) * STATS;
  const r = s.stats[k] ?? 0;
  const g = s.stats[k + 1] ?? 0;
  const b = s.stats[k + 2] ?? 0;
  const X = 0.4124 * r + 0.3576 * g + 0.1805 * b;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = 0.0193 * r + 0.1192 * g + 0.9505 * b;
  const d = X + 15 * Y + 3 * Z;
  if (Y < 1e-3 || d <= 0) return [0.1978, 0.4683];
  return [(4 * X) / d, (9 * Y) / d];
}

interface Swings {
  frame: number[];
  cell: number[];
  dir: number[];
}

/**
 * Transitions per cell: follow each cell's value from extreme to extreme. Before a cell's first transition both its
 * lowest and highest values so far are kept, so a slow first swing counts too. `ok(cell, from, to)` adds the rule's
 * other condition between the extreme's frame and this one.
 */
function swings(s: FlashSeries, value: (f: number, c: number) => number, size: number, ok: (c: number, from: number, to: number) => boolean): Swings {
  const cells = s.grid.cols * s.grid.rows;
  const out: Swings = { frame: [], cell: [], dir: [] };
  if (s.frames < 2) return out;
  const dir = new Int8Array(cells);
  const ext = new Float64Array(cells);
  const extF = new Int32Array(cells);
  const lo = new Float64Array(cells);
  const loF = new Int32Array(cells);
  const hi = new Float64Array(cells);
  const hiF = new Int32Array(cells);
  for (let c = 0; c < cells; c += 1) {
    lo[c] = value(0, c);
    hi[c] = lo[c] ?? 0;
  }
  const emit = (f: number, c: number, d: number, v: number): void => {
    out.frame.push(f);
    out.cell.push(c);
    out.dir.push(d);
    dir[c] = d;
    ext[c] = v;
    extF[c] = f;
  };
  for (let f = 1; f < s.frames; f += 1) {
    for (let c = 0; c < cells; c += 1) {
      const v = value(f, c);
      const d = dir[c] ?? 0;
      const e = ext[c] ?? 0;
      if (d === 0) {
        if (v - (lo[c] ?? 0) >= size && ok(c, loF[c] ?? 0, f)) emit(f, c, 1, v);
        else if ((hi[c] ?? 0) - v >= size && ok(c, hiF[c] ?? 0, f)) emit(f, c, -1, v);
        else {
          if (v < (lo[c] ?? 0)) { lo[c] = v; loF[c] = f; }
          if (v > (hi[c] ?? 0)) { hi[c] = v; hiF[c] = f; }
        }
      } else if (d > 0) {
        if (v > e) { ext[c] = v; extF[c] = f; }
        else if (e - v >= size && ok(c, extF[c] ?? 0, f)) emit(f, c, -1, v);
      } else if (v < e) { ext[c] = v; extF[c] = f; }
      else if (v - e >= size && ok(c, extF[c] ?? 0, f)) emit(f, c, 1, v);
    }
  }
  return out;
}

/** Which transitions count (the area rule), then the per-cell count in any one second. */
function tally(s: FlashSeries, w: Swings, fps: number): FlashCount {
  const { cols, rows, width, cell } = s.grid;
  const cells = cols * rows;
  const scale = width / FLASH.reference;
  const bw = Math.max(1, Math.min(cols, Math.round((FLASH.fieldWidth * scale) / cell)));
  const bh = Math.max(1, Math.min(rows, Math.round((FLASH.fieldHeight * scale) / cell)));
  const need = Math.min(bw * bh, Math.floor((FLASH.fieldShare * FLASH.fieldWidth * FLASH.fieldHeight * scale * scale) / (cell * cell)) + 1);
  const k = Math.max(1, Math.round(FLASH.together * fps));
  const counted = new Uint8Array(w.frame.length);
  let field = 0;
  let screen = 0;
  let onset = 0;
  // Transitions by direction and frame.
  const byFrame = [new Map<number, number[]>(), new Map<number, number[]>()];
  w.frame.forEach((f, i) => {
    const m = byFrame[(w.dir[i] ?? 0) > 0 ? 1 : 0];
    if (!m) return;
    const list = m.get(f);
    if (list) list.push(i);
    else m.set(f, [i]);
  });
  const mask = new Uint8Array(cells);
  const sat = new Int32Array((cols + 1) * (rows + 1));
  const box = (x: number, y: number): number => (sat[(y + bh) * (cols + 1) + x + bw] ?? 0) - (sat[y * (cols + 1) + x + bw] ?? 0) - (sat[(y + bh) * (cols + 1) + x] ?? 0) + (sat[y * (cols + 1) + x] ?? 0);
  for (let up = 0; up < 2; up += 1) {
    const m = byFrame[up];
    if (!m) continue;
    for (const [f, list] of m) {
      mask.fill(0);
      let n = 0;
      for (let g = f - k; g <= f + k; g += 1) {
        for (const i of m.get(g) ?? []) {
          const c = w.cell[i] ?? 0;
          if (!mask[c]) { mask[c] = 1; n += 1; }
        }
      }
      screen = Math.max(screen, n / cells);
      if (up === 1) onset = Math.max(onset, n / cells);
      for (let y = 0; y < rows; y += 1) {
        let run = 0;
        for (let x = 0; x < cols; x += 1) {
          run += mask[y * cols + x] ?? 0;
          sat[(y + 1) * (cols + 1) + x + 1] = (sat[y * (cols + 1) + x + 1] ?? 0) + run;
        }
      }
      for (let y = 0; y + bh <= rows; y += 1) for (let x = 0; x + bw <= cols; x += 1) field = Math.max(field, box(x, y) / (bw * bh));
      for (const i of list) {
        const c = w.cell[i] ?? 0;
        const cx = c % cols;
        const cy = Math.floor(c / cols);
        let hit = false;
        for (let y = Math.max(0, cy - bh + 1); !hit && y <= Math.min(cy, rows - bh); y += 1) {
          for (let x = Math.max(0, cx - bw + 1); x <= Math.min(cx, cols - bw); x += 1) {
            if (box(x, y) >= need) { hit = true; break; }
          }
        }
        if (hit) counted[i] = 1;
      }
    }
  }
  // Per cell: the most counted transitions inside any `fps` consecutive frames.
  const perCell: number[][] = Array.from({ length: cells }, () => []);
  let all = 0;
  w.frame.forEach((f, i) => {
    if (!counted[i]) return;
    perCell[w.cell[i] ?? 0]?.push(f);
    all += 1;
  });
  let worst = 0;
  let worstCell = -1;
  let worstAt = 0;
  let total = 0;
  perCell.forEach((frames, c) => {
    total = Math.max(total, frames.length);
    let i = 0;
    for (let j = 0; j < frames.length; j += 1) {
      while ((frames[j] ?? 0) - (frames[i] ?? 0) >= fps) i += 1;
      if (j - i + 1 > worst) {
        worst = j - i + 1;
        worstCell = c;
        worstAt = frames[i] ?? 0;
      }
    }
  });
  const r3 = (v: number): number => Math.round(v * 1000) / 1000;
  return {
    transitions: worst, flashes: worst / 2, pass: worst <= FLASH.transitions,
    cell: worstCell >= 0 ? [worstCell % cols, Math.floor(worstCell / cols)] : null, at: r3(worstAt / fps),
    total, counted: all, field: r3(field), screen: r3(screen), onset: r3(onset),
  };
}

/** General flashes (relative luminance), counted after WCAG 2.3.1. `fps` is the series' frame rate. */
export function countFlashes(s: FlashSeries, fps: number): FlashCount {
  const w = swings(s, (f, c) => lumAt(s, f, c), FLASH.change, (c, a, b) => Math.min(lumAt(s, a, c), lumAt(s, b, c)) < FLASH.dark);
  return tally(s, w, fps);
}

/**
 * Red flashes (into and out of saturated red, with a real change of colour), counted after WCAG 2.3.1. Its `onset` is
 * for docs/AUTHORING.md instead: the share of the screen that turns saturated red at once when the change is real by
 * either WCAG measure, colour (u'v' more than 0.2 apart) or relative luminance (0.1 or more). A dark-screen pink-red
 * such as neon's can miss the colour measure alone (0.19 apart) and still be a saturated red full-screen flash.
 */
export function countRedFlashes(s: FlashSeries, fps: number): FlashCount {
  const apart = (c: number, a: number, b: number): boolean => {
    const [ua, va] = uv(s, a, c);
    const [ub, vb] = uv(s, b, c);
    return Math.hypot(ua - ub, va - vb) > FLASH.chroma;
  };
  const red = (f: number, c: number): number => redAt(s, f, c);
  const out = tally(s, swings(s, red, FLASH.redShare, apart), fps);
  const real = (c: number, a: number, b: number): boolean => apart(c, a, b) || Math.abs(lumAt(s, a, c) - lumAt(s, b, c)) >= FLASH.change;
  return { ...out, onset: tally(s, swings(s, red, FLASH.redShare, real), fps).onset };
}

/** Both counts for a clip, as the gate stores them. */
export interface FlashResult {
  general: FlashCount;
  red: FlashCount;
}

export function measureFlashes(s: FlashSeries, fps: number): FlashResult {
  return { general: countFlashes(s, fps), red: countRedFlashes(s, fps) };
}
