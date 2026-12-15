// Shapes for weather.skyscrapers: a glass tower seen face on, built of floors of panels, and the glints that flash
// from the panels a band of low sunlight is crossing. Both share one description of the band (`front`, `bandw`,
// `tilt`), so a glint always sits on the panel that is flaring.
import { defineShape } from '../core/define.ts';

// The tower fills 0.94 of the quad on both axes. It goes up one floor at a time as `born` grows and is taken down from
// the top one floor at a time as `gone` grows.
const TOWER = `
const float WALL = 0.94;
float topLine() {
  float rows = p_floors;
  float h = 2.0 * WALL / rows;
  float up = -WALL - 0.05 + floor(p_born * rows + 0.001) * (h + 0.05 / rows);
  float down = WALL - floor(p_gone * rows + 0.001) * h;
  return min(up, down);
}
// Which panel a point is over: x the column, y the floor counted from the bottom, and where inside it (0..1).
vec4 panelAt(vec2 uv) {
  vec2 g = clamp((uv + WALL) / (2.0 * WALL), 0.0, 0.9999) * vec2(p_cols, p_floors);
  return vec4(floor(g), fract(g));
}
// How much panel (col, floor) is flaring: 0 before the band reaches its floor, a quick rise as it does, then a slow
// fall back. The band comes from the sunward (left) side, so a panel nearer the sun flares a little before the rest of
// its floor, and every panel is a little early or late of its own accord.
float flareOf(vec2 cell, float soft) {
  float fromTop = p_floors - 1.0 - cell.y;
  float jit = hash21(cell + vec2(PLAY * 7.0, 1.3));
  float r = fromTop + (cell.x / p_cols) * p_tilt * 2.0 + jit * 0.6;
  float lag = p_front - r;
  float f = smoothstep(0.0, 0.3, lag) * exp(-max(lag, 0.0) / p_bandw);
  return mix(floor(f * 4.0 + 0.5) / 4.0, f, soft);
}
`;

/**
 * The glass face: floors of deep blue panels that mirror the sky, with a floor slab between each, and the band of sun
 * that crosses them. c0 the deep blue of the glass, c1 the sky it reflects, c2 the white the panels flare to. front is how far the
 * band has come down, in floors from the top; bandw how many floors it is wide; tilt how much the sunward side leads;
 * flare how white the panels go; sheen how much sky shows in the glass at rest.
 */
export const glassFacade = defineShape({
  name: 'glass-facade',
  about: 'A face of glass panels, floor by floor, lit by a band of low sun that makes each panel flare and settle.',
  params: { floors: 10, cols: 5, front: -1, bandw: 2.5, tilt: 0.6, flare: 1, sheen: 1, born: 0, gone: 0 },
  thin: '',
  glsl: `${TOWER}
vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(WALL);
  float d = max(max(q.x, q.y), uv.y - topLine());
  vec4 pa = panelAt(uv);
  float soft = step(0.2, EDGE);
  float f = flareOf(pa.xy, soft);
  float h = hash21(pa.xy + PLAY * 3.0);
  // The sky in the glass at rest: broad streaks of cloud, a little different on every panel.
  float cloud = fbm(vec2(uv.x * 1.6 + uv.y * 0.8 + PLAY * 9.0, uv.y * 1.8));
  float sky = mix(step(0.55, cloud), smoothstep(0.35, 0.8, cloud), soft);
  vec3 glass = mix(c0, c1, clamp((0.12 * h + 0.45 * sky) * p_sheen, 0.0, 1.0));
  vec3 col = glass;
  col = mix(col, c1, clamp(f * 1.6, 0.0, 1.0));
  col = mix(col, c2, clamp((f * p_flare - 0.3) / 0.7, 0.0, 1.0));
  return vec4(inked(col, d), fillw(d, 0.04));
}`,
});

/**
 * The frame of the tower: the slab across each floor, with a lit edge on top of it, and the mullion between the panels.
 * c0 the frame, c1 the lit edge.
 */
export const glassFrame = defineShape({
  name: 'glass-frame',
  about: 'Floor slabs and mullions over a glass tower, with a lit edge on each slab.',
  params: { floors: 10, cols: 5, front: 0, bandw: 1, tilt: 0, glint: 0, born: 0, gone: 0 },
  thin: '',
  glsl: `${TOWER}
vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(WALL);
  float d = max(max(q.x, q.y), uv.y - topLine());
  vec4 pa = panelAt(uv);
  float slab = step(pa.w, 0.16);
  float mull = max(step(pa.z, 0.05), step(0.95, pa.z)) * (1.0 - slab);
  float edge = step(0.16, pa.w) * step(pa.w, 0.21);
  vec3 col = mix(c0, c1, edge);
  return vec4(col, max(max(slab, mull), edge) * fillw(d, 0.04));
}`,
});

/**
 * The glints: a four-point star on every panel that is flaring hard, as long as the panel is bright. c0 the glint, c1
 * the sky colour at its heart.
 */
export const glassGlints = defineShape({
  name: 'glass-glints',
  about: 'A small cross-shaped glint on each panel of the tower that is flaring hardest.',
  params: { floors: 10, cols: 5, front: -1, bandw: 2.5, tilt: 0.6, glint: 1, born: 0, gone: 0 },
  thin: '',
  glsl: `${TOWER}
vec4 shape(vec2 uv) {
  float soft = step(0.2, EDGE);
  vec4 pa = panelAt(uv);
  float f = flareOf(pa.xy, soft);
  // The glint's size grows as the panel passes its peak, and the arms are at least an art pixel wide.
  float s = clamp((f - 0.35) / 0.65, 0.0, 1.0) * p_glint;
  vec2 cellU = 2.0 * WALL * SIZE / vec2(p_cols, p_floors);
  vec2 p = (pa.zw - 0.5) * cellU;
  vec2 a = abs(p);
  float L = 0.5 * min(cellU.x, cellU.y) * 1.4 * s;
  float w = max(0.025 * min(cellU.x, cellU.y) + 0.01, 0.6 * PIXEL * SIZE.y);
  float arms = min(max(a.x - L, a.y - w), max(a.y - L, a.x - w));
  float d = arms / SIZE.y;
  float vis = step(0.01, s);
  float inside = 1.0 - step(0.0, uv.y - topLine());
  vec3 col = mix(c0, c1, clamp(length(p) / (L + 0.001), 0.0, 1.0));
  return vec4(col, fillw(d, 0.03) * vis * inside);
}`,
});
