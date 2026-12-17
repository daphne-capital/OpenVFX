import { defineShape } from '../core/define.ts';

// The blanket and the axis of its roll share the same receding edge. The
// exposed end is a coil; behind it the nap follows the turning cylinder.
export const woolSheet = defineShape({
  name: 'wool-sheet-curl',
  about: 'A fleecy sheet with a spiralling rolled edge and light caught on the nap.',
  params: { layer: 0, turn: 0, radius: 0.2, depth: 0.35, rows: 10, ripple: 0.03, shine: 0.3, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_turn;
  float r = p_radius * (0.58 + 0.42 * t);
  float x = 0.54 - 0.69 * t;
  vec2 axis = vec2(0.45, 2.0 * p_depth);
  vec2 along = normalize(axis);
  vec2 across = vec2(along.y, -along.x);
  vec2 front = vec2(x, r * 0.88) - axis * 0.5;
  vec2 q = uv - front;
  float h = dot(q, along);
  float side = dot(q, across);
  float cap = length(q) - r;
  float roll = length(q - along * clamp(h, 0.0, length(axis))) - r;
  float a = clamp(side / r, -1.0, 1.0);
  float bend = sqrt(max(0.0, 1.0 - a * a));
  float wave = p_ripple * (sin(10.0 * uv.x + 3.0 * t + PLAY * 6.28) + 0.45 * sin(19.0 * uv.x - 4.0 * t));
  float y = (uv.y - wave) / p_depth;
  float s = uv.x - 0.225 * y;
  vec2 box = vec2(abs(s - (x - 0.60) * 0.5) - (x + 0.60) * 0.5, (abs(y) - 1.0) * p_depth);
  float sheet = length(max(box + 0.055, 0.0)) + min(max(box.x, box.y) + 0.055, 0.0) - 0.055;
  bool onRoll = p_layer > 0.5 && (p_layer < 1.5 || roll < 0.0);
  float d = onRoll ? roll : sheet;
  vec2 cloth = onRoll ? vec2(asin(a) * r + x, h) : vec2(s, uv.y - wave + p_depth);
  // Stagger the rows. An open crescent in each tuft catches the light at its tip.
  vec2 grid = cloth * vec2(1.0, 1.24) * p_rows;
  grid += 0.12 * sin(grid.yx * vec2(2.4, 1.6) + PLAY * 6.28);
  grid.x += 0.5 * mod(floor(grid.y), 2.0);
  vec2 id = floor(grid);
  float wool = hash21(id + PLAY * 5.0);
  vec2 f = fract(grid) - 0.5;
  f.x += (0.45 * wool - 0.12) * f.y + 0.10 * (wool - 0.5);
  f.y *= 0.86 + 0.32 * wool;
  float tuft = length(f);
  float lock = smoothstep(0.12, 0.27, tuft) * (1.0 - smoothstep(0.29, 0.46, tuft)) * smoothstep(-0.31, 0.2, f.y - f.x * 0.6);
  float fuzz = vnoise(uv * p_rows * 3.8 + PLAY * 10.0);
  float fringe = vnoise(uv * min(27.0, p_rows * 3.2) + PLAY * 10.0);
  d += (fringe - 0.5) * 0.027 + (tuft - 0.4) * 0.013;
  float shade = 0.66 + wave * 2.2 - 0.52 * smoothstep(x - r * 1.8, x - r * 0.64, s);
  float loft = 1.0 - smoothstep(0.25, 0.60, tuft);
  float crimp = (loft - 0.5) * 0.36 + f.y * loft * 0.54;
  float hem = min((1.0 - abs(y)) * p_depth, s + 0.60);
  float trim = 1.0 - smoothstep(0.045, 0.075, hem);
  if (onRoll) {
    shade = 0.12 + bend * 0.68 - a * 0.18;
    trim = 0.0;
    if (cap < 0.0) {
      float angle = atan(q.y, q.x + 0.00001);
      float winding = length(q) / r * 1.95 - angle * 0.159155 + t * 0.62;
      float seam = abs(fract(winding) - 0.5);
      shade = 0.11 + 0.68 * smoothstep(0.04, 0.32, seam) - q.y * 0.6;
      trim = smoothstep(0.30, 0.49, seam) * 0.85;
      lock *= 0.35;
    }
  }
  float caught = 1.0 - smoothstep(0.0, p_shine, abs(uv.x + uv.y * 0.45 - p_sweep));
  if (p_layer > 1.5) {
    float glint = caught * (0.15 + 0.46 * loft + 0.39 * lock) * smoothstep(0.10, 0.60, shade);
    float lightEdge = max(d + 0.018, (0.48 - glint) * 0.085);
    float shine = EDGE > 0.2 ? fillw(d + 0.015, 0.14) * glint : fillw(lightEdge, 0.07);
    return vec4(mix(c0, c1, 0.36 + 0.64 * glint), shine);
  }
  vec3 base = mix(c1, c0, clamp(shade + crimp + 0.2 * (wool - 0.5) + 0.3 * (fuzz - 0.5), 0.0, 1.0));
  vec3 yarn = mix(base, c2, 0.78 * trim + (1.0 - trim) * (0.34 + 0.45 * wool) * lock);
  return vec4(inked(yarn, d * 1.65), fillw(d, 0.22));
}`,
});
