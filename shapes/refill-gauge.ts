import { defineShape } from '../core/define.ts';

// Distances in bar half-heights keep the mitres and highlights independent of the length.
export const refillGauge = defineShape({
  name: 'refill-gauge',
  about: 'A notched gauge, its enamel fill and a traveling pool of light, drawn on matching coordinates.',
  params: { layer: 0, aspect: 6, level: 0.5, divisions: 6, band: 0.2, softness: 0.3, gleam: 1, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float span = p_aspect * 0.89;
  vec2 q = vec2(uv.x * p_aspect - 0.24 * uv.y, uv.y);
  vec2 b = abs(q) - vec2(span, 0.64);
  float d = max(max(b.x, b.y), (b.x + b.y + 0.18) * 0.7071);
  float edge = mix(-span, span, p_level);
  float gap = edge - q.x;
  float tick = abs(fract((q.x / span + 1.0) * 0.5 * p_divisions + 0.5) - 0.5) * 2.0 * span / p_divisions;
  if (p_layer < 0.5) {
    float rim = smoothstep(-0.015, 0.05, d);
    float cut = fillw(max(tick - max(0.074, PIXEL * 0.52), 0.27 - abs(q.y)), 0.08);
    vec3 well = c0 * (0.21 + 0.08 * q.y);
    vec3 rail = mix(c0, c1, 0.35 + 0.28 * q.y);
    vec3 paint = mix(well, rail, rim);
    paint = mix(paint, c2, 0.52 * cut);
    return vec4(inked(paint, d - 0.15), fillw(d - 0.15, 0.13));
  }
  if (p_layer < 1.5) {
    float face = max(d + 0.075, -gap);
    float grade = 0.36 + 0.21 * q.y + 0.12 * smoothstep(0.08, 0.12, q.y);
    vec3 enamel = mix(c1, c0, grade);
    enamel *= 0.83 + 0.17 * smoothstep(-0.46, -0.39, q.y);
    float reflection = fillw(abs(q.y - 0.36) - 0.145, 0.12);
    enamel = mix(enamel, c2, 0.76 * reflection);
    float notch = fillw(max(tick - max(0.075, PIXEL * 0.52), q.y + 0.20), 0.08);
    return vec4(inked(enamel * (1.0 - 0.52 * notch), face * 1.9), fillw(face, 0.12));
  }
  float radius = p_band * 2.0 * span;
  float t = (gap + 0.09 * q.y) / radius;
  float pool = 1.0 - smoothstep(0.0, 1.0, abs(t - p_softness * 0.23));
  float blade = 1.0 - smoothstep(0.03, 0.12 + p_softness * 0.55, abs(t));
  float front = smoothstep(-0.48 * p_softness, 0.02, gap / radius);
  float gate = fillw(d + 0.06, 0.1) * front;
  float shine = max(pool * 0.83, blade) * gate;
  vec3 hot = mix(c0, c1, max(blade, pool * p_softness));
  float flare = abs(q.x - edge) * 3.4 + abs(q.y) * 0.95;
  float ray = fillw(flare - 0.98 * p_gleam * (1.0 - p_softness), 0.1);
  hot = mix(hot, c2, ray * 0.26);
  float cover = max(shine, ray) * p_strength;
  if (EDGE < 0.2) cover = smoothstep(0.26, 0.35, cover);
  return vec4(hot, cover);
}`,
});
