import { defineShape } from '../core/define.ts';

// A quartz point has three long faces. The front edges turn inward at the
// shoulders, so the termination is a fan of triangles, not a flat arrowhead.
export const quartzPoint = defineShape({
  name: 'quartz-point',
  about: 'A bevelled quartz column or just the travelling light refracted across its faces.',
  params: { lean: 0, cut: 0.24, axis: 0, band: 0, front: 0, breadth: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = p_band > 0.5 ? uv * vec2(1.55, 1.5) : uv;
  float y = (local.y + 0.92) / 1.84;
  float x = (local.x - p_lean * (y - 0.5)) / 0.68;
  float h = (1.0 - y) / p_cut;
  float tip = p_axis * 0.55;
  float roof = abs(x - tip) - h * (1.0 - sign(x - tip) * tip);
  float base = 0.045 * abs(x + 0.14) - y;
  float d = max(max((abs(x) - 1.0) * 0.68, roof * p_cut * 1.35), base * 1.84);
  float facet = x - p_axis;
  float joint = 1.0 - p_cut * (1.34 - 0.34 * abs(x) + 0.09 * x);
  float cap = step(joint, y);
  float ridge = mix(facet, x - mix(tip, p_axis, h * 0.75), cap);
  float halfFace = 0.42 * mix(1.0, clamp(h * 0.86, 0.0, 1.0), cap);
  float left = 1.0 - step(-halfFace, ridge);
  float right = step(halfFace, ridge);
  float cutY = y + 0.055 * abs(facet) - 0.027 * x;
  float gap = cutY - p_front;
  float shine = 1.0 - smoothstep(0.0, p_breadth, abs(gap));
  if (p_band > 0.5) {
    float trail = (1.0 - smoothstep(0.0, p_breadth * 2.6, abs(gap))) * (1.0 - step(0.0, gap));
    float glint = stroke(gap * 1.84, 0.036);
    float energy = max(shine, trail * (0.35 + 0.45 * left));
    float mask = EDGE > 0.2 ? energy : step(0.38, energy);
    vec3 light = mix(c0, c1, 0.34 * left + 0.76 * right);
    light = mix(light, c2, max(glint, 0.68 * shine));
    float arrival = smoothstep(-0.06, 0.09, p_front) * (1.0 - smoothstep(0.94, 1.08, p_front));
    float aura = EDGE > 0.2 ? 0.55 * arrival * halo(length(vec2(x * 0.75, (y - p_front) / p_breadth)), 1.08) : 0.0;
    return vec4(light, max(aura, fillw(d, 0.24) * max(mask, glint)));
  }
  vec3 face = mix(c0, c1, 0.18 + 0.76 * right);
  face = mix(face, c2, 0.78 * left);
  vec3 crown = mix(c2, c0, 0.75 * left);
  crown = mix(crown, c1, 0.55 * right);
  vec3 rgb = mix(face, crown, cap);
  float seam = stroke(abs(ridge) - halfFace, 0.032);
  float vein = stroke(y - 0.18 - 0.22 * x, 0.016) * (1.0 - right);
  rgb = mix(rgb, c1, (1.0 - smoothstep(0.0, 0.65, y)) * 0.66);
  rgb = mix(rgb, c0, 0.64 * max(seam, vein));
  return vec4(inked(rgb, d), fillw(d, 0.32));
}`,
});

export const quartzGlint = defineShape({
  name: 'quartz-glint',
  about: 'Four tapering rays around a small incandescent diamond.',
  params: { x0: 3, y0: 0, r0: 0, x1: 3, y1: 0, r1: 0, x2: 3, y2: 0, r2: 0, x3: 3, y3: 0, r3: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q0 = abs(uv - vec2(p_x0, p_y0)) / max(0.0001, p_r0);
  vec2 q1 = abs(uv - vec2(p_x1, p_y1)) / max(0.0001, p_r1);
  vec2 q2 = abs(uv - vec2(p_x2, p_y2)) / max(0.0001, p_r2);
  vec2 q3 = abs(uv - vec2(p_x3, p_y3)) / max(0.0001, p_r3);
  vec2 q = dot(q0, q0) < dot(q1, q1) ? q0 : q1;
  q = dot(q, q) < dot(q2, q2) ? q : q2;
  q = dot(q, q) < dot(q3, q3) ? q : q3;
  float d = (q.x + q.y + 11.0 * q.x * q.y - 0.89) * 0.32;
  float a = max(fillw(d, 0.22), EDGE * 0.68 * halo(length(q), 0.74));
  return vec4(mix(c0, c1, smoothstep(0.0, 0.48, length(q))), a);
}`,
});
