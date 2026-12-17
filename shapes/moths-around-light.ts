import { defineShape } from '../core/define.ts';

export const nightMoth = defineShape({
  name: 'night-moth',
  about: 'A pair of patterned forewings and round hindwings folding over a narrow body.',
  params: { opening: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x) / p_opening, uv.y);
  float fore = length((q - vec2(0.45, 0.16 + q.x * 0.18)) * vec2(0.76, 1.0)) - 0.32;
  float hind = length((q - vec2(0.34, -0.21)) * vec2(0.89, 1.0)) - 0.27;
  float body = length(uv * vec2(1.0, 0.24)) - 0.124;
  float feeler = length(vec2(q.x - 0.65 * (q.y - 0.34), max(0.0, abs(q.y - 0.52) - 0.17))) - 0.038;
  float d = min(min(body, feeler), min(fore, hind) * p_opening);
  vec3 wing = mix(c1, c0, fillw(fore + 0.055, 0.2));
  float dotD = length(q - vec2(0.61, 0.32)) - 0.105;
  vec3 pigment = mix(wing, c2, fillw(min(dotD, body), 0.2));
  return vec4(inked(pigment, d), fillw(d, 0.35));
}`,
});

export const beamMist = defineShape({
  name: 'beam-mist',
  about: 'Thin shelves of vapour catching the light from within.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.28);
  float cloud = fbm(q * vec2(2.7, 5.0) + vec2(cos(p_phase), sin(p_phase)) * 0.42 + PLAY * 9.0);
  float d = length(q) + 0.43 * (0.5 - cloud);
  float rim = d - 0.64;
  float inside = fill(d - 0.47);
  vec3 tint = mix(c0, c1, mix(inside, 1.0 - smoothstep(0.05, 0.76, d), EDGE));
  float opacity = mix(fill(rim), (1.0 - smoothstep(0.05, 0.89, d)) * (0.25 + 0.54 * cloud), EDGE);
  return vec4(inked(tint, rim), opacity);
}`,
});

export const mothBeacon = defineShape({
  name: 'moth-beacon',
  about: 'An incandescent pearl that can stretch into a curling candle flame.',
  params: { flame: 0, curl: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x += p_flame * (sin(6.0 * q.y + p_curl) * 0.075 + 0.12 * q.y) * (0.65 + q.y);
  q.y *= 1.0 - p_flame * (0.36 - 0.32 * max(-q.y, 0.0));
  q.x *= 1.0 + p_flame * (0.65 + 1.88 * q.y);
  float d = length(q) - 0.49;
  float hot = fillw(length(q + vec2(0.0, p_flame * 0.15)) - 0.27, 0.6);
  vec3 color = mix(mix(c1, c0, fill(d + 0.09)), c2, hot);
  return vec4(inked(color, d), max(fill(d), EDGE * halo(max(0.0, d), 0.22 - 0.12 * p_flame)));
}`,
});
