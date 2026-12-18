import { defineShape } from '../core/index.ts';

// The three passes share a shoreline and a displaced wave field. Using PLAY
// rather than SEED keeps the reflections pinned to the crests across layers.
export const coolingPool = defineShape({
  name: 'cooling-pool',
  about: 'A rippled meniscus, waves of heat and broken sky reflections on a shallow pool.',
  params: { pass: 0, depth: 0.52, swell: 0.07, phase: 0, heat: 1, waves: 3, shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float seed = PLAY * 6.283185;
    float drift = U * (2.0 - U);
    vec2 f = q * vec2(2.1, 3.7) + vec2(seed, -seed);
    float tide = vnoise(f + vec2(-drift, drift)) - 0.5;
    float chop = vnoise(2.3 * f - vec2(0.3, drift)) - 0.5;
    float shore = length(q) - 0.81 - p_swell * (1.55 * tide + 0.65 * chop + 0.31 * sin(q.x * 7.0 + seed));
    float edge = shore * p_depth;
    vec2 focus = q - vec2(0.08 * sin(seed + drift), 0.09 * cos(seed));
    float r = length(focus) + (0.14 * tide + 0.055 * chop) * (0.45 + p_heat);
    float wave = cos(6.283185 * (r * p_waves - p_phase));
    float crest = smoothstep(0.18, 0.99, wave);
    float hot = p_heat * (1.0 - smoothstep(0.04, 0.86, r));
    float roll = clamp(0.45 + tide + chop * 0.33 + 0.18 * wave, 0.0, 1.0);
    if (p_pass < 0.5) {
      vec3 body = mix(c0 * (0.27 + 0.46 * roll + 0.21 * p_heat), c1, hot * (0.62 + 0.38 * crest));
      float lip = (1.0 - smoothstep(0.025, 0.19, -shore)) * (0.5 - 0.46 * q.y);
      body = mix(body, c2, lip * (0.62 + 0.38 * p_heat));
      return vec4(inked(body, edge), fillw(edge, 0.28));
    }
    if (p_pass < 1.5) {
      float energy = hot * 0.65 + p_heat * (0.45 + 0.28 * tide);
      float band = (1.0 - wave) * 0.055 - energy * 0.043 + 0.042 * chop + 0.011;
      float pool = length(focus * vec2(0.85, 1.3)) - 0.27 * p_heat + 0.12 * tide + 0.07 * chop;
      float d = max(min(band, pool), (shore + 0.088) * p_depth);
      vec3 light = mix(c0, c1, clamp(0.56 * crest + 0.38 * hot, 0.0, 1.0));
      light = mix(light, c2, smoothstep(0.19, 0.78, hot));
      return vec4(light * (0.45 + 0.55 * p_heat), fillw(d, 0.1));
    }
    float streak = sin(29.0 * q.y + 3.0 * tide + 1.2 * wave + seed - 3.0 * drift);
    float broken = vnoise(vec2(q.x * 5.0 + seed, q.y * 10.0 - drift));
    float gloss = p_shine * (0.5 + 0.5 * p_heat);
    float glint = (1.0 - streak) * 0.026 + 0.07 * (0.62 - broken) - 0.021 * gloss;
    float rim = abs(shore + 0.078) * p_depth - 0.018 * gloss;
    rim = max(rim, 0.06 * (0.2 - q.y - tide));
    float reflection = abs(q.y - 0.31 + 0.15 * tide + 0.052 * wave) - gloss * (0.14 + 0.18 * broken);
    float sheet = max(reflection * p_depth, 0.08 * (0.39 - broken));
    float cut = min(rim, max(min(glint, sheet), (shore + 0.12) * p_depth));
    vec3 sky = mix(c0, c1, smoothstep(0.67, 0.97, broken));
    return vec4(sky * (0.65 + 0.35 * p_heat), fillw(cut, 0.065));
  }`,
});
