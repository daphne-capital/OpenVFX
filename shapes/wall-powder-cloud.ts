import { defineShape } from '../core/define.ts';

export const powderRoll = defineShape({
  name: 'powder-roll',
  about: 'A turbulent bank of chalk dust curls around a hollowing centre.',
  params: { front: 0.64 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * (4.0 - U) + SEED * 5.0;
  float noise = fbm(w + 0.52 * vnoise(w * 2.3 + U));
  float curl = fbm(w * 2.7 - U * 1.75);
  float r = length(uv) + 0.44 * (noise - 0.5) + 0.19 * (curl - 0.5);
  float erosion = U * U * (0.72 + 1.2 * noise + 0.45 * curl);
  float d = max(r - p_front + 0.22 * erosion, erosion - r - 0.12);
  float ridge = smoothstep(0.42, 0.67, curl + uv.y * 0.26);
  vec3 chalk = mix(mix(c0, c1, noise), c2, ridge);
  float density = EDGE > 0.2 ? 0.45 + 0.52 * curl : 1.0;
  return vec4(inked(chalk, d * 1.6), density * fillw(d, 0.32));
}`,
});

export const powderBrick = defineShape({
  name: 'powder-brick',
  about: 'A broken edge of staggered bricks around the powder print.',
  params: { rows: 6, reach: 0.85 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * p_rows * vec2(0.25, 0.5) + vec2(0.34, 0.38);
  q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 cell = floor(q);
  float grit = hash21(cell + PLAY);
  vec2 edge = (abs(fract(q) - 0.5) - vec2(0.465, 0.435)) * vec2(2.0, 1.0);
  float d = max(edge.x, edge.y) * 2.0 / p_rows;
  float border = length(uv * vec2(0.95, 1.25)) - p_reach + 0.18 * grit
    + 0.12 * (vnoise(uv * 15.0) - 0.5);
  d = max(d, border);
  float bevel = smoothstep(0.82, 0.935, fract(q.y));
  vec3 clay = mix(c0, c1, 0.35 * grit) * (0.28 + 0.16 * grit + 0.21 * bevel);
  return vec4(inked(clay, d * 2.0), fillw(d, 0.06));
}`,
});

export const powderPrint = defineShape({
  name: 'powder-print',
  about: 'Dry stippled pigment clinging to the faces of the bricks.',
  params: { rows: 4, reach: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * p_rows * vec2(0.25, 0.5) + vec2(0.34, 0.38);
  q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 joint = abs(fract(q) - 0.5);
  float grain = hash21(floor(uv * 67.0) + PLAY);
  float cloud = fbm(uv * 4.5 + PLAY * 7.0);
  float d = length(uv) - p_reach + 0.55 * (cloud - 0.5) + 0.21 * (grain - 0.4);
  float recess = smoothstep(0.42, 0.49, max(joint.x, joint.y));
  vec3 pigment = mix(c0, c1, smoothstep(0.34, 0.7, cloud));
  pigment = mix(pigment, c2, smoothstep(0.6, 0.97, grain));
  return vec4(pigment * (1.0 - recess * 0.62), fillw(d, 0.08));
}`,
});
