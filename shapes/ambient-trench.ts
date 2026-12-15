// An excavation trench seen from the side, lit by one lantern: rows of clay bust figures standing in the earth, the
// pool of lantern light on the packed floor, the long shadows the figures throw along it, and the paper lantern.
//
// The first three shapes (pool, shadows, figures) share one layout and one set of inputs, so the layers a play draws
// with the same numbers line up: the same figures in the same places, lit by the lantern at the same spot. Coordinates
// inside are in effect units (uv times SIZE), y up; row 0 is the front row, and each row behind stands a little
// higher and smaller, offset half a place when its number is odd.
//
// Nothing here reads T or SEED: every term follows the inputs the effect animates, which repeat each period.
import { defineShape } from '../core/define.ts';

// Inputs the pool, the shadows and the figures all read.
const LAYOUT = {
  /** Lantern position, effect units. */
  lx: 0,
  ly: 0.5,
  /** Figures in the front row; rows behind have one less on every second row. Rounded. */
  n: 7,
  /** Rows of figures, 1..3. Rounded. */
  rows: 2,
  /** Distance between neighbouring figures in a row. */
  gap: 1,
  /** How far the lantern's light reaches, units. */
  reach: 2.2,
  /** Shadow length multiplier. */
  len: 1,
  /** 1 draws with no see-through paint (pass 1 where fx.look.solid > 0): parts rise and thin instead of fading. */
  solid: 0,
  /** Ground line of the front row, effect units. */
  yb: -0.7,
  /** 1 is everything lit as the lantern lights it; toward 0 the light goes out (the release). */
  fade: 1,
};

const COMMON = `
const float TR_STEP = 0.34;
float trN(float j) { return max(1.0, floor(p_n + 0.5) - mod(j, 2.0)); }
float trX(float j, float i) { return (i - (trN(j) - 1.0) * 0.5) * p_gap; }
float trBase(float j) { return p_yb + TR_STEP * j; }
float trScale(float j) { return 1.0 - 0.1 * j; }
// How much of the lantern's light reaches a point: 1 beside it, 0 beyond the reach.
float trLit(float x, float y) {
  float d = length(vec2(x - p_lx, y - p_ly));
  return pow(clamp(1.0 - d / p_reach, 0.0, 1.0), 1.4) * p_fade;
}
// A clay bust, standing at the origin and cut off at the ground line: shoulders in armour, a neck, a head with a
// topknot. About 0.76 wide and 1.3 high.
float trBust(vec2 p) {
  // Sloping shoulders: a wide rounded body that narrows toward the neck.
  vec2 b = abs(p - vec2(0.0, 0.14)) - vec2(0.2, 0.12);
  float sh = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - 0.17;
  sh = max(sh, (p.y - 0.4) * 0.6 + (abs(p.x) - 0.15) * 0.8 - 0.1);
  float neck = max(abs(p.x) - 0.1, abs(p.y - 0.5) - 0.12);
  vec2 hq = (p - vec2(0.0, 0.82)) / vec2(0.27, 0.34);
  float head = (length(hq) - 1.0) * 0.27;
  float bun = length(p - vec2(0.02, 1.22)) - 0.1;
  return min(min(sh, neck), min(head, bun));
}
vec4 trOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const trenchFigures = defineShape({
  name: 'trench-figures',
  about:
    'Rows of clay bust figures lit by a lantern: c0 the clay, c1 where the light falls on it, c2 the hot highlight. ' +
    'Figures far from the lantern are a faint dark shape; the light lifts them out (alpha in soft styles, rising from the ground in flat ones).',
  params: { ...LAYOUT },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float S = clamp(p_solid, 0.0, 1.0);
  float rows = floor(p_rows + 0.5);
  float detail = 0.4 / SIZE.y;
  vec4 acc = vec4(0.0);
  for (int jj = 0; jj < 3; jj++) {
    float j = 2.0 - float(jj);
    float on = step(j, rows - 0.5);
    float nj = trN(j);
    float sc = trScale(j);
    float yb = trBase(j);
    float k = clamp(floor(q.x / p_gap + (nj - 1.0) * 0.5 + 0.5), 0.0, nj - 1.0);
    float xc = trX(j, k);
    vec2 p = (q - vec2(xc, yb)) / sc;
    float lit = trLit(xc, yb + 0.6 * sc);
    float vis = smoothstep(0.02, 0.35, lit);
    // The ground line cuts the bust; in a flat style the figure also rises out of it as the light comes, and the part
    // above that height is not drawn.
    float dU = max(trBust(p), -p.y);
    float rise = vis * 1.45;
    dU = mix(dU, max(dU, p.y - rise), S);
    float d = dU * sc / SIZE.y;
    float cover = fillw(d, detail) * mix(0.05 + 0.95 * vis, step(0.03, vis), S);
    // Light from the side the lantern is on, a little more from above.
    float dx = xc - p_lx;
    float toward = clamp(-dx / 0.6, -1.0, 1.0);
    float side = 0.5 + 0.5 * clamp(p.x * toward / 0.3, -1.0, 1.0);
    float top = clamp(p.y / 1.2, 0.0, 1.0);
    float shade = lit * (0.3 + 0.7 * side) * (0.8 + 0.3 * top);
    vec3 col = mix(c0 * 0.55, mix(c0, c1, 0.7), clamp(shade * 1.7, 0.0, 1.0));
    float face = smoothstep(0.58, 0.72, p.y) * (1.0 - smoothstep(1.12, 1.22, p.y));
    col = mix(col, c2, clamp((shade - 0.4) * 1.6, 0.0, 1.0) * (0.25 + 0.5 * face));
    // Features: eyes, mouth, and bands of armour across the chest, darker clay.
    float eyes = length(vec2(abs(p.x) - 0.095, p.y - 0.86)) - 0.033;
    float mouth = max(abs(p.x) - 0.065, abs(p.y - 0.7) - 0.016);
    float bands = min(abs(p.y - 0.1), abs(p.y - 0.26)) - 0.018;
    bands = max(bands, abs(p.x) - 0.3);
    float seam = max(abs(p.x) - 0.012, abs(p.y - 0.22) - 0.2);
    float marks = max(max(fillw(min(eyes, mouth) * sc / SIZE.y, 0.05), 0.0),
      max(fillw(min(bands, seam) * sc / SIZE.y, 0.08), 0.0) * (1.0 - face));
    col = mix(col, col * 0.45, marks * 0.8 * step(0.04, vis));
    acc = trOver(vec4(inked(col, d), cover * on), acc);
  }
  return acc;
}`,
});

export const trenchShadows = defineShape({
  name: 'trench-shadows',
  about:
    'The long shadows the trench figures throw along the floor, away from the lantern: c0 darkened. Same inputs as ' +
    'trenchFigures; each shadow ends in the stretched shape of its head.',
  params: { ...LAYOUT },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float S = clamp(p_solid, 0.0, 1.0);
  float rows = floor(p_rows + 0.5);
  float side = q.x >= p_lx ? 1.0 : -1.0;
  float dBest = 1e3;
  float worth = 0.0;
  float along = 0.0;
  for (int jj = 0; jj < 3; jj++) {
    float j = float(jj);
    float on = step(j, rows - 0.5);
    float nj = trN(j);
    float sc = trScale(j);
    float yb = trBase(j);
    float k0 = clamp(floor(q.x / p_gap + (nj - 1.0) * 0.5 + 0.5), 0.0, nj - 1.0);
    for (int m = 0; m < 5; m++) {
      float kr = k0 - side * float(m);
      float k = clamp(kr, 0.0, nj - 1.0);
      float xc = trX(j, k);
      float dx = xc - p_lx;
      float vis = smoothstep(0.02, 0.35, trLit(xc, yb + 0.6 * sc));
      float valid = on * step(abs(kr - k), 0.1) * step(0.001, dx * side) * step(0.02, vis);
      // Longer the further to the side the lantern is, short when it is overhead; kept inside the quad.
      float L = p_len * 1.2 * sc * (0.3 + 1.1 * smoothstep(0.1, 2.4, abs(dx)));
      L = min(L, max(0.3, SIZE.x - 0.12 - xc * side));
      float s = (q.x - xc) * side;
      float t = clamp(s / L, 0.0, 1.0);
      float yc = yb - 0.16 * sc;
      float r = mix(0.17, 0.09, t) * sc * mix(1.0, 0.45 + 0.55 * sqrt(vis), S);
      float band = max(abs(q.y - yc) - r, max(-(s + 0.25 * sc), s - L));
      float bulb = length(vec2((s - L) / (0.2 * sc), (q.y - yc) / (0.11 * sc))) - 1.0;
      bulb = bulb * 0.11 * sc * mix(1.0, 0.45 + 0.55 * sqrt(vis), S);
      float d = min(band, bulb);
      if (valid > 0.5 && d < dBest) { dBest = d; worth = vis; along = t; }
    }
  }
  float cover = fillw(dBest / SIZE.y, 0.1) * mix(worth * 0.8 * (1.0 - 0.45 * along), step(0.05, worth), S);
  return vec4(inked(c0 * 0.22, dBest / SIZE.y), cover * step(dBest, 1e2));
}`,
});

export const trenchPool = defineShape({
  name: 'trench-pool',
  about:
    'The lantern\'s light lying on the packed earth of the trench floor, an ellipse under the lantern: c0 the lit earth, ' +
    'c1 hot at its centre, c2 the grain and clods. Same inputs as trenchFigures.',
  params: { ...LAYOUT, /** Strength of the earth grain, 0..1. */ grain: 1 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float S = clamp(p_solid, 0.0, 1.0);
  float rows = floor(p_rows + 0.5);
  float rx = max(0.6, min(p_reach * 1.15, SIZE.x - 0.05 - abs(p_lx)));
  float ry = 0.62 + 0.17 * (rows - 1.0);
  vec2 c = vec2(p_lx, p_yb + 0.17 * (rows - 1.0) - 0.1);
  float e = length((q - c) / vec2(rx, ry));
  float dE = (e - 1.0) * ry / SIZE.y;
  float clods = fbm(q * vec2(3.2, 5.0) + 4.1);
  float fine = vnoise(q * vec2(11.0, 16.0));
  float grain = clamp((clods - 0.35) * 1.8 + (fine - 0.5) * 0.5, 0.0, 1.0) * p_grain;
  float core = pow(clamp(1.0 - e, 0.0, 1.0), 2.0) * p_fade;
  // Soft: light that thins toward the edge, scattered with grain. Flat: three hard bands of earth.
  float soft = pow(clamp(1.0 - e, 0.0, 1.0), 1.3) * (0.6 + 0.4 * (1.0 - grain * 0.7)) * p_fade;
  vec3 colSoft = mix(mix(c0, c2, 0.25 + grain * 0.5), c1, core * 0.85);
  float flatE = e + (grain - 0.5) * 0.28 * p_grain;
  vec3 colFlat = flatE < 0.28 ? mix(c0, c1, 0.45) : (flatE < 0.58 ? c0 : c2);
  float shrunk = 1.0 - (1.0 - clamp(p_fade, 0.0, 1.0)) * 0.7;
  float dFlat = (e - shrunk) * ry / SIZE.y;
  float cover = mix(fillw(dE, 0.3) * soft, fillw(dFlat, 0.3) * step(0.03, p_fade), S);
  vec3 col = mix(colSoft, colFlat, S);
  return vec4(inked(col, mix(dE, dFlat, S)), cover);
}`,
});

export const paperLantern = defineShape({
  name: 'paper-lantern',
  about:
    'A hanging paper lantern with ribs, caps, a carrying pole running off the top and a tassel: c0 the lit paper, c1 the ' +
    'flame at its heart, c2 the ribs and caps. flame brightens the paper toward c1.',
  params: { flame: 1, solid: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 b = (uv - vec2(0.0, -0.04)) / vec2(0.5, 0.56);
  float body = (length(b) - 1.0) * 0.5;
  float topCap = max(abs(uv.x) - 0.26, abs(uv.y - 0.55) - 0.07);
  float botCap = max(abs(uv.x) - 0.2, abs(uv.y + 0.62) - 0.06);
  float pole = max(abs(uv.x) - 0.022, max(uv.y - 1.0, 0.6 - uv.y));
  float cord = max(abs(uv.x) - 0.016, max(-0.62 - uv.y, uv.y + 0.86));
  float bead = length(uv - vec2(0.0, -0.9)) - 0.045;
  float d = min(min(body, min(topCap, botCap)), min(pole, min(cord, bead)));
  float ribs = min(abs(uv.x), abs(abs(uv.x) - 0.27)) - 0.014;
  ribs = max(ribs, body + 0.02);
  float heart = clamp(1.0 - length(b) * 1.15, 0.0, 1.0);
  vec3 paper = mix(c0, c1, clamp(heart * heart * 1.6 * p_flame, 0.0, 1.0));
  vec3 col = paper;
  float capsMask = step(min(topCap, min(botCap, min(pole, min(cord, bead)))), 0.0);
  col = mix(col, c2, clamp(capsMask, 0.0, 1.0));
  col = mix(col, c2, stroke(ribs, 0.014) * step(body, 0.0) * 0.8);
  return vec4(inked(col, d), fillw(d, 0.15));
}`,
});
