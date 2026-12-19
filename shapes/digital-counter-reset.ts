import { defineShape } from '../core/define.ts';

export const counterBezel = defineShape({
  name: 'counter-reset-bezel',
  about: 'A chamfered counter housing with a recessed display and a polished lip.',
  params: { rim: 0.06, glint: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.91, 0.715);
  float d = max(max(q.x, q.y), (q.x + q.y + 0.13) * 0.7071);
  float lip = fillw(d + p_rim, 0.06);
  float pane = fillw(d + p_rim + 0.025, 0.04);
  float reflection = 1.0 - smoothstep(0.0, 0.23, abs(uv.x - uv.y * 0.32 - p_glint));
  vec3 metal = mix(c2, c1, smoothstep(-0.36, 0.42, uv.y));
  metal = mix(metal, c2, reflection * smoothstep(0.15, 0.7, uv.y));
  float shoulder = smoothstep(0.38, 0.59, abs(uv.y));
  vec3 glass = c0 * (0.52 + 0.35 * shoulder + 0.11 * reflection);
  vec3 rgb = mix(mix(metal, c0 * 0.24, lip), glass, pane);
  return vec4(inked(rgb, d * 2.5), fillw(d, 0.1));
}`,
});

export const counterNumerals = defineShape({
  name: 'counter-reset-numerals',
  about: 'Two seven-segment LED numerals with clipped tips and a short ignition glow.',
  params: { tens: 63, ones: 63, weight: 0.05, slant: 0.1, height: 0.33, kick: 0, reset: 0 },
  glsl: `float ledBar(vec2 p, float span, float r) {
  vec2 a = abs(p);
  return max(a.y - r, (a.x + a.y - span + 0.012) * 0.7071);
}
vec4 shape(vec2 uv) {
  vec2 p = uv - vec2(0.0, 0.003);
  p.x -= p_slant * p.y;
  float rightSide = step(0.0, p.x);
  p.x = p.x + 0.295 - 0.59 * rightSide;
  float bits = mix(p_tens, p_ones, rightSide);
  float h = p_height * (1.0 + p_kick * 0.06);
  float w = 0.193;
  float r = max(p_weight, PIXEL * 0.64);
  float y = clamp(floor(p.y / h + 0.5), -1.0, 1.0);
  float horizontal = ledBar(vec2(p.x, p.y - y * h), w, r);
  float vertical = ledBar(vec2(abs(p.y) - h * 0.5, abs(p.x) - w), h * 0.5, r);
  float divisorH = y > 0.5 ? 1.0 : (y < -0.5 ? 8.0 : 64.0);
  float divisorV = p.x > 0.0 ? (p.y > 0.0 ? 2.0 : 4.0) : (p.y > 0.0 ? 32.0 : 16.0);
  float onH = mod(floor(bits / divisorH), 2.0);
  float onV = mod(floor(bits / divisorV), 2.0);
  float d = min(horizontal + (1.0 - onH), vertical + (1.0 - onV));
  float ghost = min(horizontal, vertical);
  float lit = fillw(d, 0.045);
  float shine = EDGE * halo(max(d, 0.0), 0.075) * (0.26 + 0.21 * p_kick);
  vec3 led = mix(c0, c1, 0.22 + 0.28 * smoothstep(-h, h, p.y) + 0.26 * p_kick);
  led = mix(led, c2, max(p_reset, 0.68 * (1.0 - smoothstep(-h, 0.05, p.y))));
  // The display remains dark even when the scene makes the palette darker.
  float peak = max(led.r, max(led.g, led.b));
  led *= 1.0 + 0.85 * (1.0 - smoothstep(0.18, 0.82, peak));
  return vec4(mix(c0 * 0.16, led, max(lit, shine)), max(fillw(ghost, 0.05), shine));
}`,
});

export const counterStrip = defineShape({
  name: 'counter-reset-strip',
  about: 'One bank of lamps per count, emptied from the right on reset.',
  params: { count: 12, level: 0, thickness: 0.038 },
  glsl: `vec4 shape(vec2 uv) {
  float pitch = 1.35 / p_count;
  float index = clamp(floor((uv.x + 0.675) / pitch), 0.0, p_count - 1.0);
  vec2 q = abs(uv - vec2((index + 0.5) * pitch - 0.675, -0.505));
  float d = max(q.x - pitch * 0.39, q.y - max(PIXEL * 0.55, p_thickness));
  float lit = clamp(p_level - index, 0.0, 1.0);
  vec3 lamp = mix(c0, c1, step(p_level - 1.0, index));
  return vec4(mix(c2 * 0.45, lamp, lit), fillw(d, 0.035));
}`,
});

export const counterArrows = defineShape({
  name: 'counter-reset-arrows',
  about: 'A direction indicator that reverses when the register clears.',
  params: { phase: 0, reset: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * (1.0 - 2.0 * p_reset);
  float n = clamp(floor(x / 0.16 + 0.5), -1.0, 1.0);
  vec2 q = vec2(x - n * 0.16, uv.y - 0.514);
  float d = max(abs(q.x + abs(q.y) * 0.82 - 0.025) - 0.032, abs(q.y) - 0.058);
  float line = max(abs(abs(x) - 0.467) - 0.197, abs(q.y) - 0.014);
  float chase = 1.0 - smoothstep(0.0, 1.3, abs(n - p_phase));
  vec3 arrow = mix(mix(c0, c2, p_reset), c1, 0.7 * chase);
  return vec4(mix(arrow, c0, step(line, d)), fillw(min(d, line), 0.04));
}`,
});
