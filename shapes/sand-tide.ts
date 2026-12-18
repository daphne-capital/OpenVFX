import { defineShape } from '../core/index.ts';

// Shared coordinates keep the grain, high water lines and glints registered as the film drains.
export const sandTide = defineShape({
  name: 'sand-tide',
  about: 'A granular beach hollow with a stepped drying front and streaks of reflected sky.',
  params: { pass: 0, front: 1, bands: 4, grain: 44, depth: 0.64, gloss: 1, drift: 0, cover: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_depth);
    vec2 seed = vec2(PLAY * 11.0, PLAY * 7.0);
    float wide = vnoise(q * 3.2 + seed);
    float fine = vnoise(q * 13.0 + seed);
    float r = length(q) + (wide - 0.5) * 0.14 + (fine - 0.5) * 0.052;
    float edge = r - 0.86 * p_cover;
    vec2 grains = q * p_grain;
    float grit = hash21(floor(grains) + seed);
    float speck = hash21(floor(grains * 0.47 + seed));
    float sand = 0.69 + 0.19 * wide + 0.13 * grit - 0.11 * step(0.86, speck);
    float pool = r - p_front;
    float phase = r * p_bands / 0.80 + 0.12 * fine;
    float ridge = fract(phase);
    float track = smoothstep(0.54, 0.95, ridge) * (0.4 + 0.6 * fine);
    if (p_pass < 0.5) {
      vec3 bed = mix(c0, c1, 0.16 + 0.27 * grit + 0.21 * step(0.91, grit));
      bed = mix(bed, c2, 0.18 * step(0.81, speck));
      return vec4(inked(bed * sand, edge), fillw(edge, 0.12));
    }
    if (p_pass < 1.5) {
      float bank = (0.019 + 0.023 * fine) * min(1.0, 4.8 / p_bands);
      float stain = min(abs(ridge - 0.70) * 0.80 / p_bands - bank, pool);
      float amount = smoothstep(-0.024, 0.018, pool);
      vec3 film = mix(c0, c1, 0.22 + 0.43 * track + 0.12 * grit);
      film *= 0.54 + 0.24 * fine + 0.15 * grit;
      float crest = smoothstep(0.62, 0.79, ridge);
      vec3 rim = mix(c0 * 0.63, c2, crest) * sand;
      vec3 wet = mix(film, rim, amount);
      float line = 1.0 - smoothstep(0.005, 0.040, abs(pool + 0.025));
      wet = mix(wet, c2, line * 0.72);
      float d = max(edge + 0.012, stain + 0.011 * (grit - 0.5));
      return vec4(wet, fillw(d, 0.04));
    }
    // Long broken highlights follow the wet part of the surface, not the exposed grains.
    vec2 flow = q * vec2(4.0, 19.0) + seed;
    float ripples = vnoise(flow + vec2(p_drift, 0.75 * wide));
    float path = q.x + 0.28 * q.y - 0.21 * sin(p_drift * 1.5 + PLAY * 4.0);
    float stripe = exp(-5.0 * path * path);
    float spec = ripples + stripe * 0.26 + grit * 0.085;
    float shine = (0.99 - 0.14 * p_gloss - spec) * 0.14;
    float lip = abs(pool + 0.052) - 0.012 * p_gloss;
    float mark = min(shine, max(lip, (0.47 - fine) * 0.18));
    float d = max(max(edge + 0.024, pool + 0.009), mark);
    vec3 sky = mix(c0, c1, smoothstep(0.69, 1.08, spec));
    sky = mix(sky, c2, 0.8 * smoothstep(0.98, 1.18, spec));
    return vec4(sky, fillw(d, 0.025));
  }`,
});
