import { defineShape } from '../core/define.ts';

// Work in half-heights so the corner cuts and bevels keep their angles as the rail gets longer.
export const dustChargeTrack = defineShape({
  name: 'dust-charge-track',
  about: 'A recessed gauge with chamfered ends and a pair of split terminal caps.',
  params: { ratio: 6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv * vec2(p_ratio, 1.0)) * 1.2;
  vec2 edge = q - vec2(p_ratio - 0.48, 0.72);
  float shell = max(max(edge.x, edge.y), (edge.x + edge.y + 0.26) * 0.7071);
  float cap = max(abs(q.x - p_ratio + 0.27) - 0.105, q.y - 0.38);
  float d = min(shell, cap);
  vec3 base = c0 * (0.44 + 0.20 * uv.y);
  vec3 bevel = mix(c1, c2, smoothstep(-0.6, 0.65, uv.y));
  vec3 paint = mix(base, bevel, smoothstep(-0.18, -0.145, d));
  return vec4(inked(paint, d * 1.4), fillw(d, 0.24));
}`,
});

export const dustChargeCells = defineShape({
  name: 'dust-charge-cells',
  about: 'Inclined charge cells lit in sequence by a moving contact.',
  params: { ratio: 6, steps: 10, progress: 0.5, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float span = p_ratio - 0.86;
  float x = uv.x * p_ratio - uv.y * 0.36;
  float pitch = 2.0 * span / p_steps;
  float phase = (x + span) / pitch;
  float gap = (abs(fract(phase) - 0.5) - 0.42) * pitch;
  float front = x - (2.0 * p_progress - 1.0) * span;
  float d = max(max(abs(uv.y) - 0.435, abs(x) - span), max(front, gap));
  vec3 tint = mix(c1, c0, smoothstep(-1.0, 0.4, uv.x));
  tint = mix(tint, c2, 0.42 * smoothstep(0.12, 0.18, uv.y));
  tint = mix(tint, c2, max(p_shine, smoothstep(-0.64, -0.02, front)));
  return vec4(inked(tint, d * 2.0), fillw(d, 0.15));
}`,
});
