import { defineShape } from '../core/define.ts';

export const spawnBead = defineShape({
  name: 'spawn-bead',
  about: 'A jelly egg with a pigmented embryo, a refracting lower rim and a pair of surface reflections.',
  params: { embryo: 0.36, lean: 0, bob: 0, glint: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.04 * uv.y * uv.y, 0.035 * uv.x * uv.x);
  float r = length(q);
  float d = r - 0.87;
  float lip = smoothstep(0.58, 0.84, r);
  float caustic = stroke(length(q + vec2(0.055, 0.1)) - 0.655, 0.075)
                * smoothstep(0.15, 0.57, -q.y + 0.32 * q.x);
  vec3 gel = mix(c0, c1, smoothstep(-0.7, 0.56, q.y - 0.4 * q.x) * 0.63);
  gel = mix(gel, c2, lip * 0.64 + caustic * 0.32);
  vec2 e = q - vec2(p_lean, p_bob);
  e.y += 0.45 * e.x * e.x;
  float cell = length(e * vec2(0.94, 1.09)) - p_embryo;
  float body = fillw(cell, 0.28);
  float sheen = fillw(length(e - vec2(-0.07, 0.1)) - p_embryo * 0.73, 0.3);
  vec3 pigment = c1 * 0.085 + c0 * (0.045 + sheen * 0.12);
  vec3 col = mix(gel, pigment, body);
  float fleck = fillw(length((q - vec2(-0.36, 0.5)) * vec2(0.84, 1.26)) - 0.15 * p_glint, 0.14);
  float dotLight = fillw(length(q - vec2(-0.55, 0.27)) - 0.065 * p_glint, 0.1);
  float reflection = max(fleck, dotLight);
  col = mix(col, c2, reflection);
  float clarity = EDGE > 0.2 ? 0.42 + 0.42 * lip + 0.14 * caustic : 1.0;
  return vec4(inked(col, d), fill(d) * max(clarity, max(body, reflection)));
}`,
});
