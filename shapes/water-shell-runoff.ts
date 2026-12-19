import { defineShape } from '../core/define.ts';

export const runoffValve = defineShape({
  name: 'runoff-valve',
  about: 'A scallop valve with a fluted lip, curved growth bands and a pair of hinge ears.',
  params: { ribs: 11, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * 1.5, uv.y + 0.6);
  float a = atan(q.x, max(0.0001, q.y));
  float r = length(q);
  float wave = (a / 2.24 + 0.5) * p_ribs;
  float rib = 0.5 - 0.5 * cos(6.283185 * wave);
  float lip = 1.37 + 0.072 * rib - 0.22 * smoothstep(0.75, 1.12, abs(a));
  float side = abs(q.x) * 0.435682 - q.y * 0.9001;
  float fan = max(r - lip, side);
  vec2 h = vec2(abs(q.x), q.y);
  float ear = max(max(h.x - 0.365, -h.y - 0.025 + h.x * 0.12), h.y - 0.19 + 0.36 * h.x);
  float knot = length(h * vec2(0.60, 1.0)) - 0.115;
  float hinge = min(ear, knot);
  float d = min(fan, hinge) - 0.012;
  float crest = 0.5 - 0.5 * cos(6.283185 * wave + 0.72);
  float relief = smoothstep(0.11, 0.48, r) * smoothstep(0.01, 0.12, -side);
  float shade = 0.25 + 0.22 * q.y - 0.14 * q.x + relief * (0.50 * crest - 0.25);
  vec3 base = mix(c1, c0, clamp(shade, 0.0, 1.0));
  float growth = r - rib * 0.023 + p_phase;
  float bands = 1.0 - smoothstep(0.009, 0.029, abs(fract(growth * 3.5) - 0.5) / 3.5);
  base *= 0.78 + 0.22 * smoothstep(0.0, 0.8, r) - 0.13 * bands * relief;
  float enamel = smoothstep(0.66, 1.0, crest) * (0.36 + 0.28 * r) * relief;
  float edge = smoothstep(-0.12, -0.07, r - lip) * (0.35 + 0.55 * rib);
  vec3 col = mix(base, c2, max(enamel, edge));
  col *= 1.0 - 0.26 * (1.0 - smoothstep(0.0, 0.05, abs(r - lip + 0.15)));
  if (hinge < fan) {
    float grain = 0.5 + 0.5 * cos(42.0 * h.x / (1.0 + h.y));
    col = mix(c1, c0, 0.26 + 0.33 * grain + 0.31 * smoothstep(-0.09, 0.08, h.y));
    col = mix(col, c2, 0.37 * smoothstep(-0.035, 0.0, hinge));
  }
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});

export const runoffBead = defineShape({
  name: 'runoff-bead',
  about: 'A water lens with a pulled neck, two reflected lights and a lower caustic.',
  params: { pinch: 0, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x *= 1.0 + p_pinch * smoothstep(-0.36, 0.8, q.y);
  q.y += 0.11 * p_pinch;
  float d = length(q) - 0.81;
  vec3 col = mix(c1, c0, smoothstep(-0.55, 0.6, q.y + 0.36 * q.x));
  float arc = abs(length(q - vec2(-0.09, 0.15)) - 0.69);
  col = mix(col, c2, 0.87 * fillw(arc - 0.081, 0.24) * smoothstep(0.0, 0.45, -q.y));
  vec2 spot = q - vec2(-0.27 + p_glint, 0.34);
  float shine = length(vec2(spot.x + spot.y * 0.41, spot.y * 0.8)) - 0.206;
  shine = min(shine, length(q - vec2(0.112 + p_glint, 0.42)) - 0.094);
  col = mix(col, c2, fillw(shine, 0.23));
  col = mix(col, c1 * 0.24, smoothstep(-0.175, -0.085, d));
  return vec4(inked(col, d), fillw(d, 0.35));
}`,
});
