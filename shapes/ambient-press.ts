// Shapes for the hand-press effect: a brass bed of raised type set backward, the same type drawn inked, a leather
// roller seen from above, and a sheet of paper that carries the page printed the right way round. The letters are
// made-up blocky marks from a hash of their cell, so any size of page reads as lines of type. Coloured only by
// c0, c1 and c2.
import { defineShape } from '../core/define.ts';

/** Shared GLSL: a box distance, and the distance to the strokes of one made-up letter in a cell (-0.5..0.5). */
const LETTERS = `float sdBx(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
// Distance (in cell units) to the strokes of the letter in the cell that g falls in; wt is the stroke weight.
float letterD(vec2 g, float wt) {
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float w = 0.075 * wt;
  float gap = step(0.86, hash21(id + 41.3));
  float d = 1.0;
  d = min(d, mix(1.0, sdBx(f - vec2(-0.2, 0.0), vec2(w, 0.3)), step(0.3, hash21(id + 1.3))));
  d = min(d, mix(1.0, sdBx(f - vec2(0.2, 0.0), vec2(w, 0.3)), step(0.4, hash21(id + 7.1))));
  d = min(d, mix(1.0, sdBx(f - vec2(0.0, 0.26), vec2(0.22, w)), step(0.45, hash21(id + 13.7))));
  d = min(d, mix(1.0, sdBx(f, vec2(0.22, w)), step(0.55, hash21(id + 21.9))));
  d = min(d, mix(1.0, sdBx(f - vec2(0.0, -0.26), vec2(0.22, w)), step(0.45, hash21(id + 31.1))));
  d = min(d, mix(1.0, sdBx(f - vec2(0.0, 0.0), vec2(w * 1.2, 0.3)), step(0.8, hash21(id + 51.7))));
  return mix(d, 1.0, gap);
}
// Distance (in uv units) to the type set in the page area: cols by rows cells, mirrored when mir is 1.
float typeD(vec2 uv, float cols, float rows, float mir, float wt) {
  vec2 area = vec2(0.8, 0.72);
  vec2 g = (uv / area * 0.5 + 0.5) * vec2(cols, rows);
  g.x = mix(g.x, cols - g.x, mir);
  float inside = sdBx(uv, area);
  float d = letterD(g, wt) * (2.0 * area.x / cols);
  return max(d, inside);
}`;

/** The brass bed: a bevelled plate with a recess and raised type, set backward. c0 brass, c1 its shadowed edge. */
export const pressBed = defineShape({
  name: 'press-bed',
  about: 'A brass press bed with raised type set backward. c0 brass, c1 the dark rim.',
  params: { cols: 8, rows: 4 },
  glsl: `${LETTERS}
vec4 shape(vec2 uv) {
  float dPlate = sdBx(uv, vec2(0.94, 0.92));
  float dIn = sdBx(uv, vec2(0.86, 0.82));
  float rim = 1.0 - smoothstep(-0.02, 0.02, dIn);
  // The bevel catches light along the top and the left.
  vec3 plate = c0 * (1.0 + 0.25 * smoothstep(0.0, 1.0, uv.y * 0.5 + 0.5 - uv.x * 0.2));
  vec3 floorCol = mix(c0 * 0.72, c1 * 0.8, 0.4);
  vec3 col = mix(plate, floorCol, rim);
  col = mix(col, c1 * 0.8, (1.0 - smoothstep(0.0, 0.03, abs(dIn) - 0.005)) * 0.8);
  float dT = typeD(uv, p_cols, p_rows, 1.0, 1.0);
  float onType = 1.0 - smoothstep(-0.012, 0.012, dT);
  col = mix(col, mix(c0 * 1.3, c2, 0.5), onType * rim);
  return vec4(inked(col, dPlate), fill(dPlate));
}`,
});

/** The same type, inked from the left edge to `ink`. c1 is the ink, drawn near black. */
export const typeInk = defineShape({
  name: 'type-ink',
  about: 'The bed\'s backward type in ink, from the left edge to ink (a uv x from -1 to 1); thick is the ink\'s weight. c1 the ink.',
  params: { cols: 8, rows: 4, ink: -1, thick: 1 },
  glsl: `${LETTERS}
vec4 shape(vec2 uv) {
  float dT = typeD(uv, p_cols, p_rows, 1.0, p_thick);
  float edge = p_ink - uv.x;
  float a = fillw(dT, 0.08) * (1.0 - smoothstep(-0.02, 0.0, -edge));
  return vec4(c1 * 0.5, a * step(-0.995, p_ink) * step(0.0, edge));
}`,
});

/**
 * A leather roller seen from above, its axis up the page, with a handle. `load` is how inked it is (0 clean, 1 loaded).
 * c0 leather, c1 ink, c2 the highlight and the handle.
 */
export const inkRoller = defineShape({
  name: 'ink-roller',
  about: 'A leather ink roller with a yoke and handle. c0 leather, c1 ink film, c2 highlight and handle. load 0..1.',
  params: { load: 0 },
  glsl: `float sdBx(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float sdSegR(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * t);
}
vec4 shape(vec2 uv) {
  float dBody = sdBx(uv, vec2(0.2, 0.58)) - 0.04;
  float dAxle = min(sdBx(uv - vec2(0.0, 0.68), vec2(0.05, 0.08)), sdBx(uv - vec2(0.0, -0.68), vec2(0.05, 0.08)));
  float dArm = sdSegR(uv, vec2(0.0, 0.72), vec2(0.52, 0.9)) - 0.035;
  float dGrip = length(uv - vec2(0.56, 0.91)) - 0.09;
  float dHandle = min(dArm, dGrip);
  float d = min(min(dBody, dAxle), dHandle);
  float across = clamp(uv.x / 0.24, -1.0, 1.0);
  vec3 leather = c0 * (0.75 + 0.35 * (1.0 - across * across));
  // The ink film is laid on in a band down the middle as the roller loads.
  float film = (1.0 - smoothstep(0.0, 0.14, abs(uv.x - 0.02))) * clamp(p_load, 0.0, 1.0);
  leather = mix(leather, c1 * 0.5, 0.75 * film);
  leather = mix(leather, c2, 0.5 * (1.0 - smoothstep(0.0, 0.05, abs(uv.x + 0.1))) * (1.0 - clamp(p_load, 0.0, 1.0) * 0.5));
  vec3 col = leather;
  col = mix(col, c2 * 0.75, 1.0 - smoothstep(-0.008, 0.008, min(dAxle, dHandle)));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * A sheet of paper with a turned corner and the page printed on it the right way round, wiped on from the left up to
 * `reveal` (a uv x from -1 to 1). c0 paper, c1 ink.
 */
export const paperPage = defineShape({
  name: 'paper-page',
  about: 'A sheet of paper carrying the printed page, wiped on left to right up to reveal (uv x -1..1). c0 paper, c1 ink.',
  params: { cols: 8, rows: 4, reveal: -1, thick: 1 },
  glsl: `${LETTERS}
vec4 shape(vec2 uv) {
  float dSheet = sdBx(uv, vec2(0.9, 0.8));
  // The top right corner is turned over.
  float dCorner = (uv.x + uv.y - 1.45) * 0.7071;
  float d = max(dSheet, dCorner);
  vec3 col = c0 * (0.93 + 0.07 * uv.y);
  float dT = typeD(uv, p_cols, p_rows, 0.0, p_thick);
  float wipe = step(uv.x, p_reveal);
  float ink = (1.0 - smoothstep(-0.012, 0.012, dT)) * wipe;
  col = mix(col, c1 * 0.5, ink);
  // A ruled border in the third colour inside the sheet's edge.
  col = mix(col, c2, (1.0 - smoothstep(0.0, 0.025, abs(sdBx(uv, vec2(0.84, 0.74)) ) )) * 0.9);
  // A fold shade where the corner turns.
  col = mix(col, c0 * 0.82, 1.0 - smoothstep(0.0, 0.05, abs(dCorner + 0.02)));
  return vec4(inked(col, d), fill(d));
}`,
});
