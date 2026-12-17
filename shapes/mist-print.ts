import { defineShape } from '../core/define.ts';

export const mistPrint = defineShape({
  name: 'mist-print',
  about: 'Condensation settles on separate contact pads of a hand and recedes in patches.',
  params: { side: 1, spread: 1, mist: 0.12, linger: 0.27, grain: 15, salt: 0, pass: 1 },
  glsl: `
float padDist(vec2 q, vec2 a, vec2 b, float r) {
  vec2 axis = b - a;
  float t = clamp(dot(q - a, axis) / dot(axis, axis), 0.0, 1.0);
  return length(q - a - t * axis) - r;
}
float fingerDist(vec2 q, vec2 root, vec2 tip, float r) {
  vec2 end = root + (tip - root) * vec2(p_spread, 1.0);
  float base = padDist(q, root, mix(root, end, 0.18), r * 0.94);
  float mid = padDist(q, mix(root, end, 0.47), mix(root, end, 0.54), r * 0.82);
  float top = padDist(q, mix(root, end, 0.86), end, r);
  return min(top, min(mid, base));
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(-p_side, 1.0);
  vec2 cells = q * p_grain + 17.0 * p_salt;
  float dew = vnoise(cells);
  float cloud = vnoise(cells * 0.39);
  float wet = smoothstep(0.0, 0.115, U) * (1.0 - smoothstep(p_linger, 0.98, U));
  float fingers = min(
    fingerDist(q, vec2(-0.246, 0.083), vec2(-0.42, 0.46), 0.065),
    fingerDist(q, vec2(-0.1, 0.13), vec2(-0.175, 0.65), 0.074));
  fingers = min(fingers, fingerDist(q, vec2(0.061, 0.144), vec2(0.067, 0.743), 0.079));
  fingers = min(fingers, fingerDist(q, vec2(0.214, 0.118), vec2(0.325, 0.653), 0.074));
  float thumb = min(padDist(q, vec2(0.314,-0.27), vec2(0.395,-0.158), 0.074),
                    padDist(q, vec2(0.47,-0.043), vec2(0.54,0.076), 0.088));
  float knuckles = padDist(q, vec2(-0.212,-0.088), vec2(0.18,-0.04), 0.135);
  float heel = padDist(q, vec2(-0.196,-0.22), vec2(-0.112,-0.533), 0.146);
  float palm = padDist(q, vec2(0.197,-0.182), vec2(0.097,-0.552), 0.155);
  float heelPad = length((q + vec2(0.01, 0.41)) * vec2(0.79, 0.85)) - 0.201;
  palm = min(min(palm, heelPad), min(heel, knuckles));
  float crease = abs(q.y + 0.21 - q.x * 0.32 + q.x * q.x * 0.8);
  palm = max(palm, min(0.009 - crease, 0.171 - abs(q.x + 0.055)));
  float d = min(palm, min(thumb, fingers)) + (dew - 0.5) * 0.034;
  float dry = pow(1.0 - wet, 1.65) * (0.17 + 0.12 * cloud + 0.105 * dew);
  dry *= 1.0 - 0.42 * smoothstep(-0.26, 0.15, q.y);
  bool flatStyle = EDGE < 0.2;
  if (p_pass < 0.5) {
    float edge = d + dry - p_mist * (0.4 + 0.65 * cloud);
    float a = flatStyle ? fillw(edge + p_mist * 0.46, 0.04) : halo(max(0.0, edge + p_mist), p_mist * 1.3) * wet * 0.61;
    return vec4(mix(c0, c1, cloud * 0.27), a);
  }
  if (p_pass > 1.5) {
    vec2 spot = fract(cells) - 0.5 - 0.35 * (vec2(hash21(floor(cells) + 1.3), hash21(floor(cells) - 2.5)) - 0.5);
    float h = hash21(floor(cells));
    float drop = length(spot) - wet * (0.08 + 0.21 * h);
    float a = fillw(max(drop / p_grain, max(d - 0.1, -0.035 - d)), 0.012);
    return vec4(mix(c0, c1, h), a * step(flatStyle ? 0.8 : 0.67, h) * step(0.16, wet));
  }
  float rim = d + dry * (flatStyle ? 1.0 : 0.5);
  float pressure = smoothstep(0.19, 0.81, cloud * 0.45 + dew * 0.55 - q.y * 0.18);
  vec3 ink = mix(c0, c1, pressure);
  ink = mix(ink, c2, 0.45 * smoothstep(0.6, 0.9, dew));
  return vec4(inked(ink, rim * 4.0), fillw(rim, 0.046) * (flatStyle ? 1.0 : wet * (0.57 + 0.41 * dew)));
}`,
});
