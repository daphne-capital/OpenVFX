// Shapes for a small arched icon panel with a gold ground: the gilded ground made of tesserae that catch a moving
// light, its painted frame, and the dark outline of a saint's bust that never changes. Colours are the layer's own.
import { defineShape } from '../core/define.ts';

// The arch every shape shares: a panel 2 x 0.62 wide that runs from -0.92 up to a round top centred at y = 0.3.
const ARCH = `float archD(vec2 p, float w, float lo, float cy) {
  float dArc = length(p - vec2(0.0, cy)) - w;
  float dBox = max(abs(p.x) - w, lo - p.y);
  return mix(dBox, dArc, step(cy, p.y));
}`;

/** The gold ground: a mosaic of small facets, each catching the light at its own angle as the view moves. */
export const goldGround = defineShape({
  name: 'gold-ground',
  about: 'An arched panel of gold-leaf tesserae lit by a light that moves with the viewer. c0 gold, c1 dull ochre and the joints, c2 the bright light.',
  params: { view: 0, leaf: 0.8, cells: 9, shine: 1, grout: 0.07, tone: 0 },
  glsl: `${ARCH}
vec4 shape(vec2 uv) {
  float d = archD(uv, 0.62, -0.92, 0.3);
  vec2 g = uv * p_cells;
  vec2 cell = floor(g);
  vec2 f = fract(g) - 0.5;
  float key = floor(PLAY * 40.0);
  float h = hash21(cell + key);
  // Thin leaf crinkles: each facet tilts away from the flat by more, so the light finds them at different moments.
  float facet = (h - 0.5) * 2.0 * (1.15 - p_leaf);
  float band = 0.3 + 0.55 * p_leaf;
  float x = (p_view - uv.x * 0.9 - facet * 0.9) / band;
  float lit = exp(-x * x);
  float steps = mix(3.0, 64.0, EDGE);
  lit = floor(lit * steps + 0.5) / steps;
  vec3 dull = mix(c0 * 0.45, mix(c1, c0, 0.3), p_tone);
  vec3 col = mix(dull, c0, smoothstep(0.0, 0.8, lit));
  col = mix(col, c2, smoothstep(0.55, 1.0, lit) * clamp(p_shine, 0.0, 1.0));
  float dCell = (0.5 - max(abs(f.x), abs(f.y))) / p_cells;
  float joint = fill(dCell - p_grout / p_cells);
  col = mix(col, mix(c0 * 0.3, c1 * 0.55, p_tone), joint * 0.8);
  return vec4(inked(col, d), fill(d));
}`,
});

/** The painted frame of the panel: a band on the panel's edge, a thin line inside it. */
export const iconFrame = defineShape({
  name: 'icon-frame',
  about: 'The arched border of an icon panel: c0 the band, c1 the thin line inside it. grow pushes it outward.',
  params: { width: 0.09, grow: 0 },
  glsl: `${ARCH}
vec4 shape(vec2 uv) {
  float d = archD(uv, 0.62, -0.92, 0.3) - p_grow;
  float dBand = abs(d + p_width * 0.5) - p_width * 0.5;
  float dLine = abs(d + p_width * 2.0) - max(p_width * 0.14, PIXEL * 0.6);
  float aBand = fill(dBand);
  float aLine = fill(dLine);
  float bloom = EDGE * 0.35 * halo(max(dBand, 0.0), 0.08) * step(d, 0.03);
  float a = max(max(aBand, aLine), bloom);
  vec3 col = mix(c0, c1, clamp(aLine / max(a, 0.0001), 0.0, 1.0) * step(aBand, aLine));
  return vec4(col, a);
}`,
});

/** The painted outline of a bust: a halo, a head, shoulders and a fold of the robe. It is only a line. */
export const iconFigure = defineShape({
  name: 'icon-figure',
  about: 'Dark painted outline of a saint: nimbus, head, shoulders and a robe fold, all in c0.',
  params: { line: 0.035 },
  glsl: `vec4 shape(vec2 uv) {
  float w = max(p_line, PIXEL * 1.2);
  vec2 hc = vec2(0.0, 0.3);
  float dHalo = abs(length(uv - hc) - 0.36) - w * 0.5;
  float dHalo2 = abs(length(uv - hc) - 0.3) - w * 0.3;
  vec2 e = (uv - vec2(0.0, 0.3)) / vec2(0.13, 0.18);
  float dHead = abs((length(e) - 1.0) * 0.13) - w * 0.5;
  // Shoulders: the upper part of a wide circle, cut off at the panel's lower edge.
  vec2 sc = vec2(0.0, -0.78);
  float dSh = abs(length(uv - sc) - 0.46) - w * 0.5;
  dSh = max(dSh, -uv.y - 0.9);
  float dNeck = max(abs(abs(uv.x) - 0.07) - w * 0.5, max(uv.y - 0.12, -0.3 - uv.y));
  float dFold = max(abs(uv.x) - w * 0.5, max(-0.38 - uv.y, uv.y + 0.8));
  float d = min(min(min(dHalo, dHalo2), min(dHead, dSh)), min(dNeck, dFold));
  return vec4(c0, fillw(d, 0.12));
}`,
});
