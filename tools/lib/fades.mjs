// flat-fades: how much of what an effect draws in a flat theme (Theme.solid > 0: toon, pixel) is a fade the theme
// cannot draw. Flat themes have no see-through paint: a ring or particle that fades by alpha shows there as a
// half-transparent grey ghost, and the pixel theme's three-step fade (solid, a checkerboard, gone) turns it into a
// checker ring or a hollow, checker-filled particle. Read from the effect's own pixels before they are laid over the
// backdrop (tools/stage/stage.ts pixels(): premultiplied rgba, top row first).

/** Thresholds of the measure, and where the warning starts. */
export const FADES = {
  /** A pixel is drawn when a colour channel or its alpha reaches this, of 255. */
  seen: 8,
  /**
   * Half-transparent: alpha from 15% to just under 85%. Outside it, paint reads as solid or as gone. A fully covered
   * mark in a theme whose paint is 15% added light (pixel) has alpha 217 of 255 and is solid, so the top is 216.
   */
  low: 38,
  high: 216,
  /** Paint, not added light: premultiplied, a painted pixel's channels are at most its alpha (with this slack). */
  slack: 1.25,
  /** The measuring square, in pixels: large enough that a pixel theme's art pixels (3 px) are many to a ring. */
  cell: 256,
  /** Warned about: over the whole play, more than this share of what it draws... */
  share: 0.05,
  /** ...or more than this share in each of at least `run` held drawings in a row. */
  moment: 0.1,
  run: 2,
};

/**
 * Count one frame's drawn, ghost and checker pixels. `bytes` is a string of rgba bytes (as atob gives) or an array,
 * `w` x `h`, top row first; `px` the theme's art pixel size in device pixels (0 when it has none).
 *
 * A ghost is the inside of see-through paint: a painted pixel (not added light) whose alpha is between `low` and
 * `high`, whose eight neighbours are the same (so not the anti-aliased edge of a line or of anything solid), with
 * nothing solid within two pixels (so not the feather round a solid shape).
 * A checker is an art pixel of a checkerboard: drawn, its four side neighbours empty, and at least three of its four
 * corner neighbours drawn, or two that share a side of it (a diagonal line has two opposite corners: not a checker).
 * Every pixel of such an art pixel counts.
 *
 * Self-contained, with its settings passed in, so it runs unchanged in the browser page (sent as its source) and in
 * Node's tests.
 */
export function fadeCounts(bytes, w, h, px, o) {
  const at = typeof bytes === 'string' ? (i) => bytes.charCodeAt(i) : (i) => bytes[i];
  const alpha = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : at((y * w + x) * 4 + 3));
  const painted = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const i = (y * w + x) * 4;
    const a = at(i + 3);
    return a >= o.low && a <= o.high && Math.max(at(i), at(i + 1), at(i + 2)) <= a * o.slack + o.seen;
  };
  // Art pixels, counted from the bottom-left as gl_FragCoord does, read at their centres.
  const cols = px > 0 ? Math.ceil(w / px) : 0;
  const rows = px > 0 ? Math.ceil(h / px) : 0;
  const on = (i, j) => i >= 0 && j >= 0 && i < cols && j < rows
    && alpha(Math.min(w - 1, i * px + (px >> 1)), h - 1 - Math.min(h - 1, j * px + (px >> 1))) >= 128;
  const checker = (i, j) => {
    if (!on(i, j) || on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) return false;
    const sw = on(i - 1, j - 1);
    const se = on(i + 1, j - 1);
    const nw = on(i - 1, j + 1);
    const ne = on(i + 1, j + 1);
    const n = (sw ? 1 : 0) + (se ? 1 : 0) + (nw ? 1 : 0) + (ne ? 1 : 0);
    return n >= 3 || (n === 2 && !((sw && ne) || (se && nw)));
  };
  let drawn = 0;
  let ghost = 0;
  let checkers = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      if (Math.max(at(i), at(i + 1), at(i + 2), at(i + 3)) < o.seen) continue;
      drawn += 1;
      if (px > 0 && checker(Math.floor(x / px), Math.floor((h - 1 - y) / px))) {
        checkers += 1;
        continue;
      }
      let inside = true;
      for (let dy = -1; dy <= 1 && inside; dy += 1) for (let dx = -1; dx <= 1 && inside; dx += 1) inside = painted(x + dx, y + dy);
      if (!inside) continue;
      let solid = false;
      for (let dy = -2; dy <= 2 && !solid; dy += 1) for (let dx = -2; dx <= 2 && !solid; dx += 1) solid = alpha(x + dx, y + dy) > o.high;
      if (!solid) ghost += 1;
    }
  }
  return { drawn, ghost, checker: checkers };
}

/**
 * The verdict for one effect from its runs: [{ theme, bg, fps, frames: [{ t, drawn, ghost, checker }] }]. A run warns
 * when over the whole play more than `share` of what it draws is ghost or checker, or when at least `run` held drawings
 * in a row are each more than `moment` of it (a frame counts only when it draws at least 1% of the square).
 */
export function fadeVerdict(runs, cell = FADES.cell) {
  const rows = runs.map((r) => {
    const sum = r.frames.reduce((s, f) => ({ drawn: s.drawn + f.drawn, bad: s.bad + f.ghost + f.checker, ghost: s.ghost + f.ghost }), { drawn: 0, bad: 0, ghost: 0 });
    const share = sum.drawn > 0 ? sum.bad / sum.drawn : 0;
    const big = r.frames.map((f) => ({ t: f.t, s: f.drawn >= 0.01 * cell * cell ? (f.ghost + f.checker) / f.drawn : 0 }));
    let streak = 0;
    let longest = 0;
    for (const f of big) {
      streak = f.s > FADES.moment ? streak + 1 : 0;
      longest = Math.max(longest, streak);
    }
    const worst = [...big].sort((a, b) => b.s - a.s).slice(0, 3).filter((f) => f.s > 0);
    const kind = sum.bad === 0 ? '' : sum.ghost >= sum.bad / 2 ? 'mostly ghosts' : 'mostly checker dither';
    return { ...r, share, longest, worst, kind, warns: share > FADES.share || longest >= FADES.run };
  });
  return rows;
}

/** One line for a run: its share over the play and its worst moments. */
export function fadeLine(r) {
  const worst = r.worst.length > 0 ? `, worst ${r.worst.map((f) => `${(f.s * 100).toFixed(0)}% at ${f.t.toFixed(2)}s`).join(', ')}` : '';
  return `${r.theme} on ${r.bg}: ${(r.share * 100).toFixed(1)}% over its play${r.kind ? ` (${r.kind})` : ''}${worst}`;
}
