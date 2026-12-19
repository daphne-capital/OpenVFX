import { defineShape } from '../core/define.ts';

export const coldCrate = defineShape({
  name: 'cold-crate',
  about: 'An open slatted packing case with a recessed mouth, cross braces and studded rim.',
  params: { brace: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float body = max(q.x - 0.88, abs(uv.y + 0.09) - 0.73);
  float lip = max(q.x - 0.95, abs(uv.y - 0.61) - 0.115);
  float mouth = max(q.x + 0.53 * (uv.y - 0.71) - 0.93, abs(uv.y - 0.75) - 0.16);
  float d = min(min(body, lip), mouth);
  vec2 face = vec2(q.x, abs(uv.y + 0.10));
  float groove = abs(fract(uv.x * 3.25 + 0.5) - 0.5);
  vec3 wood = mix(c0, c1, 0.14 + 0.15 * uv.y + 0.08 * sin(floor(uv.x * 3.25 + 0.5) * 3.7));
  wood *= 0.54 + 0.46 * smoothstep(0.02, 0.065, groove);
  float plank = min(abs(face.x * 0.74 - face.y) - p_brace, min(0.735 - face.x, 0.535 - face.y));
  vec3 edge = mix(c0, c1, 0.48 + 0.25 * uv.y);
  vec3 rgb = mix(wood, edge, fillw(plank, 0.11));
  rgb *= 1.0 - 0.45 * stroke(plank, 0.023);
  float opening = max(q.x + 0.55 * (uv.y - 0.71) - 0.82, abs(uv.y - 0.77) - 0.085);
  rgb = mix(rgb, c0 * 0.48, fillw(opening, 0.12));
  rgb = mix(rgb, edge * 0.84, fillw(lip, 0.15));
  rgb = mix(rgb, c2, 0.75 * stroke(uv.y - 0.69, 0.028));
  float stud = length(vec2(q.x - 0.802, abs(uv.y + 0.05) - 0.65)) - 0.036;
  rgb = mix(rgb, c2, fillw(stud, 0.04));
  return vec4(inked(rgb, d * 1.8), fillw(d, 0.15));
}`,
});

export const rimMist = defineShape({
  name: 'rim-mist',
  about: 'A low mound of vapour with overlapping eddies rolling out from the centre.',
  params: { phase: 0, curl: 0.4, seed: 1, lobes: 4 },
  glsl: `vec4 shape(vec2 uv) {
  float a = p_phase;
  vec2 drift = vec2(cos(a), sin(a));
  vec2 cell = uv * vec2(p_lobes, 1.55) + vec2(p_seed, 0.0);
  float roll = vnoise(cell + drift * 0.72);
  float crease = fbm(cell * 1.8 + drift.yx + roll * p_curl);
  float h = 0.57 + p_curl * 0.64 * (roll - 0.43) + 0.18 * (crease - 0.5);
  float d = length(vec2(uv.x, uv.y * 0.94)) - mix(h, 0.85, abs(uv.x));
  d += 0.05 * sin(uv.x * p_lobes * 3.5 + roll * 5.0 + a);
  float lightness = clamp(0.54 + 0.4 * uv.y + 0.45 * (crease - 0.5) + 0.25 * roll, 0.0, 1.0);
  if (EDGE < 0.2) lightness = floor(lightness * 4.0) / 4.0;
  vec3 rgb = mix(mix(c1, c0, smoothstep(0.05, 0.62, lightness)), c2, smoothstep(0.54, 0.99, lightness));
  float coverage = EDGE < 0.2 ? fill(d) : (1.0 - smoothstep(-0.36, 0.08, d)) * (0.62 + 0.38 * crease);
  return vec4(inked(rgb, d * 1.8), coverage);
}`,
});
