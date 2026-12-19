import { defineShape } from '../core/define.ts';

export const tabArch = defineShape({
  name: 'firefly-tab-arch',
  about: 'Open-bottom label frame with rounded shoulders and short feet.',
  params: { weight: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y) - vec2(0.62, 0.14);
  float arch = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.17;
  float edge = max(abs(arch), -uv.y - 0.31);
  float foot = length(vec2(max(abs(abs(uv.x) - 0.85) - 0.06, 0.0), uv.y + 0.31));
  float d = min(edge, foot) - max(p_weight, PIXEL * 0.55);
  return vec4(mix(c0, c1, smoothstep(0.13, 0.4, uv.y)), fillw(d, 0.1));
}`,
});

export const tabLine = defineShape({
  name: 'firefly-tab-line',
  about: 'Broad selection stroke with rounded ends and a bright upper lip.',
  params: { thickness: 0.11 },
  glsl: `vec4 shape(vec2 coord) {
  vec2 uv = coord * 1.3;
  float r = max(p_thickness, PIXEL * 0.88);
  float d = length(vec2(max(abs(uv.x) - (0.9 - r), 0.0), uv.y)) - r;
  vec3 paint = mix(c0, c1, smoothstep(-r, r, uv.y));
  return vec4(inked(paint, d * 2.0), max(fillw(d, r), EDGE * 0.55 * halo(max(d, 0.0), r * 2.0)));
}`,
});

export const lanternBug = defineShape({
  name: 'tab-lantern-bug',
  about: 'A pair of beating teardrop wings over a blinking lantern and its halo.',
  params: { pulse: 1, flap: 1 },
  glsl: `vec4 shape(vec2 coord) {
  vec2 uv = coord * 1.45;
  vec2 p = vec2(abs(uv.x), uv.y);
  vec2 wing = p - vec2(0.25, 0.28 + 0.09 * p_flap);
  vec2 axis = normalize(vec2(1.0, 0.52 + 0.72 * p_flap));
  vec2 w = vec2(dot(wing, axis), dot(wing, vec2(-axis.y, axis.x)));
  float blade = length(w * vec2(0.54, 1.0)) - (0.185 + 0.09 * w.x);
  float head = length(uv - vec2(0.0, 0.12)) - 0.155;
  float r = length(uv + vec2(0.0, 0.16));
  float lamp = r - (0.2 + 0.14 * p_pulse);
  float d = min(blade, min(head, lamp));
  vec3 pigment = mix(c1, c0, smoothstep(0.0, 0.12, head));
  vec3 bulb = mix(c0, c2, p_pulse * (1.0 - smoothstep(0.05, 0.29, r)));
  pigment = mix(pigment, bulb, 1.0 - smoothstep(-0.02, 0.02, lamp));
  float aura = EDGE * p_pulse * halo(max(lamp, 0.0), 0.36) * (1.0 - smoothstep(0.37, 0.73, r));
  return vec4(mix(c0, inked(pigment, d), fillw(d, 0.2)), max(fillw(d, 0.2), aura));
}`,
});
