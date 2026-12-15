// A walled town of stacked tower houses at dusk, drawn in three layers from one shape: the walls, the white gypsum trim
// round each window, and the lit panes. The last light climbs: each window catches it in turn, left to right, and
// goes dark as the shadow of the lanes rises past its storey. Everything is a function of the layer's time U, and the
// light is out everywhere at both ends of a period, so a loop joins up.
import { defineShape } from '../core/define.ts';

export const gypsumTown = defineShape({
  name: 'gypsum-town',
  about: 'Tower houses side by side, each of a different height, with an arched window in every storey. mode 0 draws the walls, 1 the gypsum trim round the windows, 2 the lit panes.',
  params: { mode: 0, cols: 6, rows: 5, wsize: 1, trim: 1, dusk: 1, shade: 0.4, hot: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float cols = p_cols;
  float rows = p_rows;
  // The grid sits a quarter of a storey above the quad's foot and below its top, so no wall touches the quad's edge.
  float tr = rows + 0.5;
  vec2 q = (uv * 0.5 + 0.5) * vec2(cols, tr) - vec2(0.0, 0.25);
  float cx = clamp(floor(q.x), 0.0, cols - 1.0);
  float cy = clamp(floor(q.y), 0.0, rows - 1.0);
  vec2 f = vec2(q.x - cx, q.y - cy);
  // One cell in units of the quad's half-height, so that distances are the same in x and in y.
  vec2 cell = vec2(2.0 * ASPECT / cols, 2.0 / tr);
  float seed = floor(PLAY * 61.0);
  // Each column is a tower house of its own height: two storeys at least.
  float tall = min(2.0 + floor(hash21(vec2(cx * 0.37 + 0.11, seed * 0.13)) * (rows - 1.0)), rows);

  // Flat styles have no see-through paint: there what is lit shrinks away and the walls are cut by a line that climbs.
  float fl = 1.0 - step(0.2, EDGE);

  // The last light. The shadow's front climbs from the foot of the lanes to the roofs over the second half.
  float h1 = hash21(vec2(cx * 1.37 + 0.5, cy * 2.11 + seed * 0.07));
  float yc = q.y / rows;
  float ys = -0.2 + 1.55 * smoothstep(p_shade, p_shade + 0.5, U);

  // ---- the walls
  float grow = smoothstep(0.0, 0.14, U);
  float body = mix(1.0, grow, fl);
  float widthK = mix(0.55, 1.0, clamp(p_dusk / 1.5, 0.0, 1.0));
  float halfW = 0.46 * mix(1.0, widthK, fl);
  float dx = (abs(f.x - 0.5) - halfW) * cell.x;
  float dy = (q.y - tall * body) * cell.y;
  float dWall = max(max(dx, dy), -q.y * cell.y);
  float lightWall = mix(smoothstep(ys - 0.02, ys + 0.2, yc), step(ys, yc), fl);
  float wallA = mix(grow * 0.7 * p_dusk, step(0.02, grow), fl) * lightWall;
  // The wall is brightest at the front of the light, and a ledge of the second colour marks each storey.
  float front = 1.0 - smoothstep(0.0, 0.3, abs(yc - (ys + 0.12)));
  float ledge = step(f.y, 0.16);
  float wt = clamp(0.15 + 0.6 * front + 0.5 * ledge, 0.0, 1.0);
  vec3 wallRgb = mix(c0, c1, mix(wt, max(ledge, step(0.45, front)), fl));
  vec4 walls = vec4(inked(wallRgb, dWall), fill(dWall) * wallA);

  // ---- the windows
  float tIn = 0.03 + 0.16 * (cx / max(cols - 1.0, 1.0)) + 0.05 * h1;
  float caught = smoothstep(tIn, tIn + 0.1, U);
  float yN = (cy + 0.5) / rows;
  float lit = smoothstep(ys - 0.04, ys + 0.1 + 0.05 * h1, yN);
  float b = caught * lit;
  float has = step(cy + 1.0, tall + 0.01) * step(0.18, hash21(vec2(cx * 2.3 + 0.7, cy * 1.9 + seed * 0.11)));
  float sc = mix(1.0, max(b, 0.02), fl);
  vec2 pu = (f - 0.5) * cell / sc;
  float hw = 0.27 * cell.x * p_wsize;
  float hh = 0.36 * cell.y * p_wsize;
  // An arched window: a box with a half circle on top.
  vec2 a = vec2(abs(pu.x), pu.y);
  float dBox = max(a.x - hw, max(-hh - a.y, a.y - (hh - hw)));
  float dArc = length(vec2(a.x, a.y - (hh - hw))) - hw;
  float dw = min(dBox, dArc) * sc;
  float on = has * mix(b, step(0.04, b), fl);

  // ---- the trim: a band of white gypsum round the opening, and a lintel line across its crown
  float tw = max(p_trim * 0.07 * cell.x, 1.5 * PIXEL);
  float dTrim = max(-dw, dw - tw * sc);
  vec3 trimRgb = inked(mix(c0, c1, clamp(dw / max(tw * sc, 0.0001), 0.0, 1.0) * 0.8), dTrim * max(1.0, 0.1 / max(tw, 0.0001)));
  vec4 trim = vec4(trimRgb, fillw(dTrim, 0.03) * on);

  // ---- the pane: warm at its edge, hot at its centre
  float heart = smoothstep(0.0, hw * sc, -dw);
  vec3 paneRgb = inked(mix(c0, c1, clamp(p_hot * (0.2 + 0.6 * heart), 0.0, 1.0)), dw);
  vec4 pane = vec4(paneRgb, fill(dw) * on);

  float m1 = step(0.5, p_mode);
  float m2 = step(1.5, p_mode);
  return mix(mix(walls, trim, m1), pane, m2);
}`,
});
