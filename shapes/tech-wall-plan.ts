// Walls that are planned and then built, and the bare lot they stand on, for building and life-sim effects. Both read
// the quad's size, so every number they are given is a size or a place in effect units from the quad's centre.
import { defineShape } from '../core/define.ts';

/**
 * A wall seen from the side, made of a grid of panels. Before a panel is built its cell is drawn as a thin ghost
 * outline (c1); then the panel rises out of the ground into its cell, bottom row first, and the ghost goes. c0 is
 * the panels, c2 the second tone laid on every other row, c1 the ghost lines and the lock flash. The wall is
 * `cols` by `rows` panels of `pw` by `ph` units, centred on the quad: its base is at y = -rows * ph / 2 from the centre.
 */
export const wallPlan = defineShape({
  name: 'tech-wall-plan',
  about: 'A grid wall seen from the side: panels rise out of the ground one by one, each cell first a ghost outline. c0 panels, c1 ghost and flash, c2 the second tone of alternate rows. rise 0..1 is how far the build has got, lock flashes it when done, ghost is how strong the plan lines are.',
  params: { cols: 4, rows: 4, pw: 0.45, ph: 0.34, rise: 0, lock: 0, ghost: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float S = SIZE.y;
  float cols = floor(p_cols + 0.5);
  float rows = floor(p_rows + 0.5);
  vec2 Q = vec2(P.x + cols * p_pw * 0.5, P.y + rows * p_ph * 0.5);
  float c = floor(Q.x / p_pw);
  float r = floor(Q.y / p_ph);
  vec2 hq = vec2(p_pw, p_ph) * 0.5;
  float colOk = step(0.0, c) * step(c, cols - 1.0);
  // The ghost: the outline of this cell, which goes as its panel comes up.
  float rowOk = step(0.0, r) * step(r, rows - 1.0);
  vec2 homeC = vec2((c + 0.5) * p_pw, (r + 0.5) * p_ph);
  vec2 qh = abs(Q - homeC) - hq;
  float dh = length(max(qh, 0.0)) + min(max(qh.x, qh.y), 0.0);
  float keyH = (r * cols + c) / max(cols * rows - 1.0, 1.0);
  float ttH = clamp(p_rise * 1.7 - keyH * 0.7, 0.0, 1.0);
  float gw = max(0.022, 0.9 * PIXEL * S);
  float notPixel = step(PIXEL, 0.0);
  float cells = stroke(dh / S, gw * 0.7 / S) * colOk * rowOk * (1.0 - smoothstep(0.0, 0.3, ttH)) * step(0.0, Q.y) * notPixel;
  vec2 qo = abs(Q - vec2(cols * p_pw * 0.5, rows * p_ph * 0.5)) - vec2(cols * p_pw, rows * p_ph) * 0.5;
  float dOut = length(max(qo, 0.0)) + min(max(qo.x, qo.y), 0.0);
  float outline = stroke(dOut / S, gw / S) * step(0.0, Q.y) * (1.0 - smoothstep(0.75, 1.0, p_rise));
  float ghost = max(cells, outline) * p_ghost;
  // The panels: the one in this cell and the one above it, which may still be sliding up from the ground.
  float best = 1e3;
  vec3 bestCol = c0;
  for (int k = 0; k < 2; k++) {
    float rr = r + float(k);
    float ok = colOk * step(0.0, rr) * step(rr, rows - 1.0);
    float key = (rr * cols + c) / max(cols * rows - 1.0, 1.0);
    float tt = clamp(p_rise * 1.7 - key * 0.7, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - tt, 3.0);
    float off = -(1.0 - e) * p_ph * 1.1;
    vec2 centre = vec2((c + 0.5) * p_pw, (rr + 0.5) * p_ph + off);
    vec2 q = abs(Q - centre) - (hq - vec2(0.015 * p_pw, 0.02 * p_ph));
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    d = max(d, -Q.y);
    d = mix(1e3, d, ok * step(0.001, tt));
    vec3 tone = mix(c0, mix(c0, c2, 0.7), mod(rr, 2.0));
    tone = mix(tone, c1, p_lock * 0.6);
    float pick = step(d, best);
    best = mix(best, d, pick);
    bestCol = mix(bestCol, tone, pick);
  }
  float pc = fill(best / S);
  vec3 inkCol = inked(bestCol, best / S);
  float a = max(pc, ghost);
  vec3 rgb = mix(c1, inkCol, pc / max(a, 0.001));
  return vec4(rgb, a);
}`,
});

/**
 * The bare lot: a strip of ground with a mark (c1) at every grid step along its top, where the walls will stand.
 * c0 is the ground, c1 the marks. `step` is the grid step in units and `ground` the strip's depth in units.
 */
export const lot = defineShape({
  name: 'tech-lot',
  about: 'A strip of bare ground with a mark at every grid step along its top edge: c0 ground, c1 marks. step is the grid step in units, ground how deep the strip is in units.',
  params: { step: 0.45, ground: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float S = SIZE.y;
  float topY = SIZE.y - 0.2;
  vec2 q = abs(P - vec2(0.0, topY - p_ground * 0.5)) - vec2(SIZE.x - 0.3, p_ground * 0.5);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float cell = mod(P.x + p_step * 0.5, p_step) - p_step * 0.5;
  float mark = length(vec2(cell, P.y - (topY - 0.07))) - 0.035;
  vec3 col = mix(c0, c1, max(fillw(mark / S, 0.04), 0.0));
  float a = max(fill(d / S), fillw(mark / S, 0.04));
  return vec4(inked(col, min(d, mark) / S), a);
}`,
});
