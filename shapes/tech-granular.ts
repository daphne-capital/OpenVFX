// Shapes for tech.granular: a glass bulb with a narrow neck, the sand in it, and the thin stream of grains falling
// through the neck. All three work in the same square quad (the bulb stands in it, y up, 0 is the neck) so they stack.
//
// Every animated term reads U (layer time 0..1) and repeats a whole number of times per layer period. None reads T
// (which keeps counting across periods) or SEED (which changes every period of a looping layer), so a sustained or
// looping effect shows no jump at the seam.
import { defineShape } from '../core/define.ts';

// The outline of the bulb, shared by the three shapes. hgW is the glass's half-width at height y: it opens fast from
// the neck n to the belly W (a funnel shape set by the flare f), then closes in a rounded cap at |y| = 0.93.
const PROFILE = `float hgW(float y, float n, float W, float f) {
  float t = abs(y);
  float s = clamp(t / 0.74, 0.0, 1.0);
  float w = n + (W - n) * (1.0 - pow(1.0 - s, 1.0 + f));
  float c = clamp((t - 0.74) / 0.19, 0.0, 1.0);
  return w * sqrt(max(1.0 - c * c, 0.0));
}
float hgD(vec2 uv, float n, float W, float f) {
  float d = (abs(uv.x) - hgW(uv.y, n, W, f)) * 0.8;
  return max(d, (abs(uv.y) - 0.93) * 0.9);
}`;

/** The glass: wall, a faint tint, and two bright streaks that stay the same when it is turned over. */
export const sandGlass = defineShape({
  name: 'sand-glass',
  about:
    'A glass bulb with a narrow neck at the centre: c0 the wall, c1 the bright streaks and tint, c2 the hot rim light. ' +
    'neck and belly are half-widths as fractions of the quad half-size, flare the funnel curve, wall the line width. ' +
    'Point-symmetric, so turned over it is the same picture.',
  params: { neck: 0.08, belly: 0.62, flare: 1, wall: 0.05, sheen: 1, tint: 1 },
  glsl: `${PROFILE}
vec4 shape(vec2 uv) {
  float d = hgD(uv, p_neck, p_belly, p_flare);
  float hw = p_wall * 0.5;
  float dw = abs(d + hw) - hw;
  // The ink outline is a fixed share of the quad: scaled distance keeps it to a sliver of a thin wall.
  float inkD = dw * max(1.0, 0.12 / max(hw, 1e-4));
  // A little light on the wall, brightest high on the left and low on the right.
  float lit = smoothstep(0.1, 0.9, 0.5 + 0.5 * (-uv.x * sign(uv.y)) / max(p_belly, 0.1));
  vec3 wallCol = mix(c0, c2, lit * 0.8);
  float wallA = stroke(d + hw, hw);
  vec4 col = vec4(inked(wallCol, inkD), wallA);
  // A faint tint on the glass in soft themes. Flat themes have no see-through paint, so none there.
  if (EDGE > 0.2) {
    float body = fill(d + hw) * 0.05 * p_tint;
    float a = body + wallA * (1.0 - body);
    col = vec4(mix(c1, col.rgb, wallA), a);
  }
  // Two streaks inside the glass, in the quadrants where x and y differ in sign (so a half turn leaves them as they are).
  float yy = abs(uv.y);
  float line = abs(abs(uv.x) - (hgW(uv.y, p_neck, p_belly, p_flare) - 0.15 - p_wall));
  float taper = smoothstep(0.1, 0.3, yy) * (1.0 - smoothstep(0.55, 0.75, yy));
  float sw = 0.032 * p_sheen * taper;
  float sheenA = (uv.x * uv.y < 0.0 ? 1.0 : 0.0) * step(0.0001, sw) * stroke(line, sw) * taper;
  vec3 sheenCol = mix(c1, c2, 0.55);
  float outA = sheenA + col.a * (1.0 - sheenA);
  vec3 outC = outA > 0.0001 ? (sheenCol * sheenA + col.rgb * col.a * (1.0 - sheenA)) / outA : col.rgb;
  return vec4(outC, outA);
}`,
});

/** The sand in the bulb: what is left in the upper chamber and the pile in the lower one. */
export const sandBody = defineShape({
  name: 'sand-body',
  about:
    'Sand inside the sand-glass profile: c0 the body, c1 the lit surface and bright grains, c2 the shaded depths and dark grains. ' +
    'up is the share of the upper chamber filled (0..1), down the size of the pile in the lower one (0..1), grain the size of the speckle.',
  params: { neck: 0.08, belly: 0.62, flare: 1, wall: 0.05, up: 1, down: 0, grain: 0.03 },
  glsl: `${PROFILE}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float din = hgD(uv, p_neck, p_belly, p_flare) + p_wall;
  // The upper chamber: a dish that sinks in the middle as it empties.
  float lev = p_up * 0.8;
  float surf = lev - 0.012 - 0.1 * min(1.0, lev * 4.0) * (1.0 - smoothstep(0.0, 0.4, x));
  float dUp = max(max(din, y - surf), -y - 0.004);
  // The lower chamber: a cone whose peak rises as the pile grows.
  float pileY = -0.92 + p_down * (0.1 + 0.45 * max(0.0, 1.0 - x / max(p_belly, 0.1)));
  float dLow = max(max(din, y - pileY), y);
  float d = min(dUp, dLow);
  float depth = y > 0.0 ? surf - y : pileY - y;
  vec3 col = mix(c0, c2, smoothstep(0.02, 0.4, depth));
  col = mix(c1, col, smoothstep(0.0, 0.07, depth));
  // Grains: a speckle, bright and dark, as fine as the grain size.
  vec2 cell = floor(uv / max(p_grain, 0.004));
  float h = hash21(cell + vec2(7.0, 3.0));
  col = mix(col, c1, step(0.84, h) * 0.55);
  col = mix(col, c2, step(h, 0.2) * 0.6);
  return vec4(inked(col, d), fill(d));
}`,
});

/** The stream: a thin column from the neck down to the top of the pile, made of grains that fall. */
export const sandStream = defineShape({
  name: 'sand-stream',
  about:
    'A thin column of falling grains from the neck (0) down to apex, the height of the pile, in quad units: c0 the bright grains, ' +
    'c1 the column they fall in. neck is the half-width of the neck, flow 0..1 the strength, grain the grain radius, ' +
    'cycles the whole number of cells the grains fall over one layer period.',
  params: { neck: 0.08, apex: -0.5, flow: 1, grain: 0.028, cycles: 120 },
  glsl: `float grainLayer(vec2 uv, float sw, float r, float cells, float shift, float seed) {
  float row = -uv.y * cells - shift;
  float id = floor(row);
  float f = fract(row);
  float h = hash21(vec2(id, seed));
  float h2 = hash21(vec2(id + 11.0, seed * 3.7));
  float reach = max(sw - r, 0.0);
  vec2 c = vec2((h2 * 2.0 - 1.0) * reach, (0.5 + (h - 0.5) * 0.35) / cells);
  vec2 q = vec2(uv.x - c.x, f / cells - c.y);
  float d = length(q) - r;
  return fill(d) * step(0.28, h);
}
vec4 shape(vec2 uv) {
  float r = max(p_grain, PIXEL * 0.9);
  float sw = max(p_neck * 0.62 * p_flow, 0.0);
  sw = max(sw, p_flow > 0.01 ? max(PIXEL, r * 0.8) : 0.0);
  float span = step(p_apex, uv.y) * step(uv.y, 0.02);
  float cells = 1.0 / (2.4 * r);
  float shift = 2.0 * floor(p_cycles * 0.5) * U;
  float col = fill(abs(uv.x) - sw);
  col *= EDGE > 0.2 ? 0.8 : 1.0;
  float g = max(grainLayer(uv, sw, r, cells, shift, 1.0), grainLayer(uv, sw, r * 0.8, cells * 1.5, shift, 5.0) * 0.8);
  float a = max(col, g) * span * step(0.01, p_flow);
  return vec4(mix(c1, c0, g), a);
}`,
});
