import { defineShape } from '../core/define.ts';

export const cryoHousing = defineShape({
  name: 'cryo-housing',
  about: 'A recessed capsule cradle with illuminated rails and a pair of feet.',
  params: { breadth: 0.41 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float r = p_breadth;
  float d = length(vec2(q.x, max(q.y - (0.80 - r), 0.0))) - r;
  vec2 foot = abs(vec2(q.x - r * 0.64, uv.y + 0.72)) - vec2(0.105, 0.094);
  float base = max(foot.x, foot.y) - 0.027;
  float rail = max(abs(q.x - r) - 0.048, q.y - 0.37);
  float shell = min(min(base, rail), d);
  vec3 metal = mix(c1 * 0.33, c0, 0.34 + 0.25 * uv.y);
  vec3 col = mix(metal, c1 * 0.16, fillw(d + 0.07, 0.22));
  col = mix(col, c2, stroke(d + 0.057, 0.018));
  col = mix(col, c0, fillw(max(rail + 0.018, abs(q.y - 0.26) - 0.035), 0.06));
  col = mix(col, c2, fillw(max(abs(q.x - r * 0.64) - 0.061, abs(uv.y + 0.785) - 0.013), 0.05));
  return vec4(inked(col, shell * 1.8), fillw(shell, 0.23));
}`,
});

export const cryoDoors = defineShape({
  name: 'cryo-doors',
  about: 'Two curved pressure doors with recessed glass, bevelled edges and interlocking collar bands.',
  params: { breadth: 0.41, gap: 0, charge: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = p_breadth;
  float x = (abs(uv.x) - p_gap) / r;
  float y = uv.y;
  float edge = length(vec2(x * r, max(abs(y) - (0.73 - r), 0.0))) - r;
  float d = max(edge, -x * r);
  float bevel = fillw(edge + 0.044, 0.08);
  float shine = 1.0 - smoothstep(0.0, 0.48, abs(x - 0.36));
  vec3 steel = mix(c1, c0, 0.32 + 0.28 * shine + 0.17 * y);
  vec3 panel = mix(c1 * 0.35, c2, 0.58 + 0.28 * shine);
  vec3 col = mix(c1 * 0.30, mix(steel * (0.65 + 0.30 * shine), panel, step(y, -0.263)), bevel);
  float glass = max(length(vec2(x * r, max(abs(y - 0.19) - 0.088, 0.0))) - r * 0.68, 0.037 - x * r);
  col = mix(col, c1 * 0.20, fillw(glass - 0.026, 0.08));
  float stripe = fillw(abs(y - uv.x * 0.58 - 0.25) - 0.046, 0.09);
  vec3 windowTint = mix(c1 * 0.19, mix(c2, c0, 0.26), 0.32 + 0.38 * stripe + 0.28 * smoothstep(0.0, 0.54, y));
  col = mix(col, windowTint, fillw(glass, 0.12));
  float band = abs(y + 0.263 - 0.065 * smoothstep(0.48, 0.76, x));
  col = mix(col, c1 * 0.23, fillw(band - 0.071, 0.09));
  col = mix(col, c2, fillw(band - 0.038, 0.06));
  float vent = max(abs(x - 0.35) * r - 0.069, abs(abs(y + 0.472) - 0.042) - 0.016);
  col = mix(col, c1 * 0.15, fillw(vent, 0.045));
  float lip = fillw(x * r - 0.019, 0.04);
  col = mix(col, mix(c1 * 0.18, c0, p_charge), lip);
  col = mix(col, c2, fillw(max(abs(y - 0.59) - 0.024, x * r - 0.092), 0.06));
  return vec4(inked(col, 2.2 * d), fillw(d, 0.135));
}`,
});

export const cryoSpill = defineShape({
  name: 'cryo-spill',
  about: 'A narrow luminous seal widening to a frosted cavity and a horizontal glint.',
  params: { aperture: 0.26, power: 1, glint: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = abs(uv.y);
  float w = max(0.012, p_aperture);
  float d = length(vec2(x, max(y - (0.705 - w), 0.0))) - w;
  float t = x / w;
  float hot = (1.0 - smoothstep(0.05, 0.91, t)) * (1.0 - smoothstep(0.32, 0.75, y));
  vec3 col = mix(c1, c0, 0.48 + 0.44 * hot);
  float sweep = abs(uv.y + 0.68 - 1.55 * smoothstep(0.21, 0.76, U) - 0.23 * uv.x);
  float reflection = (1.0 - smoothstep(0.0, 0.15, sweep)) * smoothstep(0.05, 0.25, w);
  float rim = stroke(d + 0.038, 0.016) * smoothstep(0.08, 0.22, w);
  col = mix(col, c2, min(1.0, hot * p_power + reflection * 0.48 + rim * 0.65));
  float beam = abs(uv.y - 0.08) + x * 0.058 - 0.057 * p_glint;
  float ray = fillw(beam, 0.045) * p_glint;
  float soft = EDGE * halo(max(0.0, d), 0.20) * 0.58;
  float a = max(fillw(d, 0.11), soft);
  col = mix(col, c2, ray);
  return vec4(col, max(a, ray));
}`,
});
