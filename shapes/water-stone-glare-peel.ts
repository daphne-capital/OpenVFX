import { defineShape } from '../core/define.ts';

export const shoalStone = defineShape({
  name: 'shoal-stone',
  about: 'A river cobble with a submerged foot, sloping crown and a worn mineral seam.',
  params: { grain: 1, wave: 0, wet: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.x += 0.09 * q.y * sin(p_grain) + 0.022 * p_wet * sin(q.y * 7.0 + p_wave);
    q.y += 0.09 * q.x * q.x + 0.055 * sin(4.2 * q.x + p_grain);
    float bevel = 0.78 + 0.06 * sin(p_grain + 3.1 * q.y);
    float d = length(q) - bevel - 0.08 * abs(q.x * q.y);
    float foot = length(q + vec2(-0.04, 0.095)) - bevel - 0.05;
    float facet = length(q * vec2(0.86, 1.0) + vec2(0.17, -0.38));
    float top = smoothstep(0.0, 0.55, -d) * 0.25 + 0.75 * fillw(facet - 0.63, 0.45);
    float vein = abs(q.y + q.x * 0.35 + 0.1 * sin(q.x * 4.0 + p_grain) - 0.22);
    float seam = fillw(vein - 0.046, 0.08) * smoothstep(0.2, 0.95, sin(p_grain));
    float gleam = fillw(length((q + vec2(0.23, -0.43)) * vec2(0.52, 1.8)) - 0.14, 0.1);
    vec3 rock = mix(c1 * 0.47, c0, 0.24 + top * 0.63);
    rock = mix(rock, c2, 0.35 * seam + 0.52 * gleam);
    vec3 col = mix(c1 * 0.21, inked(rock, d), fillw(d, 0.24));
    return vec4(col, fillw(min(d, foot), 0.26));
  }`,
});

// The bed, reflected sky and broken surface highlights share a shoreline and wave phase.
export const shoalWater = defineShape({
  name: 'shoal-water',
  about: 'A rippled shallows with a travelling curl of reflected sky and a broken sun path.',
  params: { layer: 0, reveal: 0, wave: 0, chop: 1, bands: 7, feather: 0.1, slant: 0.45, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    float time = p_wave;
    float phase = p_seed;
    float swell = sin(5.0 * x + 3.0 * y + time) + 0.48 * sin(11.0 * x - time * 1.42 + phase);
    float level = y + p_chop * 0.036 * swell;
    float ridge = level * p_bands * 3.14 + 1.25 * sin(4.6 * x + 2.0 * y + time * 0.52) - time;
    float ripple = vnoise(vec2(5.0 * x + phase, 12.0 * level - time * 0.55));
    float crest = 0.82 * sin(ridge + 3.4 * ripple) + 0.46 * sin(ridge * 1.93 + 8.0 * x + phase);
    float edge = length(vec2(x, y + 0.022 * swell)) - 0.91
      + 0.028 * sin(17.0 * level + phase) + 0.017 * sin(32.0 * level - 3.0 * x + time);
    float coast = fillw(edge, 0.23);
    if (p_layer < 0.5) {
      float sand = vnoise(uv * vec2(18.0, 23.0) + phase);
      vec3 bed = mix(c1 * 0.58, c0 * 0.52, 0.2 + 0.17 * level + 0.24 * sand);
      float shallows = smoothstep(-0.32, 0.0, edge) * (0.51 + 0.21 * crest);
      return vec4(inked(mix(bed, c2, shallows), edge * 1.6), coast);
    }
    float curl = level + p_slant * x + p_chop * (0.06 * crest + 0.1 * sin(3.1 * x - 0.8 * time));
    float reach = 1.19 + 0.33 * abs(p_slant) + 0.12 * p_chop;
    float front = mix(-reach, reach, p_reveal);
    float distanceToLip = front - curl;
    float width = p_feather;
    float peel = 1.0 - smoothstep(-width, width, distanceToLip);
    float thin = smoothstep(0.32, 1.35, width);
    float opacity = mix(peel, 1.0 - p_reveal, thin);
    if (EDGE < 0.2) {
      float cut = 0.48 + 0.3 * sin(ridge) + 0.15 * sin(8.0 * x - 3.0 * y + phase);
      opacity = step(cut, opacity);
    }
    float path = x + 0.34 * level + 0.09 * swell + 0.07 * crest;
    float mirror = 1.0 - smoothstep(0.05, 0.78, abs(path));
    float light = smoothstep(0.32, 0.98, crest + 0.58 * mirror);
    if (p_layer < 1.5) {
      float lip = (1.0 - thin) * halo(abs(distanceToLip + 0.05), 0.105);
      vec3 sky = mix(c1, c0, clamp(0.47 + 0.27 * level + 0.2 * crest, 0.0, 1.0));
      sky = mix(sky, c2, clamp(0.035 + 0.24 * mirror + 0.31 * light + 0.7 * lip, 0.0, 1.0));
      return vec4(inked(sky, edge * 1.6), opacity * coast);
    }
    float glint = crest + 0.39 * cos(12.0 * x - 5.0 * y + time) + 0.44 * mirror;
    float broken = fillw((1.28 + 0.19 * opacity - glint) * 0.066, 0.039);
    float thread = stroke(distanceToLip + 0.018, 0.036) * (1.0 - thin);
    float shine = max(thread, broken * mix(0.66, 1.0, opacity));
    if (EDGE < 0.2) shine = max(thread, broken);
    return vec4(mix(c0, c1, mirror), shine * coast);
  }`,
});
