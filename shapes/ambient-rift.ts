// A map of a spreading sea floor, drawn as three shapes that share one coast line: `riftLand` is the two coasts, `riftCrust`
// is the new floor between them (banded, hot at the seam and darkening as it cools away from it) and `riftSeam` is the
// crack down the middle. Give all three the same `hw`, `hh`, `gap`, `grow`, `rugged` and `wander`, so the coasts, the
// crust and the seam line up.
//
// Positions are worked in nominal units (`uv` times `hw` and `hh`), never from the quad's live size, so a layer that
// shrinks to close shrinks the whole picture with it. The picture opens by itself in the first `grow` seconds of the
// layer (read from T), then the bands run outward from the seam for as long as T counts, so a loop has no seam of its
// own. Nothing is see-through: every edge is a fill, so flat themes show no ghost.
import { defineShape } from '../core/define.ts';

const SETTINGS = {
  /** Half width of the quad, in units: the map's own width. */
  hw: 2.6,
  /** Half height of the quad, in units. */
  hh: 1.7,
  /** Half the gap between the two coasts once open, in units. A close curve scales it to bring the coasts together. */
  gap: 1.5,
  /** Seconds the gap takes to open from a closed seam. */
  grow: 1.6,
  /** How ragged the coast lines are, in units; 0 is straight. */
  rugged: 0.5,
  /** How far the seam wanders off the middle, in units. */
  wander: 0.2,
};

// Shared GLSL: where the seam runs, where the coast is, and the rounded window the whole map is cut to.
const RIFT_GLSL = `
float riftWander(float y) { return p_wander * (vnoise(vec2(y * 0.9 + PLAY * 11.0, 2.0)) - 0.5) * 2.0; }
float riftCoast(float y, float g) {
  float rug = p_rugged * clamp(g / 0.6, 0.0, 1.0);
  return g + rug * (0.6 * (vnoise(vec2(y * 1.1 + PLAY * 7.0, 5.0)) - 0.5) + 0.25 * (vnoise(vec2(y * 3.1 + PLAY * 3.0, 9.0)) - 0.5));
}
float riftOpen() { float t = clamp(T / max(p_grow, 0.05), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float riftWindow(vec2 q) {
  vec2 e = abs(q) - (vec2(p_hw, p_hh) - 0.5);
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.45;
}`;

/** The two coasts: dark land either side of the new floor, shelving lighter at its edge. c0 land, c1 shelf. */
export const riftLand = defineShape({
  name: 'rift-land',
  about: 'The land either side of a widening rift: c0 the land, c1 the shelf along the coast. Opens by itself over the first grow seconds.',
  params: SETTINGS,
  glsl: `${RIFT_GLSL}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_hw, p_hh);
  float g = p_gap * riftOpen();
  float a = abs(q.x - riftWander(q.y));
  float ec = a - riftCoast(q.y, g);
  float d = max(riftWindow(q), -(ec + 0.06)) / p_hh;
  float n = fbm(q * 1.5 + PLAY * 13.0);
  // Flat themes get a few flat tones of land instead of a smooth wash.
  n = EDGE < 0.2 ? floor(n * 3.0) / 3.0 : n;
  float shelf = (1.0 - smoothstep(0.0, 0.55, ec)) * smoothstep(0.0, 0.3, g);
  vec3 col = c0 * (0.34 + 0.42 * n);
  col = mix(col, c1 * 0.75, shelf * 0.65);
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * The new floor between the coasts. It is born hot at the seam, runs outward in bands that alternate light and dark
 * (the magnetic stripes the floor keeps), and darkens as it cools with its distance from the seam. c0 fresh, c1 warm,
 * c2 cold.
 */
export const riftCrust = defineShape({
  name: 'rift-crust',
  about: 'New sea floor in bands that run out from the seam and darken as they cool: c0 fresh, c1 warm, c2 cold.',
  params: {
    ...SETTINGS,
    /** Units the bands run outward each second. */
    rate: 1,
    /** Bands per unit of distance from the seam. */
    bands: 3,
    /** Distance from the seam, in units, at which the floor has cooled right through. */
    cool: 1.4,
  },
  glsl: `${RIFT_GLSL}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_hw, p_hh);
  float g = p_gap * riftOpen();
  float a = abs(q.x - riftWander(q.y));
  float ec = a - riftCoast(q.y, g);
  float d = max(ec, riftWindow(q)) / p_hh;
  float cool = clamp(a / max(p_cool, 0.05), 0.0, 1.0);
  vec3 base = mix(c0, c1, smoothstep(0.0, 0.55, cool));
  base = mix(base, c2, smoothstep(0.45, 1.0, cool));
  // The bands: one period is two bands, one light and one dark. The distance wraps first so a long play keeps its precision.
  float ph = a * p_bands - mod(p_rate * p_bands * T, 2.0);
  float v = abs(fract(ph * 0.5 - 0.25) - 0.5);
  float dark = fillw((v - 0.25) * 2.0 / max(p_bands, 0.1) / p_hh, 0.04);
  vec3 col = mix(base, c2 * 0.8, 0.45 * dark);
  col *= mix(1.0, 0.5, cool);
  return vec4(inked(col, d), fill(d) * smoothstep(0.0, 0.06, g));
}`,
});

/** The crack down the middle: a dark centre, a hot lip, a glowing edge. c0 lip, c1 edge, c2 the dark inside. */
export const riftSeam = defineShape({
  name: 'rift-seam',
  about: 'A jagged crack with a dark inside, a hot lip and a glowing edge, open at the seam of a widening rift: c0 lip, c1 edge, c2 inside.',
  params: {
    ...SETTINGS,
    /** Half width of the crack, in units. */
    width: 0.14,
  },
  glsl: `${RIFT_GLSL}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_hw, p_hh);
  float xr = q.x - riftWander(q.y);
  float opened = smoothstep(0.0, 0.5, T);
  float ends = 1.0 - smoothstep(p_hh - 0.9, p_hh - 0.1, abs(q.y));
  float w = p_width * opened * ends * (0.7 + 0.6 * vnoise(vec2(q.y * 2.2 + PLAY * 5.0, T * 0.35)));
  float d = (abs(xr) - w) / p_hh;
  float t = clamp(abs(xr) / max(w, 0.001), 0.0, 1.0);
  vec3 col = mix(c2 * 0.2, c0, smoothstep(0.12, 0.55, t));
  col = mix(col, c1, smoothstep(0.62, 0.95, t));
  float wn = w / p_hh;
  float inkD = d * max(1.0, 0.12 / max(wn, 1e-4));
  float a = max(fillw(d, 0.15), EDGE * 0.4 * halo(max(d, 0.0), 0.1));
  return vec4(inked(col, inkD), a * step(0.002, w));
}`,
});
