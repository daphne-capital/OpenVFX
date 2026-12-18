import { defineShape } from '../core/define.ts';

// Both the face and its projection use the same eight chipped edges, in stone coordinates.
export const rollingStone = defineShape({
  name: 'rolling-stone-profile',
  about: 'An uneven stone with bevelled planes and a mineral seam, or its low-sun projection.',
  params: { turn: 0, cut: 0, cast: 0, slant: 0, bevel: 0.32 },
  glsl: `vec2 corner(float a) {
  float r = 0.81 + 0.064 * cos(3.0 * a + p_cut) + 0.048 * sin(2.0 * a - p_cut);
  return r * vec2(cos(a), sin(a));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  if (p_cast > 0.5) q = vec2((uv.x * (1.46 + p_slant) - uv.y * p_slant) / 1.46, -uv.y);
  float co = cos(p_turn), si = sin(p_turn);
  vec2 v = vec2(co * q.x + si * q.y, co * q.y - si * q.x);
  float d = -3.0;
  float plane = -3.0;
  float sun = 0.0;
  vec2 a = corner(0.0);
  for (int j = 1; j <= 8; j++) {
    vec2 b = corner(float(j) * 0.7853981634);
    vec2 n = normalize(vec2(b.y - a.y, a.x - b.x));
    float h = dot(v - a, n);
    d = max(d, h);
    float slope = h / (0.96 + 0.24 * sin(4.0 * float(j) + p_cut));
    if (slope > plane) {
      plane = slope;
      sun = dot(n, vec2(0.6 * co + 0.8 * si, 0.8 * co - 0.6 * si));
    }
    a = b;
  }
  if (p_cast > 0.5) {
    float depth = clamp(0.5 - 0.54 * uv.y, 0.0, 1.0);
    vec3 shadow = mix(c0, c1, 0.13 + 0.28 * depth) * (0.32 + 0.16 * depth);
    return vec4(inked(shadow, d * 2.0), fillw(d, 0.53) * (1.0 - EDGE * depth * 0.32));
  }
  float grain = vnoise(12.0 * v + vec2(p_cut, 0.0));
  vec3 face = c0 * (0.67 + 0.19 * q.y + 0.25 * grain);
  vec3 lip = mix(c1, c2, smoothstep(0.02, 0.34, sun)) * (0.92 + 0.12 * sun + 0.08 * grain);
  vec3 rgb = mix(face, lip, fillw(-plane - p_bevel, 0.09));
  float seam = abs(v.y + 0.16 + 0.46 * v.x - 0.65 * max(0.0, v.x + 0.12) + 0.6 * max(0.0, v.x - 0.27));
  rgb = mix(rgb, c2, 0.68 * fillw(seam - 0.021, 0.05) * smoothstep(-0.42, 0.16, v.x));
  rgb = mix(rgb, c1 * 0.24, fillw(length((v - vec2(-0.19, 0.14)) * vec2(0.8, 1.5)) - 0.075, 0.08));
  return vec4(inked(rgb, d), fillw(d, 0.35));
}`,
});

export const rockContact = defineShape({
  name: 'rolling-rock-contact',
  about: 'The narrow dark contact patch at a stone’s foot.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - 0.79;
  return vec4(inked(c0 * 0.23, d), fill(d));
}`,
});
