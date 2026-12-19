import { defineShape } from '../core/define.ts';

export const buntingCord = defineShape({
  name: 'lantern-bunting-cord',
  about: 'Two twisted strands carrying the weight of the lanterns.',
  params: { sag: 0.8, thickness: 0.034 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 1.04;
  float dy = uv.y - p_sag * (x * x - 0.5);
  float twist = 0.5 + 0.5 * sin(x * 96.0 + 1.6 * dy / p_thickness);
  float d = max(abs(dy) - max(PIXEL * 0.55, p_thickness), abs(x) - 1.0);
  return vec4(mix(c0, c1, twist), fillw(d, 0.16));
}`,
});

// Each batch carries at most three lamps. Coordinates are measured in flag spacings.
const row = {
  halfWidth: 1, halfHeight: 1, count: 1,
  y0: 0, y1: 0, y2: 0, drift0: 0, drift1: 0, drift2: 0,
  heat0: 1, heat1: 1, heat2: 1,
};

export const lanternSpill = defineShape({
  name: 'pennant-lantern-spill',
  about: 'Light scattered behind the paper lanterns, with scalloped edges in flat styles.',
  params: { ...row, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 point = uv * vec2(p_halfWidth, p_halfHeight);
  float x = point.x + 0.5 * (p_count - 1.0);
  vec2 q = vec2(x - p_drift0, point.y - p_y0);
  float r = length(q) / min(0.96, 0.81 * p_heat0);
  vec2 b = vec2(x - 1.0 - p_drift1, point.y - p_y1);
  float rb = length(b) / min(0.96, 0.81 * p_heat1);
  if (p_count > 1.5 && rb < r) { q = b; r = rb; }
  vec2 c = vec2(x - 2.0 - p_drift2, point.y - p_y2);
  float rc = length(c) / min(0.96, 0.81 * p_heat2);
  if (p_count > 2.5 && rc < r) { q = c; r = rc; }
  r /= p_spread;
  vec3 col = mix(c0, c1, smoothstep(0.09, 1.0, r));
  if (EDGE <= 0.2) {
    float rays = cos(8.0 * atan(q.y, q.x + 0.0001));
    float d = r - (0.51 + 0.025 * rays);
    return vec4(mix(c0, c1, 0.36 + 0.26 * step(0.41, r)), fill(d));
  }
  float mist = 1.0 - smoothstep(0.05, 1.0, r);
  return vec4(col, mist * mist * 0.77);
}`,
});

export const paperLantern = defineShape({
  name: 'pennant-paper-lantern',
  about: 'A pleated lantern with a curled wire, two collars and a pendant silk tassel.',
  params: { ...row, radius: 0.33, drop0: 0.58, drop1: 0.58, drop2: 0.58 },
  glsl: `vec4 shape(vec2 uv) {
  // Select the nearest suspension point, then work in lamp radii.
  vec2 point = uv * vec2(p_halfWidth, p_halfHeight);
  float x = point.x + 0.5 * (p_count - 1.0);
  float index = clamp(floor(x + 0.5), 0.0, p_count - 1.0);
  float drift = index < 0.5 ? p_drift0 : (index < 1.5 ? p_drift1 : p_drift2);
  float drop = index < 0.5 ? p_drop0 : (index < 1.5 ? p_drop1 : p_drop2);
  float heat = index < 0.5 ? p_heat0 : (index < 1.5 ? p_heat1 : p_heat2);
  float y = index < 0.5 ? p_y0 : (index < 1.5 ? p_y1 : p_y2);
  vec2 q = vec2(x - index - drift, point.y - y) / p_radius;
  float top = drop / p_radius;
  float wireX = q.x + drift / p_radius * clamp((q.y - 0.83) / max(0.08, top - 0.83), 0.0, 1.0);
  float wire = max(abs(wireX) - 0.047, max(q.y - top, 0.76 - q.y));
  float ribs = cos(q.y * 21.0);
  float body = max(length(vec2(q.x, q.y * 0.94)) - 1.0 - 0.016 * ribs, abs(q.y) - 0.87);
  float cap = max(abs(q.x) - 0.53, abs(abs(q.y) - 0.9) - 0.105);
  float stem = max(abs(q.x) - 0.055, abs(q.y + 1.18) - 0.22);
  float knot = length(q + vec2(0.0, 1.34)) - 0.14;
  float silk = max(abs(q.x + drift * (q.y + 1.34) * 3.0) - 0.08 + 0.22 * (q.y + 1.34), abs(q.y + 1.66) - 0.26);
  float d = min(min(min(wire, body), min(cap, stem)), min(knot, silk));
  float fire = 1.0 - smoothstep(0.04, 0.96 * heat, length(q * vec2(1.22, 0.91)));
  vec3 paper = mix(c0, c1, 0.15 + 0.8 * fire) * (0.90 + 0.1 * ribs);
  paper *= 1.0 - 0.32 * smoothstep(0.74, 0.98, abs(q.x));
  vec3 metal = mix(c2 * 0.48, c0, 0.55 * step(0.86, abs(q.y)) * step(abs(q.y), 0.91));
  vec3 color = mix(metal, paper, fillw(body + 0.048, 0.2));
  color = mix(color, c0, fillw(min(knot, silk), 0.3));
  return vec4(inked(color, d * 0.55), fillw(d * 0.5, 0.26));
}`,
});

export const silkPennant = defineShape({
  name: 'lantern-lit-silk-pennant',
  about: 'A cloth triangle cut on the bias, lit from its neighbours through the folded silk.',
  params: { height: 1.2, slope: 0, bend: 0, gust: 0, fold: 0, left: -4, right: -4,
    leftX: -0.5, rightX: 0.5, spread: 0.6, heat: 1, hem: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 0.68;
  float y = p_height * 0.5 - uv.y * (0.5 * p_height + 0.56);
  float t = (y + x * (p_slope + x * p_bend)) / p_height;
  float v = clamp(t, 0.0, 1.0);
  float bx = x - p_gust * v * v - 0.05 * p_fold * sin(v * 3.14159);
  float side = abs(bx) - 0.46 * (1.0 - t);
  float d = max(-t * p_height, side);
  float l = length(vec2(x - p_leftX, y - p_left));
  float r = length(vec2(x - p_rightX, y - p_right));
  float beam = 1.0 - smoothstep(0.08, p_spread, min(l, r));
  float pleat = cos(14.0 * bx + 3.0 * v + 1.5 * p_fold);
  vec3 dye = c0 * (0.78 + 0.15 * pleat + 0.07 * v);
  float seam = 1.0 - smoothstep(0.0, 0.017, abs(side + p_hem) - 0.012);
  float trim = max(seam * step(0.1, t), 1.0 - smoothstep(0.07, 0.085, t));
  dye = mix(dye, c1, 0.82 * trim);
  float diamond = abs(bx) + 0.7 * abs(t - 0.32);
  dye = mix(dye, c1, 0.84 * (1.0 - smoothstep(0.012, 0.026, abs(diamond - 0.106))));
  vec3 lit = mix(dye, c2, clamp(beam * p_heat * (0.7 + 0.09 * pleat), 0.0, 0.92));
  return vec4(inked(lit, d * 1.65), fillw(d, 0.3));
}`,
});
