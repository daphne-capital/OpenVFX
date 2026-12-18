import { defineShape } from '../core/define.ts';

export const minuteTrack = defineShape({
  name: 'star-clock-track',
  about: 'An open chapter ring with longer quarter marks and a pair of fine rails.',
  params: { rim: 0.04, count: 12, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x, uv.y + 0.00001);
  float hour = a * p_count / 6.2831853;
  float tick = hour * 5.0;
  float major = 1.0 - step(0.1, abs(fract(floor(tick + 0.5) / 5.0 + 0.5) - 0.5));
  float x = abs(fract(tick + 0.5) - 0.5) * 3.77 / (5.0 * p_count);
  float tooth = max(x - mix(0.006, 0.016, major), abs(r - (0.565 - 0.018 * major)) - (0.023 + 0.018 * major));
  float band = abs(r - 0.615) - 0.5 * p_rim;
  float outer = abs(r - 0.664) - 0.007;
  float d = min(min(band, outer), tooth);
  if (PIXEL > 0.0) {
    float marker = max(abs(fract(hour + 0.5) - 0.5) * 3.4 / p_count - max(0.018, PIXEL * 0.6), abs(r - 0.554) - 0.056);
    d = min(abs(r - 0.615) - max(0.5 * p_rim, PIXEL * 0.62), marker);
    tooth = marker;
    major = 1.0;
  }
  float glint = pow(abs(cos(a - p_shine)), 10.0);
  vec3 metal = mix(c0, c1, 0.18 + 0.58 * glint);
  if (tooth < band && tooth < outer) metal = mix(c0, c2, 0.24 + 0.64 * major);
  return vec4(metal, fillw(d, 0.06));
}`,
});

export const windingLight = defineShape({
  name: 'star-clock-wake',
  about: 'A ribbon of light winds round the inner rail behind the tip.',
  params: { sweep: 0.5, wake: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float t = fract(atan(uv.x, uv.y + 0.00001) / 6.2831853 + 1.0);
  float age = p_sweep - t;
  float heat = 1.0 - smoothstep(0.0, p_wake, abs(age));
  float d = max(abs(r - 0.466) - 0.012 - 0.026 * heat, -age * 2.85);
  float body = fillw(d, 0.05);
  float haze = EDGE * heat * 0.45 * halo(max(d, 0.0), 0.1);
  return vec4(mix(c0, c1, heat), max(body, haze));
}`,
});

export const jeweledHand = defineShape({
  name: 'star-clock-hand',
  about: 'A split metal lance with a hollow round counterweight.',
  params: { angle: 0, weight: 0.055 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 axis = vec2(sin(p_angle), cos(p_angle));
  float x = dot(uv, vec2(axis.y, -axis.x));
  float y = dot(uv, axis);
  float w = p_weight * (0.54 + 0.67 * smoothstep(0.28, 0.53, y));
  float blade = max(max(abs(x) - w, (y - 0.765) * 0.36 + abs(x)), -0.177 - y);
  float loopD = abs(length(vec2(x, y + 0.235)) - 0.069) - 0.32 * p_weight;
  float d = min(blade, loopD);
  vec3 facet = mix(c0, c1, smoothstep(-0.006, 0.006, x));
  facet = mix(facet, c2, 1.0 - smoothstep(0.0, 0.22 * p_weight, abs(x)));
  if (loopD < blade) facet = c1;
  return vec4(inked(facet, d * 3.5), fillw(d, 0.12));
}`,
});

export const starHours = defineShape({
  name: 'star-clock-hours',
  about: 'Tiny cut stars at the hours flare on contact and retain a bright centre.',
  params: { count: 12, sweep: 0, radius: 0.1, linger: 0.11, phase: 0, flash: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The quad includes a margin for light beyond the outermost star tips.
  vec2 face = uv * 1.2;
  float turn = atan(face.x, face.y + 0.00001) / 6.2831853;
  float i = floor(turn * p_count + 0.5);
  float t = i / p_count;
  vec2 centre = 0.795 * vec2(sin(6.2831853 * t), cos(6.2831853 * t));
  float age = p_sweep - (1.0 - fract(-t));
  float lit = smoothstep(-0.017, 0.004, age);
  float spark = lit * (1.0 - smoothstep(0.0, p_linger, age)) * p_flash;
  float cut = 0.94 + 0.1 * cos(p_phase + 31.41593 * t);
  float size = p_radius * cut * (0.65 + 0.27 * lit + 0.46 * spark);
  vec2 q = abs(face - centre);
  vec2 v = vec2(max(q.x, q.y), min(q.x, q.y));
  float d = max((v.x + 2.45 * v.y - size) * 0.378, v.y - 0.31 * size);
  float edge = fillw(d, 0.07);
  float spacing = 0.795 * sin(3.14159265 / p_count);
  float feather = 1.0 - smoothstep(spacing * 0.67, spacing, length(q));
  float aura = EDGE * (0.16 * lit + 0.62 * spark) * halo(max(d, 0.0), size * 0.74) * feather;
  vec3 jewel = mix(c0, c1, lit);
  float heart = 1.0 - smoothstep(0.16, 0.48, length(q) / max(size, 0.001));
  jewel = mix(jewel, c2, lit * (0.7 * heart + 0.27 * spark));
  return vec4(jewel, max(edge, aura));
}`,
});
