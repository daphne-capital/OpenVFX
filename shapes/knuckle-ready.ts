import { defineShape } from '../core/define.ts';

// Rounded, bevel-cut plates. The same profile ties the cuff to the finger guards.
const plate = `float plate(vec2 p, vec2 b, float cut) {
  vec2 d = abs(p) - b;
  return max(max(d.x, d.y), (d.x + d.y + cut) * 0.7071);
}`;

export const gauntlet = defineShape({
  name: 'knuckle-gauntlet',
  about: 'A tapered back plate, curled thumb and clasped wrist cuff behind the knuckles.',
  params: { cuff: 0.55 },
  glsl: `${plate}
vec4 shape(vec2 uv) {
  vec2 p = uv;
  float hand = plate(p - vec2(0.0, 0.018), vec2(0.735 + min(p.y, 0.0) * 0.37, 0.465), 0.14);
  vec2 t = rot2(-0.61) * (p - vec2(0.687, -0.11));
  float thumb = plate(t, vec2(0.163, 0.36), 0.105);
  vec2 w = p + vec2(0.0, 0.602);
  float cuff = plate(w, vec2(p_cuff, 0.185), 0.076);
  float wrist = plate(p + vec2(0.0, 0.424), vec2(0.433, 0.17), 0.065);
  float d = min(min(hand, cuff), min(thumb, wrist));
  float bevel = plate(p + vec2(0.0, 0.04), vec2(0.628 + min(p.y, 0.0) * 0.43, 0.34), 0.11);
  float chevron = abs(p.y + 0.255 - 0.39 * abs(p.x));
  vec3 col = mix(0.23 * c0, 0.57 * c0, fillw(bevel, 0.26));
  col = mix(col, 0.8 * c2, fillw(max(bevel + 0.03, chevron - 0.052), 0.09));
  if (thumb < 0.0 && hand > -0.045) {
    col = mix(0.22 * c0, 0.53 * c1, fillw(thumb + 0.032, 0.18));
    col *= 1.0 - 0.7 * fillw(abs(t.y - 0.1) - 0.018, 0.08);
  }
  if (cuff < 0.0) {
    col = mix(0.22 * c0, 0.61 * c0, fillw(cuff + 0.035, 0.18));
    col = mix(col, 0.79 * c2, fillw(max(abs(w.y) - 0.025, cuff + 0.06), 0.07));
    float clasp = plate(w, vec2(0.19, 0.116), 0.05);
    col = mix(col, 0.25 * c0, fillw(clasp, 0.16));
    col = mix(col, 0.83 * c1, fillw(clasp + 0.042, 0.1));
  }
  return vec4(inked(col, d), fillw(d, 0.36));
}`,
});

export const knuckleGuard = defineShape({
  name: 'knuckle-guard',
  about: 'A bent finger in two articulated shells around a recessed lamp socket.',
  params: { aspect: 1 },
  glsl: `${plate}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(1.0, 1.85);
  float cap = plate(p - vec2(0.0, 1.03), vec2(0.775, 0.64), 0.28);
  float base = plate(p + vec2(0.0, 0.1), vec2(0.865, 0.984), 0.36);
  float d = min(base, cap);
  vec3 col = mix(0.23 * c0, 0.68 * c2, fillw(cap + 0.115, 0.4));
  col = mix(col, 0.75 * c1, fillw(max(abs(p.y - 1.36) - 0.067, cap + 0.21), 0.15));
  if (base < 0.0) {
    col = mix(0.16 * c0, mix(0.61 * c0, 0.74 * c1, smoothstep(-0.8, 0.9, p.y)), fillw(base + 0.093, 0.39));
    float r = length(vec2(p.x, uv.y * p_aspect));
    col = mix(col, 0.94 * c2, fillw(r - 0.768, 0.3));
    col = mix(col, 0.13 * c0, fillw(r - 0.657, 0.21));
  }
  return vec4(inked(col, d), fillw(d, 0.44));
}`,
});

export const statusLens = defineShape({
  name: 'knuckle-status-lens',
  about: 'Convex warning glass floods with the ready colour from its centre out.',
  params: { ready: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.87;
  float on = 1.0 - smoothstep(p_ready * 1.2 - 0.22, p_ready * 1.2, r);
  vec3 glass = mix(c0, c1, on) * (0.63 + 0.48 * (1.0 - r));
  float glint = length((uv - vec2(-0.26, 0.33)) * vec2(1.0, 1.48));
  glass = mix(glass, c2, fillw(glint - 0.22, 0.28));
  return vec4(inked(glass * p_power, d), fill(d));
}`,
});

export const readyGlint = defineShape({
  name: 'knuckle-ready-glint',
  about: 'A tapered four-point glint as a lamp locks on.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = abs(uv);
  float d = (p.x + p.y + 7.5 * p.x * p.y - 0.84) * 0.28;
  return vec4(mix(c0, c1, fillw(d + 0.115, 0.15)), fillw(d, 0.22));
}`,
});
