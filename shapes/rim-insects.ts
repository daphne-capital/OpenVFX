import { defineShape } from '../core/define.ts';

export const vesselLip = defineShape({
  name: 'insect-vessel-lip',
  about: 'Rolled edge of a hollow vessel, with a narrow visible front wall and a broken reflected line.',
  params: { width: 0.06, depth: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
  float w = max(0.0001, p_width);
  float r = length(uv) - 0.82;
  float drop = p_depth * max(0.0, -uv.y);
  float d = max(-r - w, r - w - drop);
  float edge = smoothstep(-0.6, 0.6, uv.y + uv.x * 0.4);
  vec3 top = mix(c1, c0, 0.22 + 0.59 * edge) * 0.68;
  float gleam = smoothstep(0.25, 0.75, abs(uv.x - uv.y * 0.57));
  top = mix(top, c2, gleam * fillw(abs(r - 0.42 * w) - 0.16 * w, w));
  vec3 rgb = mix(c1 * 0.54, top, fillw(r - w, w));
  return vec4(inked(rgb, d * 3.0), fillw(d, w));
}`,
});

export const rimBeetle = defineShape({
  name: 'rim-beetle',
  about: 'A split wing case, head, two feelers and six legs walking in alternating tripods.',
  params: { stepPhase: 0, reach: 0.62, probe: 0 },
  glsl: `float beetleStick(vec2 p, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, abs(uv.y));
  float stride = p_stepPhase * sign(uv.y);
  float leg = 2.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.0;
    float swing = stride * (i == 1 ? -1.0 : 1.0);
    vec2 hip = vec2(0.06 + k * 0.18, 0.13);
    vec2 knee = vec2(0.08 + k * 0.39 + 0.09 * swing, p_reach * 0.68);
    vec2 foot = vec2(k * 0.55 + 0.15 * swing, p_reach - 0.09 * abs(k));
    leg = min(leg, min(beetleStick(q, hip, knee), beetleStick(q, knee, foot)));
  }
  leg -= max(0.066, PIXEL * 0.41);
  vec2 tip = vec2(0.83 - 0.065 * p_probe, 0.37 + 0.11 * p_probe);
  float feeler = min(beetleStick(q, vec2(0.44, 0.08), tip) - 0.037, length(q - tip) - 0.066);
  float back = length((uv + vec2(0.25, 0.0)) * vec2(0.78, 1.0)) - 0.324;
  float collar = length(uv - vec2(0.15, 0.0)) - 0.27;
  float head = length(uv - vec2(0.44, 0.0)) - 0.205;
  float body = min(back, min(collar, head));
  float d = min(body, min(feeler, leg));
  vec3 rgb = mix(c1, c2, 0.43);
  vec3 shell = mix(c0, c1, smoothstep(0.04, 0.36, q.y + 0.13 * q.x));
  shell = mix(shell, c1 * 0.42, fillw(q.y - 0.026, 0.08));
  shell = mix(shell, c2, fillw(length((q - vec2(-0.30, 0.16)) * vec2(0.65, 1.0)) - 0.072, 0.1));
  vec3 neck = mix(c1 * 0.55, c2, fillw(collar + 0.06, 0.22));
  vec3 coat = mix(neck, shell, fillw(back, 0.3));
  coat = mix(coat, c1 * 0.6, fillw(head, 0.2));
  coat = mix(coat, c2, fillw(length(q - vec2(0.49, 0.105)) - 0.054, 0.08));
  rgb = mix(rgb, coat, fillw(body, 0.28));
  return vec4(inked(rgb, d * 1.45), fillw(d, 0.16));
}`,
});
