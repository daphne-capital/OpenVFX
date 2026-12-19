import { defineShape } from '../core/define.ts';

export const squareWash = defineShape({
  name: 'square-paint-wash',
  about: 'Cross-grain brush tracks surrounded by a spreading waterline and a slower band of deposited pigment.',
  params: { face: 0.49, bleed: 0.32, depth: 0.8, passes: 4, tooth: 0.74, seed: 1, wet: 0, lay: 0, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 paper = uv + vec2(p_seed, 0.13 * p_seed);
  float grain = vnoise(paper * 47.0) - 0.5;
  float cloud = vnoise(paper * 4.3) - 0.5;
  float fibre = vnoise(vec2(paper.x * 3.0, paper.y * 82.0)) - 0.5;
  float track = (p_face - uv.y + 0.022 * cloud + 0.015 * uv.x) * p_passes / (2.0 * p_face);
  float row = floor(track);
  float tint = hash21(vec2(row, p_seed));
  float bristle = p_tooth * (0.085 * fibre + 0.045 * (tint - 0.5));
  vec2 edge = abs(uv) - vec2(p_face) + vec2(bristle, p_tooth * (0.035 * cloud + 0.01 * grain));
  float square = max(edge.x, edge.y);
  float clear = mix(-p_face - 0.12, p_face + 0.12, p_lay) + p_bleed * smoothstep(0.85, 1.0, p_lay);
  float sweep = -uv.y - clear + 0.044 * cloud;
  if (p_layer > 1.5) {
    float d = max(square, sweep);
    float overlap = 1.0 - smoothstep(0.0, 0.17, fract(track));
    float drag = 0.5 + 0.44 * fibre + 0.24 * cloud + 0.13 * grain;
    float load = 0.5 + 0.26 * (tint - 0.5) + 0.26 * uv.x / p_face + 0.22 * fibre;
    vec3 pigment = mix(c0, c1, clamp(load + 0.19 * overlap, 0.0, 1.0));
    vec3 paint = mix(pigment, c2, clamp(0.16 + 0.39 * drag - 0.19 * overlap - 0.21 * uv.x, 0.0, 0.78));
    paint *= 0.91 + 0.17 * cloud + 0.13 * fibre + 0.12 * tint - 0.11 * overlap;
    return vec4(inked(paint, 3.0 * d), fillw(d, 0.15));
  }
  // The water runs ahead of the heavier pigment and rounds the four corners.
  vec2 q = abs(uv) - p_face;
  float distanceOut = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
  float tide = cloud + 0.44 * (vnoise(paper * 13.0) - 0.5) + 0.21 * grain;
  float reach = p_bleed * (0.19 + 0.81 * sqrt(p_wet)) * (0.88 + p_tooth * 0.27 * tide);
  float outer = distanceOut - reach;
  float inner = max(-square - 0.046, sweep);
  float concentration = clamp(p_wet * p_depth * (1.1 + 0.34 * tide), 0.0, 1.0);
  if (p_layer < 0.5) {
    float d = max(outer, inner);
    float bank = smoothstep(0.64, 0.99, distanceOut / max(0.01, reach));
    vec3 water = mix(mix(c0, c2, 0.24 - 0.18 * bank), c1, 0.52 * concentration);
    water *= (0.98 + 0.31 * tide + 0.18 * grain) * (1.0 - 0.55 * concentration - 0.19 * bank);
    float cover = EDGE < 0.2 ? 1.0 : 0.68 + 0.24 * concentration + 0.08 * bank;
    return vec4(inked(water, 3.4 * d), fillw(d, 0.28) * cover);
  }
  float front = p_bleed * p_wet * (0.46 + 0.34 * tide + 0.11 * fibre);
  float d = max(inner, max(distanceOut - front, outer));
  float deposit = smoothstep(0.0, 0.18, distanceOut / p_bleed);
  vec3 pool = mix(c0, mix(c1, c2, 0.25), 0.12 + 0.34 * deposit + 0.15 * tide);
  pool *= (1.0 - 0.75 * concentration) * (0.84 + 0.2 * grain + 0.13 * tide);
  return vec4(pool, fillw(d, 0.13));
}`,
});
