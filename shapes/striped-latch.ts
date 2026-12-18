import { defineShape } from '../core/define.ts';

/** All passes use the same lattice, including during the inward wave of closures. */
export const stripedLatch = defineShape({
  name: 'striped-latch',
  about: 'Chamfered cells with clipped diagonal hatching, lit rims and an outside set of registration corners.',
  params: { pass: 0, count: 5, bands: 2, weight: 0.48, slope: 0.8, phase: 0, travel: 0, closure: 0 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_pass > 1.5) {
    // Leave space for edge filtering and the outermost snapped art pixel.
    vec2 a = abs(uv) * 1.16;
    float side = max(a.x, a.y);
    float rail = max(abs(side - 0.958) - 0.028, 0.64 - min(a.x, a.y));
    float tooth = max(abs(side - 0.958) - 0.018, abs(min(a.x, a.y) - 0.57) - 0.023);
    float d = min(rail, tooth);
    return vec4(inked(mix(c0, c1, smoothstep(0.72, 0.91, min(a.x, a.y))), d * 5.0), fillw(d, 0.06));
  }
  float pitch = 1.76 / p_count;
  vec2 id = clamp(floor(uv / pitch + 0.5 * p_count), vec2(0.0), vec2(p_count - 1.0));
  vec2 center = (id + 0.5 - 0.5 * p_count) * pitch;
  vec2 q = (uv - center) / pitch;
  float wave = max(abs(center.x), abs(center.y));
  float on = smoothstep(0.0, 0.32, p_closure - 0.53 * (0.75 - wave));
  float span = (0.376 + 0.086 * p_travel) * (1.0 - on);
  vec2 b = abs(q);
  float edge = max(max(b.x, b.y) - span, (b.x + b.y - 1.69 * span) * 0.7071);
  float odd = mod(id.x + id.y, 2.0);
  if (p_pass > 0.5) {
    float thickness = min(0.137, max(0.086, PIXEL / pitch));
    float rim = abs(edge + thickness * 0.5) - thickness * 0.5;
    float shine = smoothstep(0.05, 0.46, q.y - q.x);
    vec3 tint = mix(c0, c1, shine);
    float d = rim * pitch;
    return vec4(tint, fillw(d, pitch * 0.075) * (1.0 - smoothstep(0.68, 0.83, on)));
  }
  float stepSize = 1.0 / p_bands;
  float lane = q.x - p_slope * q.y + stepSize * (p_phase + 0.5 * odd - p_travel * 0.65);
  float stripe = abs(fract(lane / stepSize + 0.5) - 0.5) - p_weight * 0.5;
  float d = max(edge + 0.102, stripe * stepSize / length(vec2(1.0, p_slope))) * pitch;
  vec3 paint = mix(c0, c1, odd);
  return vec4(inked(paint, d * 10.0), fillw(d, pitch * 0.1));
}`,
});
