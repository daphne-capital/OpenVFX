import { defineShape } from '../core/define.ts';

export const radialPalm = defineShape({
  name: 'radial-palm',
  about: 'A pressed hand with splayed fingertips, two heel pads and a dry broken edge.',
  params: { side: 1, spread: 1, press: 1, wear: 0, grain: 1 },
  glsl: `
float palmStroke(vec2 q, vec2 a, vec2 b, float r) {
  vec2 line = b - a;
  float t = clamp(dot(q - a, line) / dot(line, line), 0.0, 1.0);
  return length(q - a - line * t) - r * (1.09 - 0.12 * sin(3.14159 * t));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y);
  float s = p_spread;
  float fingers = palmStroke(q, vec2(-0.277, 0.083), vec2(-0.40*s, 0.586), 0.086);
  fingers = min(fingers, palmStroke(q, vec2(-0.086, 0.122), vec2(-0.111*s, 0.772), 0.093));
  fingers = min(fingers, palmStroke(q, vec2(0.110, 0.100), vec2(0.188*s, 0.679), 0.086));
  fingers = min(fingers, palmStroke(q, vec2(0.274, 0.044), vec2(0.437*s, 0.456), 0.072));
  float thumb = palmStroke(q, vec2(-0.255, -0.37), vec2(-0.641*s, 0.043), 0.111);
  float knuckles = length(vec2(q.x, (q.y + 0.092 - q.x * -0.075) * 1.58)) - 0.38;
  float ball = palmStroke(q, vec2(-0.215,-0.29), vec2(-0.122,-0.545), 0.189);
  float heel = palmStroke(q, vec2(0.215,-0.197), vec2(0.128,-0.53), 0.155);
  float palm = min(knuckles, min(ball, heel));
  float d = min(min(thumb, fingers), palm);
  // Pressure falls away at the arch and along a curved crease below the knuckles.
  float crease = abs(q.y + 0.20 - 0.44 * q.x*q.x + 0.13 * q.x) + 0.14 * abs(q.x - 0.08);
  d = max(d, 0.031 - crease);
  vec2 paper = q + vec2(13.0, 7.0) * SEED;
  float dust = vnoise(paper * 37.0);
  float pigment = vnoise(paper * 7.5);
  d += (dust - 0.52) * 0.052 * p_grain;
  d = max(d, q.y + 0.91 - 1.96 * p_press + 0.1 * pigment);
  float missing = p_wear * p_wear * 1.44 - (0.29 + pigment * 0.56 + 0.43 * dust + 0.17 * q.y);
  d = max(d, missing * 0.26);
  float tip = smoothstep(0.31, 0.69, q.y + 0.22 * abs(q.x));
  float pressure = smoothstep(-0.035, 0.085, -d + 0.14 * (pigment - 0.52));
  vec3 paint = mix(c1, c0, pressure);
  paint = mix(paint, c2, max(tip, smoothstep(0.36, 0.57, -q.x)) * 0.91);
  float bloom = EDGE * 0.38 * halo(max(d, 0.0), 0.108) * (1.0 - p_wear) * p_press;
  return vec4(inked(paint, d * 1.8), max(fillw(d, 0.15), bloom));
}`,
});
