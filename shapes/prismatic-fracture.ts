import { defineShape } from '../core/index.ts';

export const fracturedIce = defineShape({
  name: 'fractured-ice',
  about: 'A split ice sheet with branching seams and spectral highlights at the bends.',
  params: { phase: 0, branches: 7, jag: 0.1, width: 0.027, glint: 0.18, calm: 0, reach: 1, hold: 1, layer: 0, prism: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float radius = length(uv);
  float angle = atan(uv.y, uv.x + 0.00001);
  float edge = 0.89;
  for (int j = 0; j < 8; j++) {
    float theta = p_phase + float(j) * 0.785398;
    float plane = 0.71 + 0.09 * sin(theta * 3.0);
    edge = min(edge, plane / max(0.1, cos(angle - theta)));
  }
  float seam = 2.0;
  float flash = 2.0;
  float hue = 0.0;
  float facet = 0.0;
  float side = 0.0;
  for (int i = 0; i < 8; i++) {
    float unusedArm = step(p_branches, float(i)) * 4.0;
    float seed = hash21(vec2(float(i), p_phase));
    float a = p_phase + 6.283185 * (float(i) + seed * 0.32) / p_branches;
    vec2 axis = vec2(cos(a), sin(a));
    vec2 q = vec2(dot(uv, axis), dot(uv, vec2(-axis.y, axis.x)));
    float turn = p_jag * (seed - 0.5) * 1.6;
    float knot = 0.30 + 0.24 * seed;
    float bend = -p_jag * (0.45 + 0.5 * seed);
    float fault = mix(0.0, turn, clamp(q.x / 0.21, 0.0, 1.0))
      + (bend - turn) * clamp((q.x - 0.21) / (knot - 0.21), 0.0, 1.0)
      + (turn - bend) * clamp((q.x - knot) / 0.18, 0.0, 1.0);
    float line = max(abs(q.y - fault), -q.x) + unusedArm;
    vec2 delta = q - vec2(knot, bend);
    vec2 fork = vec2(0.2, 0.17 + seed * 0.12);
    float t = clamp(dot(delta, fork) / dot(fork, fork), 0.0, 1.0);
    float branch = length(delta - t * fork) + p_width * (0.32 + t * 0.64) + unusedArm;
    if (line < seam) {
      side = q.y - fault;
      facet = seed * 0.48 + step(0.0, side) * 0.28 + q.x * 0.2;
    }
    seam = min(seam, min(line, branch));
    vec2 star = vec2(axis.x * delta.x - axis.y * delta.y, axis.y * delta.x + axis.x * delta.y);
    float beat = max(0.0, 1.0 - abs(U - 0.23 - seed * 0.43) * 4.2);
    float ray = p_glint * mix(beat, 0.55, p_calm) * p_hold;
    vec2 d = abs(star);
    float spike = max(d.x, d.y * 0.74) + 2.2 * min(d.x, d.y) + unusedArm;
    if (spike - ray < flash) {
      flash = spike - ray;
      hue = seed + (star.x + star.y * 0.26) * 0.76 / p_glint + U * 0.7;
    }
  }
  float front = edge * p_reach;
  float cut = max(radius - front, radius - p_hold * edge);
  if (p_layer < 0.5) {
    float sheet = radius - edge * min(p_hold, min(1.0, p_reach * 2.65));
    float rim = max(sheet, min(-cut, p_width * 0.6 - seam));
    vec3 ice = mix(c0, c1, facet);
    ice = mix(ice, c2, 0.23 * step(0.58, facet) + 0.52 * halo(max(seam, cut), 0.17) + 0.24 * halo(max(edge - radius, 0.0), 0.08));
    return vec4(inked(ice, rim), fillw(rim, 0.14) * smoothstep(0.0, 0.1, p_hold));
  }
  if (p_layer < 1.5) {
    float w = p_width * (1.4 - radius) * p_hold;
    float split = max(cut, seam - w);
    vec3 lip = mix(c1, c2, smoothstep(0.0, w + 0.001, seam));
    return vec4(mix(c0, lip, step(0.0, side)), fillw(split, 0.03) * smoothstep(0.0, 0.1, p_hold));
  }
  vec3 shine = mix(c0, c1, fract(hue));
  // Rotate the theme pigment around the neutral axis through the length of a ray.
  vec3 neutral = vec3((c0.r + c0.g + c0.b) / 3.0);
  vec3 chroma = c0 - neutral;
  vec3 tangent = (chroma.zxy - chroma.yzx) / sqrt(3.0);
  float arc = 6.283185 * hue;
  vec3 spectral = clamp(neutral + 1.6 * (chroma * cos(arc) + tangent * sin(arc)), 0.0, 1.0);
  vec3 tint = mix(shine, spectral, p_prism);
  return vec4(mix(tint, c2, smoothstep(0.085, 0.16, -flash)), fillw(max(flash, cut), 0.055));
}`,
});
