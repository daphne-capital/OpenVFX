import { defineShape } from '../core/define.ts';

// All three passes sample the same fixed pore field. Only the water level moves.
export const wickingBand = defineShape({
  name: 'wicking-band',
  about: 'A porous bed with a spreading wet seam, a saturated interior and a broken reflective lip.',
  params: { pass: 0, seed: 0, reach: 0.3, roundness: 0, tooth: 0.06, grain: 14, gloss: 0.6, dry: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(p_seed, 3.1);
    float coarse = vnoise(q * 5.2) - 0.5;
    float fleck = vnoise(q * p_grain);
    float pore = vnoise(q * (p_grain * 3.7));
    float grit = 0.6 * fleck + 0.4 * pore;
    float rough = p_tooth * (1.4 * coarse + grit - 0.5);
    float roundness = p_roundness;
    vec2 box = abs(uv) - vec2(0.69, 0.31);
    float bed = mix(length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.21,
                    length(uv) - 0.91, roundness) + 0.09 * (grit - 0.5 + coarse);
    float dry = (p_dry - 0.13 - 0.34 * grit - 0.48 * (0.5 + coarse)) * 0.42;
    bed = max(bed, dry);
    float silt = smoothstep(0.27, 0.73, grit + coarse * 0.3);
    if (p_pass < 0.5) {
      vec3 clay = mix(c0, c1, 0.22 + 0.56 * silt);
      clay = mix(clay, c2, 0.14 + 0.54 * (1.0 - smoothstep(0.2, 0.66, pore)));
      return vec4(inked(clay * (0.52 + 0.42 * grit), bed), fillw(bed, 0.24));
    }
    // A long, nearly level source contracts to a point for a circular wet front.
    float run = max(abs(uv.x) - (0.62 - 0.48 * p_reach) * (1.0 - roundness), 0.0);
    float dist = length(vec2(run, uv.y));
    float edge = dist - p_reach + rough;
    float hole = roundness * p_reach * 0.64 - dist - 0.06 * (1.0 - roundness) - rough * 0.45;
    float wet = max(max(edge, hole), bed + 0.012);
    float lip = 1.0 - smoothstep(0.01, 0.085, -edge);
    if (p_pass < 1.5) {
      vec3 soak = mix(c0, c1, 0.17 + 0.55 * silt);
      soak = mix(soak, c2, 0.46 * lip);
      soak *= 0.13 + 0.17 * grit + 0.23 * lip;
      return vec4(inked(soak, wet), fillw(wet, 0.15));
    }
    float streak = vnoise(q * vec2(7.0, 39.0) - vec2(0.0, p_reach * 2.4 * smoothstep(-0.1, 0.1, uv.y)));
    float ray = 0.74 * streak + 0.26 * fleck;
    float reflection = max((0.825 - 0.25 * p_gloss - ray) * 0.28, wet + 0.026);
    float rim = max(abs(edge + 0.027) - 0.019 * p_gloss, (0.36 - fleck) * 0.21);
    float shine = max(wet + 0.003, min(rim, reflection));
    vec3 sky = mix(c0, c1, smoothstep(0.36, 0.78, fleck));
    sky = mix(sky, c2, 0.38 * max(lip, smoothstep(0.7, 0.89, ray)));
    return vec4(sky * (0.83 + 0.28 * lip), fillw(shine, 0.035));
  }`,
});
