import { defineShape } from '../core/define.ts';

/** The surface and buried clods deform in the same coordinates as the heap compacts. */
export const dirtHeap = defineShape({
  name: 'dirt-heap',
  about: 'A bank of loose soil with a broken crest, exposed faces and small embedded stones.',
  params: { rough: 0.1, lean: 0, slump: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / 0.9, (uv.y + 0.77) / 1.53);
  float seed = PLAY * 17.0;
  float x = q.x - p_lean * (1.0 - abs(q.x));
  float flank = max(0.0, 1.0 - abs(x));
  float lumps = vnoise(vec2(q.x * 7.0, seed)) - 0.5;
  float grit = vnoise(vec2(q.x * 39.0, seed + 5.0)) - 0.5;
  float crest = flank * (1.0 + 0.15 * abs(x) + p_slump * 0.22 * abs(x));
  crest += p_rough * (lumps * 1.5 + grit * 0.7) * smoothstep(0.0, 0.18, flank);
  float toe = -0.06 * (1.0 - q.x * q.x) + p_rough * 0.32 * grit;
  float d = max(abs(q.x) - 1.0, max(q.y - crest, toe - q.y));

  // Off-centre gullies split the cap into lit and shaded faces.
  float depth = crest - q.y;
  float rill = vnoise(vec2(q.x * 5.5 + q.y * 1.4, q.y * 3.5 + seed)) - 0.5;
  float face = x + 0.25 * depth + 0.45 * lumps + 0.14 * grit + 0.75 * rill;
  float top = 1.0 - smoothstep(0.08, 0.13, depth + 0.12 * face + 0.13 * lumps + 0.18 * rill);
  float shade = smoothstep(-0.23, 0.22, face) * 0.66 + 0.34 * smoothstep(0.16, 0.48, depth);
  vec3 earth = mix(c0, c1, min(1.0, shade));
  earth = mix(earth, c2, top * 0.85);
  vec2 grid = vec2(q.x * 9.0 + seed, q.y * 6.5);
  grid.x += floor(grid.y) * 0.41;
  vec2 cell = floor(grid);
  float r = hash21(cell);
  vec2 local = fract(grid) - 0.5 + 0.26 * vec2(r - 0.5, hash21(cell + 8.0) - 0.5);
  float chip = abs(local.x + 0.3 * local.y) + 1.25 * abs(local.y);
  float fleck = (1.0 - smoothstep(0.24, 0.31, chip + 0.16 * r)) * step(0.32, r);
  earth = mix(earth, mix(c1, c2, step(0.72, r)), fleck);
  earth *= 0.75 + 0.25 * smoothstep(-0.03, 0.16, q.y) + 0.13 * lumps;
  return vec4(inked(earth, d * 1.5), fillw(d, 0.24));
}`,
});
