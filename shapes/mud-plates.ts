import { defineShape } from '../core/index.ts';

// All three passes use the same play seed and coordinates. The cracks can also
// be laid over an existing ground texture without drawing the mud underneath.
export const mudPlates = defineShape({
  name: 'mud-plates',
  about: 'An eroded patch of silt, its opening fissures and their sunlit curling edges.',
  params: { pass: 0, cells: 3, gap: 0.06, rough: 0.5, front: 0, rim: 0.04, reach: 1, wear: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 seed = vec2(PLAY * 13.0, PLAY * 7.0);
    vec2 q = uv * vec2(1.0, 1.14);
    float lumps = vnoise(q * 3.7 + seed) - 0.5;
    float grit = vnoise(q * 34.0 + seed) - 0.5;
    float fleck = vnoise(q * 91.0 + seed) - 0.5;
    float bank = length(q) - 0.81 * p_reach + 0.19 * lumps + 0.048 * grit;
    float dry = smoothstep(-0.14, 0.09, p_front - length(q + vec2(0.28, -0.13)) + 0.31 * lumps + 0.09 * grit);
    vec2 field = q * p_cells + seed + p_rough * vec2(grit * 0.12 + lumps * 0.26, fleck * 0.046 - grit * 0.12);
    vec2 base = floor(field);
    vec2 local = fract(field);
    float first = 9.0;
    float second = 9.0;
    vec2 a = vec2(0.0);
    vec2 b = vec2(0.0);
    float clay = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 idx = vec2(float(i), float(j));
        vec2 id = base + idx;
        vec2 rnd = vec2(hash21(id), hash21(id + vec2(5.3, 11.7)));
        vec2 delta = idx + 0.5 + 0.82 * (rnd - 0.5) - local;
        float d = dot(delta, delta);
        if (d < first) {
          second = first;
          b = a;
          first = d;
          a = delta;
          clay = rnd.x;
        } else if (d < second) {
          second = d;
          b = delta;
        }
      }
    }
    vec2 normal = normalize(b - a);
    float seam = (second - first) * 0.5 / max(length(b - a), 0.01);
    float opening = smoothstep(0.04, 0.8, p_front - length(q + vec2(0.28, -0.13)) + 0.31 * lumps);
    float split = dry * (0.6 + 0.6 * opening) * p_gap * (0.86 + lumps * 0.58 + grit * 0.4);
    float erosion = p_wear * (0.75 + clay * 0.47);
    float edge = bank;
    if (p_wear > 0.0) {
      edge = max(bank, (erosion - seam) / p_cells - 0.02 * (1.0 - p_wear));
    }
    float lip = seam - split;
    float sun = dot(normal, vec2(-0.6, 0.8));
    if (p_pass < 0.5) {
      float chalk = 0.44 + clay * 0.38 + 0.13 * lumps;
      vec3 wet = mix(c1, c0, 0.24 + lumps * 0.32);
      float slope = smoothstep(-0.32, 0.32, dot(a, vec2(0.6, -0.8)) + 0.08 * grit);
      vec3 crust = mix(c0, c2, 0.25 + 0.38 * slope + 0.12 * clay + 0.12 * lumps);
      vec3 paint = mix(wet * 0.62, crust * (0.5 + chalk * 0.54), dry);
      paint *= 0.9 + 0.22 * grit + 0.19 * fleck + 0.2 * lumps;
      paint *= 1.0 - dry * 0.28 * (1.0 - smoothstep(0.0, 0.17, lip));
      return vec4(inked(paint, bank), fillw(edge, 0.07));
    }
    if (p_pass < 1.5) {
      float fissure = max(edge, (seam - split + 0.025 * (1.0 - dry)) / p_cells);
      vec3 wall = mix(c0 * 0.13, c1 * 0.44, smoothstep(0.46, 1.0, seam / max(split, 0.001)));
      return vec4(wall, fillw(fissure, 0.025) * smoothstep(0.02, 0.24, dry));
    }
    float wide = p_rim * dry * (0.56 + 0.55 * sun + 0.37 * grit);
    float ridge = max(edge, max(-lip, lip - wide) / p_cells);
    vec3 curl = mix(c0, c1, 0.3 + 0.26 * sun) * (0.78 + 0.21 * sun);
    return vec4(curl, fillw(ridge, 0.018) * smoothstep(0.08, 0.48, dry));
  }`,
});
