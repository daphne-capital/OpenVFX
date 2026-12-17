import { defineShape } from '../core/define.ts';

const bank = { travel: 0, opening: 0, roll: 0, billows: 5, width: 0.78, shadeLevel: 1 };
const field = `
float sweepRadius() {
  return p_travel * length(vec2(ASPECT, 1.0));
}
float bankWidth() {
  return clamp(p_width * (UNIT > 0.0 ? UNIT : 0.24), 0.045, 0.42);
}
`;
const dust = `${field}
float cloud(vec2 q) {
  vec2 st = q * p_billows + vec2(PLAY * 16.0, p_roll);
  return vnoise(st + 0.45 * vnoise(st * 2.3)) * 0.7 + vnoise(st * 3.1 - p_roll) * 0.3;
}
float frontDistance(vec2 q, float n) {
  float spread = 4.0 * p_travel * (1.0 - p_travel);
  return length(q) - sweepRadius() + bankWidth() * spread * (n - 0.5) * 1.55;
}
float shade(float v) {
  return EDGE > 0.2 ? v : floor(v * 4.0 + 0.5) * 0.25;
}
`;

export const dustBank = defineShape({
  name: 'dust-bank',
  about: 'A mottled curtain of dust filling behind the front and clearing on the second pass.',
  params: bank,
  glsl: `${dust}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float n = cloud(q);
  float d = frontDistance(q, n) * (1.0 - 2.0 * p_opening);
  float mask = fillw(d, 0.48);
  if (p_travel >= 1.0) mask = 1.0 - p_opening;
  if (p_travel <= 0.0) mask = p_opening;
  float value = shade(smoothstep(0.15, 0.87, n - 0.09 * length(q)));
  vec3 body = mix(c1, c0, 0.18 + 0.78 * value);
  return vec4(mix(body, c2, value * value * 0.35) * p_shadeLevel, mask);
}`,
});

export const dustRoll = defineShape({
  name: 'dust-roll',
  about: 'A rolling crest of powder with a shadow under its curled edge.',
  params: { ...bank, swell: 0 },
  glsl: `${dust}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float n = cloud(q);
  float w = bankWidth() * p_swell;
  float d = frontDistance(q, n) * (1.0 - 2.0 * p_opening);
  float puff = vnoise(q * p_billows * 1.8 - p_roll + PLAY * 9.0);
  float edge = abs(d) - w * (0.48 + 1.04 * puff);
  float light = shade(smoothstep(-0.9, 0.82, d / max(0.001, w) + n + puff * 1.5 - 1.3));
  vec3 body = mix(c1, c0, min(1.0, 2.0 * light));
  body = mix(body, c2, max(0.0, 2.0 * light - 1.0));
  return vec4(inked(body * p_shadeLevel, edge), fillw(edge, w * 2.0) * smoothstep(0.0, 0.1, p_swell));
}`,
});

export const dustGrit = defineShape({
  name: 'dust-grit',
  about: 'Loose sand grains thrown ahead of the rolling cloud.',
  params: { travel: 0, opening: 0, swell: 0, width: 0.78, grain: 0.38 },
  glsl: `${field}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float width = bankWidth();
  float r = length(q);
  float ahead = (r - sweepRadius()) * (1.0 - 2.0 * p_opening);
  float band = 1.0 - smoothstep(0.0, 2.2 * width, abs(ahead - 1.52 * width));
  float pitch = max(width * (0.32 + 0.34 * p_travel), PIXEL * 3.5);
  vec2 grid = q / pitch + 12.0 * PLAY;
  vec2 cell = floor(grid);
  float h = hash21(cell);
  vec2 offset = vec2(hash21(cell + 1.0), hash21(cell + 2.0)) - 0.5;
  float radius = (0.15 + h * 0.15) * band * p_swell;
  float d = length(fract(grid) - 0.5 - offset * 0.46) - radius;
  float mask = fillw(d * pitch, pitch * 0.2) * step(hash21(cell + 4.0), p_grain);
  return vec4(mix(c0, c1, step(0.7, h)), mask * smoothstep(0.0, 0.04, radius));
}`,
});
