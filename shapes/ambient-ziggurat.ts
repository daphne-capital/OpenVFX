// A stepped temple tower seen from the front and a little above, with the flanking ramp and the court around it, the
// shadow the sun throws from the left, and the sun itself.
//
// The scene is worked out in units (1 unit is about one character), not in the quad's own coordinates: `q` is the
// half-size of the square the layer covers, so a layer drawn smaller by its `size` draws the whole scene smaller.
// Ground is y = 0 at the middle of the court. The view is flattened: a step of depth z shows as z * K on screen, a step
// of height h as h. Every layer uses the same numbers, so the tower, ramp, court and shadow always agree.
//
// Nothing here reads SEED or T. The only motion is the sun's rays (U), which turn a whole number of rays per layer
// period, so a looping layer has no jump at its seam.
import { defineShape } from '../core/define.ts';

const PARAMS = {
  /** Half-size of the square the layer covers, in units. */
  q: 2.7,
  /** Where the middle of that square is, in units. */
  ox: 0,
  oy: 1.15,
  /** Half-width of the lowest terrace, in units. */
  width: 1.2,
  /** Number of terraces, rounded. */
  terr: 4,
  /** Height of one terrace. */
  rise: 0.36,
  /** Length of the ramp along the ground. */
  run: 0.8,
  /** Tangent of the sun's height above the horizon: how long the shadows are. */
  tan: 1.9,
  /** How dark the shadow is, 0..1. */
  depth: 0.6,
  /** Rows of brick on a terrace wall; 0 is a plain wall. */
  course: 3,
  /** Height of the small shrine on the top terrace as a share of a terrace; 0 for none. */
  shrine: 1,
  /** The theme's mark weight (fx.look.chunk): thickness of drawn lines. */
  mark: 1,
};

// Geometry the four layers share. The tower is a stack of boxes, each narrower and shallower than the one below. The
// shrine is one more, on top. j counts from the bottom.
const COMMON = `
const float K = 0.45;
float sdBox(vec2 p, vec2 h) {
  vec2 d = abs(p) - h;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float nBox() { return p_terr + (p_shrine > 0.02 ? 1.0 : 0.0); }
float tierW(float j) { return p_width * (1.0 - 0.6 * j / p_terr); }
float tierD(float j) { return 0.62 * p_width * (1.0 - 0.5 * j / p_terr); }
float boxW(float j) { return j < p_terr - 0.5 ? tierW(j) : 0.42 * tierW(p_terr - 1.0); }
float boxD(float j) { return j < p_terr - 0.5 ? tierD(j) : 0.5 * tierD(p_terr - 1.0); }
float boxB(float j) { return min(j, p_terr) * p_rise; }
float boxT(float j) { return j < p_terr - 0.5 ? (j + 1.0) * p_rise : p_terr * p_rise + 0.8 * p_rise * p_shrine; }
float rampW() { return 0.4 * p_width; }
float rampH(float x) { return p_rise * clamp(1.0 - (x - p_width) / p_run, 0.0, 1.0); }
float courtZ() { return 0.62 * p_width + 0.55; }
float courtL() { return p_width + 0.9; }
float courtR() { return p_width + p_run + 0.65; }
// Edges of a scene this detailed are softened over a small share of the quad, or the theme's own softness would blur the brick away.
float crisp(float d) { return fillw(d, 0.08); }
vec2 scenePoint(vec2 uv) { return uv * p_q + vec2(p_ox, p_oy); }
// Straight-alpha "top over under".
vec4 over(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = a > 0.0001 ? (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / a : top.rgb;
  return vec4(c, a);
}
// Signed distance (units) to the shadow the tower throws on a surface at height h: negative inside it. The sun is at
// the left, so a point is in shadow when a box that rises above it stands between it and the sun: to the right of
// that box, and no farther than the box's height over the point reaches along the ground.
float shadowDist(float x, float z, float h) {
  float best = 1000.0;
  float cot = 1.0 / max(p_tan, 0.05);
  for (int i = 0; i < 8; i++) {
    float j = float(i);
    float top = boxT(j);
    if (j < nBox() && top > h + 0.001) {
      float xr = boxW(j);
      float reach = xr + (top - h) * cot;
      float dx = max(xr - x, x - reach);
      float dz = (abs(z) - boxD(j)) * K;
      best = min(best, max(dx, dz));
    }
  }
  return best;
}
`;

const scene = (name: string, about: string, body: string) =>
  defineShape({ name, about, params: PARAMS, thin: '', glsl: COMMON + body });

/** The court: a paved slab the tower stands on. c0 paving, c1 the slab's edge and joints, c2 the lit front edge. */
export const zigguratCourt = scene(
  'ziggurat-court',
  'The paved court under a stepped tower: c0 paving, c1 the slab edge and joint lines, c2 the lit front edge.',
  `
vec4 shape(vec2 uv) {
  vec2 P = scenePoint(uv);
  float zc = courtZ(), l = courtL(), r = courtR();
  float cx = 0.5 * (r - l), hx = 0.5 * (l + r);
  float dTop = sdBox(P - vec2(cx, 0.0), vec2(hx, K * zc)) / p_q;
  float dEdge = sdBox(P - vec2(cx, -K * zc - 0.07), vec2(hx, 0.07)) / p_q;
  float lw = 0.012 * p_mark;
  float lx = abs(fract(P.x / 0.6 + 0.5) - 0.5) * 0.6 / p_q;
  float lz = abs(fract(P.y / (0.6 * K) + 0.5) - 0.5) * 0.6 * K / p_q;
  float joint = max(stroke(lx, lw), stroke(lz, lw));
  vec3 paving = mix(c0, c1, 0.4 * joint);
  float lip = stroke((P.y - (-K * zc)) / p_q, lw * 1.3);
  paving = mix(paving, c2, lip * 0.8);
  vec4 edge = vec4(inked(c1, dEdge), crisp(dEdge));
  vec4 top = vec4(inked(paving, dTop), crisp(dTop));
  return over(top, edge);
}`,
);

/** The ramp that climbs the side of the tower. c0 its surface, c1 its side and steps, c2 the lit edge. */
export const zigguratRamp = scene(
  'ziggurat-ramp',
  'The ramp flanking a stepped tower: c0 the sloping surface, c1 its side wall and steps, c2 the lit front edge.',
  `
vec4 shape(vec2 uv) {
  vec2 P = scenePoint(uv);
  float w = p_width, rw = rampW();
  float hp = rampH(clamp(P.x, w, w + p_run));
  float z = (P.y - hp) / K;
  float dx = max(w - P.x, P.x - w - p_run);
  float dTop = max(dx, (abs(z) - rw) * K) / p_q;
  // The side wall under the front edge: from the ground up to the edge, which falls away along the ramp.
  float dSide = max(dx, max(-K * rw - P.y, P.y - (-K * rw + hp))) / p_q;
  float lw = 0.012 * p_mark;
  float stair = abs(fract((P.x - w) / 0.2 + 0.5) - 0.5) * 0.2 / p_q;
  vec3 surf = mix(c0, c1, 0.55 * stroke(stair, lw));
  float lip = stroke((P.y - (-K * rw + hp)) / p_q, lw * 1.3);
  surf = mix(surf, c2, lip * 0.8);
  vec4 side = vec4(inked(mix(c1, c0, 0.15), dSide), crisp(dSide));
  vec4 top = vec4(inked(surf, dTop), crisp(dTop));
  return over(top, side);
}`,
);

/** The tower. c0 the terrace tops, c1 the walls and brick courses, c2 the lit lip of each terrace. */
export const zigguratTower = scene(
  'ziggurat-tower',
  'A stepped temple tower with a shrine on top: c0 the terrace tops, c1 the brick walls, c2 the lit edge of each terrace.',
  `
vec4 shape(vec2 uv) {
  vec2 P = scenePoint(uv);
  vec4 res = vec4(0.0);
  float lw = 0.012 * p_mark;
  for (int i = 0; i < 8; i++) {
    float j = float(i);
    float on = j < nBox() ? 1.0 : 0.0;
    float w = boxW(j), d = boxD(j), b = boxB(j), t = boxT(j);
    float hgt = max(t - b, 0.001);
    float yWall = -K * d + 0.5 * (b + t);
    float dWall = sdBox(P - vec2(0.0, yWall), vec2(w, 0.5 * hgt)) / p_q;
    float dTop = sdBox(P - vec2(0.0, t), vec2(w, K * d)) / p_q;
    vec3 wall = c1;
    if (p_course > 0.5) {
      float rows = floor(p_course + 0.5);
      float s = (P.y - (-K * d + b)) / hgt * rows;
      float row = floor(s);
      float course = abs(s - floor(s + 0.5)) * hgt / rows / p_q;
      float bw = 0.34;
      float joint = abs(fract(P.x / bw + 0.5 * mod(row, 2.0)) - 0.5) * bw / p_q;
      float mortar = max(stroke(course, lw) * step(0.5, s) * step(s, rows - 0.5), stroke(joint, lw * 0.8));
      wall = mix(c1, c0, 0.45 * mortar);
    }
    float lip = stroke((P.y - (t - K * d)) / p_q, lw * 1.3);
    vec3 topc = mix(c0, c2, lip * 0.8);
    res = over(vec4(inked(wall, dWall), crisp(dWall) * on), res);
    res = over(vec4(inked(topc, dTop), crisp(dTop) * on), res);
  }
  return res;
}`,
);

/**
 * The shadow of the tower on the surfaces the sun reaches: the terrace tops, the ramp and the court. It works out
 * which surface is on top at each point, then darkens that surface's own colour where the shadow falls. c0 for the
 * terrace tops and the ramp, c1 for the court, c2 tints the shadow.
 */
export const zigguratShadow = scene(
  'ziggurat-shadow',
  'The shadow a stepped tower throws to the right on its terraces, ramp and court. c0 tops and ramp, c1 court, c2 tints the shade.',
  `
vec4 shape(vec2 uv) {
  vec2 P = scenePoint(uv);
  float kind = 0.0;  // 0 nothing, 1 a surface the shadow falls on, 2 a wall
  float own = 1000.0;
  float h = 0.0;
  float z = 0.0;
  vec3 base = c0;
  for (int i = 0; i < 8; i++) {
    float j = float(nBox()) - 1.0 - float(i);
    float live = (j >= 0.0 && kind < 0.5) ? 1.0 : 0.0;
    float t = boxT(j);
    float dTop = sdBox(P - vec2(0.0, t), vec2(boxW(j), K * boxD(j)));
    if (live > 0.5 && dTop < 0.0) { kind = 1.0; own = dTop; h = t; z = (P.y - t) / K; }
    float dWall = sdBox(P - vec2(0.0, -K * boxD(j) + 0.5 * (boxB(j) + t)), vec2(boxW(j), 0.5 * max(t - boxB(j), 0.001)));
    if (live > 0.5 && kind < 0.5 && dWall < 0.0) { kind = 2.0; }
  }
  if (kind < 0.5) {
    float w = p_width, rw = rampW();
    float hp = rampH(clamp(P.x, w, w + p_run));
    float zr = (P.y - hp) / K;
    float dx = max(w - P.x, P.x - w - p_run);
    float dRamp = max(dx, (abs(zr) - rw) * K);
    if (dx < 0.0 && abs(zr) < rw) { kind = 1.0; own = dRamp; h = hp; z = zr; }
    else if (dx < 0.0 && zr < -rw && P.y > -K * rw) { kind = 2.0; }
  }
  if (kind < 0.5) {
    float zc = courtZ(), l = courtL(), r = courtR();
    float dCourt = sdBox(P - vec2(0.5 * (r - l), 0.0), vec2(0.5 * (l + r), K * zc));
    if (dCourt < 0.0) { kind = 1.0; own = dCourt; h = 0.0; z = P.y / K; base = c1; }
  }
  if (kind != 1.0) return vec4(0.0);
  float ds = shadowDist(P.x, z, h);
  float cover = crisp(max(own, ds) / p_q);
  vec3 dark = mix(base * 0.34, c2 * 0.4, 0.4);
  return vec4(mix(base, dark, p_depth), cover);
}`,
);

/**
 * The sun: a hot disc with rays and a soft halo. c0 the disc, c1 the rays, c2 the halo. radius and len are shares of
 * the quad's half-size; `rays` is rounded and 0 leaves a plain disc. The rays turn one ray's width every period.
 */
export const zigguratSun = defineShape({
  name: 'ziggurat-sun',
  about: 'A sun: c0 hot disc, c1 rays, c2 halo. radius and len are fractions of the quad half-size; 0 rays is a plain disc.',
  params: { radius: 0.26, len: 0.26, rays: 10, bloom: 1, sharp: 1.6, turn: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float n = floor(p_rays + 0.5);
  float edge = p_radius * 1.05;
  if (n > 0.5) {
    float cell = 6.2831853 / n;
    float a = atan(uv.y, uv.x) + U * cell * p_turn;
    float f = abs(fract(a / cell) - 0.5) * 2.0;
    edge += p_len * pow(max(1.0 - f, 0.0), p_sharp);
  }
  float d = r - edge;
  float a = max(fill(d), EDGE * p_bloom * 0.55 * halo(max(d, 0.0), 0.4));
  vec3 rgb = mix(c0, c1, smoothstep(p_radius * 0.6, p_radius * 1.1, r));
  rgb = mix(rgb, c2, smoothstep(0.0, 0.25, d));
  return vec4(inked(rgb, d), a);
}`,
});
