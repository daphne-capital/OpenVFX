// Shapes for impact.board-break-splinter-burst: the steel clamp rack with biting jaws, each grained larch plank that
// slides in, shows the dark clamp-bite seam and splits into jagged hinged halves, and the central break fracture burst.
import { defineShape } from '../core/define.ts';

/** Steel clamp rack with twin jaws, lower tie-rail, clamp bolts and biting teeth that cinch inward on lock. */
export const clampRack = defineShape({
  name: 'clamp-rack',
  about: 'A steel clamp rack framing stacked planks: c0 steel body, c1 lock glint and pressure glow, c2 clamp jaws and bolts.',
  params: { span: 0.58, height: 0.42, bite: 0.5, click: 0, open: 1 },
  glsl: `float crBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - (b - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  if (p_open < 0.05) return vec4(0.0);
  float sc = p_open;
  // Mirror horizontally so left and right steel clamp uprights match cleanly with wide UV margins.
  vec2 pm = vec2(abs(uv.x), uv.y);
  float xJaw = p_span * sc;
  float hJaw = p_height * sc;
  float cinch = 0.085 * p_bite * sc;

  // Main vertical steel clamp upright.
  float dPost = crBox(pm - vec2(xJaw, 0.0), vec2(0.072, hJaw + 0.115 * sc), 0.018 * sc);

  // Top and bottom steel clamp bite jaws reaching inward over the plank ends.
  float dTopJaw = crBox(pm - vec2(xJaw - 0.055 * sc - cinch * 0.55, hJaw + 0.068 * sc), vec2(0.115 * sc + cinch * 0.55, 0.048 * sc), 0.014 * sc);
  float dBotJaw = crBox(pm - vec2(xJaw - 0.055 * sc - cinch * 0.55, -hJaw - 0.068 * sc), vec2(0.115 * sc + cinch * 0.55, 0.048 * sc), 0.014 * sc);

  // Outer tightening clamp screw/bolt knob on the side of each upright.
  float dBolt = crBox(pm - vec2(xJaw + 0.084 * sc, 0.0), vec2(0.044 * sc, 0.078 * sc), 0.016 * sc);

  // Rigid horizontal lower steel tie-rail joining the two clamp posts beneath the stack.
  float dRail = crBox(uv - vec2(0.0, -hJaw - 0.13 * sc), vec2(xJaw + 0.06 * sc, 0.036 * sc), 0.012 * sc);

  float dJaws = min(min(dTopJaw, dBotJaw), dBolt);
  float dFrame = min(dPost, dRail);
  float d = min(dFrame, dJaws);

  // Crisp metallic bevel shading on the steel posts, accent on the biting jaws/bolts, bright lock glint on click.
  float metal = mix(1.18, 0.78, smoothstep(-0.07 * sc, 0.07 * sc, pm.x - xJaw));
  vec3 steel = clamp(c0 * metal, 0.0, 1.0);
  float isJaw = step(dJaws, dFrame + 0.004);
  vec3 col = mix(steel, c2, isJaw * 0.90);

  // Bright metallic compression glint right along the inner jaw faces when each plank locks or clamps bite.
  float innerFace = smoothstep(0.18 * sc, 0.0, abs(pm.x - (xJaw - 0.08 * sc - cinch))) * smoothstep(hJaw + 0.17 * sc, 0.0, abs(uv.y));
  float glint = clamp(p_click * 0.95 + p_bite * 0.42, 0.0, 1.0) * innerFace;
  col = mix(col, c1, glint);

  float a = max(fillw(d, 0.58), EDGE * (0.34 + 0.36 * p_click + 0.12 * p_bite) * halo(max(d, 0.0), 0.11));
  float inkD = d * max(1.0, 0.10 / max(0.038 * sc, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});

/** One grained larch plank that slides level into the clamp rack, shows a dark bite seam, and splits into jagged halves. */
export const larchPlank = defineShape({
  name: 'larch-plank',
  about: 'A grained larch board with a dark underside clamp-bite seam that splits cleanly into two jagged hinged halves: c0 wood body, c1 grain/splinter highlight, c2 clamp-bite stress.',
  params: { halfW: 0.54, halfH: 0.075, grain: 0.65, seam: 0, split: 0, open: 1 },
  glsl: `float lpHalf(vec2 uv, float side, float hw, float hh, float sp, float sc, out vec2 loc) {
  // Pivot around the clamped outer end so the snapped center hinges cleanly outward as sp goes 0 -> 1.
  float pivotX = side * hw;
  float ang = side * sp * 0.62;
  float ca = cos(ang);
  float sa = sin(ang);
  vec2 p = uv - vec2(pivotX, 0.0);
  // Rotate and slightly separate the broken halves outward along x.
  vec2 pr = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  pr.x += pivotX - side * sp * 0.09 * sc;
  loc = pr;

  // Jagged wood-grain splinter teeth along the snapped centre break (x = 0) once split begins.
  float jag = sin(pr.y * 92.0 + SEED * 31.0) * 0.022 + sin(pr.y * 175.0 - SEED * 17.0) * 0.011;
  float innerCut = -side * pr.x + jag * clamp(sp * 3.5, 0.0, 1.0) * sc;
  float outerCut = side * pr.x - hw;
  float xDist = max(innerCut, outerCut);
  float yDist = abs(pr.y) - hh;
  vec2 dVec = max(vec2(xDist, yDist), 0.0);
  float rad = 0.014 * sc;
  return length(dVec) + min(max(xDist, yDist), 0.0) - rad;
}
vec4 shape(vec2 uv) {
  if (p_open < 0.05) return vec4(0.0);
  float sc = p_open;
  float hw = p_halfW * sc;
  float hh = p_halfH * sc;

  vec2 locL;
  vec2 locR;
  float dL = lpHalf(uv, -1.0, hw, hh, p_split, sc, locL);
  float dR = lpHalf(uv, 1.0, hw, hh, p_split, sc, locR);
  float useR = step(dR, dL);
  float d = min(dL, dR);
  vec2 loc = mix(locL, locR, useR);

  // Horizontal larch annual grain bands running smoothly along the plank length.
  float gWarp = sin(loc.x * 9.0 + SEED * 19.0) * 0.016;
  float gWave = 0.5 + 0.5 * sin((loc.y + gWarp) * 68.0 + SEED * 13.0);
  float gFine = 0.5 + 0.5 * sin((loc.y - gWarp * 0.7) * 140.0 + loc.x * 5.0);
  float grainMix = (gWave * 0.68 + gFine * 0.32) * p_grain;

  // Warm wood shading: bright larch body (c0), contrasting grain bands (c1), crisp top-edge highlight.
  vec3 grainDark = c0 * (1.0 - 0.30 * p_grain);
  vec3 grainLight = mix(c0, c1, 0.78);
  vec3 col = mix(grainDark, grainLight, grainMix);
  float topHighlight = smoothstep(hh * 0.3, hh * 0.95, loc.y);
  col = mix(col, mix(c0, c1, 0.85), topHighlight * 0.32);

  // Thin dark seam along the underside of every plank edge and clamp-bite notches once seated level.
  float seamThick = (0.026 + 0.034 * clamp(p_seam, 0.0, 1.0)) * sc;
  float underEdge = smoothstep(-hh + seamThick, -hh + 0.004 * sc, loc.y);
  float biteEnds = smoothstep(hw - (0.12 + 0.06 * p_seam) * sc, hw - 0.02 * sc, abs(loc.x));
  float seamMask = clamp(underEdge * (0.76 + 0.24 * biteEnds) + biteEnds * 0.42, 0.0, 1.0) * clamp(p_seam, 0.0, 1.0);
  col = mix(col, c0 * 0.14, seamMask * 0.92);

  // Stress highlight near the clamp bite notches and bright splintered fresh-wood edge at the centre break.
  float freshSplit = smoothstep(0.085 * sc, 0.0, abs(loc.x)) * clamp(p_split * 3.0 + p_seam * 0.35, 0.0, 1.0);
  col = mix(col, c2, clamp(biteEnds * p_seam * 0.52, 0.0, 1.0));
  col = mix(col, c1, clamp(freshSplit * 0.86, 0.0, 1.0));

  float a = max(fillw(d, 0.50), EDGE * (0.30 + 0.28 * clamp(p_split * 2.0, 0.0, 1.0)) * halo(max(d, 0.0), 0.10));
  float inkD = d * max(1.0, 0.10 / max(hh * 0.72, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});

/** Central board-break fracture burst: vertical splitting cleft plus sharp radial wood-snap rays. */
export const breakCrack = defineShape({
  name: 'break-crack',
  about: 'A sharp vertical fracture cleft and radial snap starburst at the board break: c0 outer rays, c1 main cleft, c2 hot core.',
  params: { radius: 0.65, width: 0.12, spikes: 8 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = EDGE < 0.2 ? 1.2 * px : 0.005;
  if (p_width < minW || p_radius < 0.04) return vec4(0.0);

  // Sharp vertical strike cleft running down the plank stack centre.
  float cleftH = p_radius * 0.92;
  float yFrac = clamp(abs(uv.y) / max(cleftH, 0.05), 0.0, 1.0);
  float cleftW = p_width * 0.52 * (1.0 - 0.75 * yFrac);
  float zig = sin(uv.y * 34.0 + SEED * 27.0) * p_width * 0.22;
  float dCleft = max(abs(uv.x - zig) - cleftW, abs(uv.y) - cleftH);

  // Crisp radial snap starburst around the break point.
  float r = length(uv);
  float turn = atan(uv.y, uv.x) / 6.2831853 + SEED;
  float cell = floor(turn * p_spikes);
  float s = abs(fract(turn * p_spikes) - 0.5) * 2.0;
  float len = 0.62 + 0.38 * hash21(vec2(cell, floor(SEED * 83.0)));
  float starR = mix(0.14, len, pow(1.0 - s, 2.5)) * p_radius;
  float dStar = r - starR;

  float d = min(dCleft, dStar);

  float core = smoothstep(p_radius * 0.42, 0.0, r);
  float isCleft = step(dCleft, dStar + 0.004);
  vec3 col = mix(c0, c1, clamp(isCleft * 0.8 + smoothstep(p_radius * 0.75, p_radius * 0.15, r) * 0.45, 0.0, 1.0));
  col = mix(col, c2, core * 0.88);

  float a = max(fill(d), EDGE * 0.55 * halo(max(d, 0.0), p_width * 1.4 + 0.04));
  float inkD = d * max(1.0, 0.11 / max(p_width * 0.45, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});
