import { defineShape } from '../core/define.ts';

export const sunlitWeave = defineShape({
  name: 'sunlit-weave',
  about: 'A rippling plain weave, a slant of sunlight through its pores, and glints on raised yarns.',
  params: {
    layer: 0, threads: 13, folds: 3.3, sunlight: 0.42, openness: 0.22, sparkle: 0.54,
    breeze: 0.63, offset: 0, motion: 1, sway: 0, roll: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
    // Invert the drape before sampling yarns, so all three passes follow the same material.
    float x = uv.x - 0.09 * uv.y + 0.035 * p_breeze * sin(4.0 * uv.y + p_sway);
    float a = x * 3.141593 * p_folds + 1.14 * uv.y + p_offset;
    float fold = a + p_breeze * (0.74 * p_roll + 0.55 * p_sway * sin(a * 0.38 + uv.y));
    float hem = 0.17 * x + 0.075 * sin(3.6 * x + p_offset) + 0.064 * sin(fold)
              + p_breeze * 0.08 * (p_sway * cos(3.3*x) - p_roll * sin(3.3*x));
    float y = uv.y - hem;
    float edge = max(abs(x) - 0.82, abs(y) - 0.53 + 0.04 * cos(2.8 * x));
    float body = fillw(edge, 0.12);
    vec2 loom = vec2(x + 0.17 * sin(fold) / p_folds, y) * p_threads;
    vec2 cell = floor(loom + 0.5);
    vec2 f = abs(loom - cell);
    float grain = hash21(cell + 18.0 + p_offset);
    float radius = 0.5 * (1.0 - p_openness);
    float pore = min(f.x, f.y) - radius;
    float textile = fillw(-pore / p_threads, 0.035);
    float ridge = 0.5 + 0.5 * sin(fold + 0.45 * sin(fold));
    float stripe = (x + 0.49*y + 0.13 - p_motion * (0.43 * p_sway - 0.12 * p_roll)
                 + 0.055 * cos(fold)) / p_sunlight;
    float beam = exp(-1.55 * stripe * stripe);
    float facing = 0.5 + 0.5 * cos(fold - 0.43 + 0.38 * p_motion * p_sway);
    float light = beam * (0.22 + 0.78 * facing);
    float over = mod(cell.x + cell.y, 2.0);
    float strand = mix(f.x, f.y, over);
    if (strand > radius) strand = min(f.x, f.y);
    float nap = 1.0 - smoothstep(0.0, radius, strand);
    if (p_layer < 0.5) {
      float border = 1.0 - smoothstep(0.016, 0.028, abs(edge + 0.045));
      float thread = 0.1 + 0.72 * ridge + 0.18 * nap + 0.08 * (grain - 0.5);
      vec3 yarn = mix(c0, c1, clamp(thread, 0.0, 1.0)) * (0.46 + 0.41*ridge + 0.13*nap);
      yarn = mix(yarn, c2, 0.18 * nap * ridge + 0.36 * border * nap);
      return vec4(inked(yarn, edge), body * (1.0 - textile));
    }
    if (p_layer < 1.5) {
      float catchLight = light * (0.52 + 0.48 * nap);
      float back = textile * beam * (0.5 + 0.5 * p_openness);
      float strength = max(catchLight, back);
      vec3 sun = mix(c0, c2, 0.3 + 0.45 * nap);
      sun = mix(sun, c1, clamp(0.48 * catchLight + 0.68 * textile, 0.0, 1.0));
      if (EDGE < 0.2) strength = step(0.36, strength);
      return vec4(sun, body * strength);
    }
    // Space the brightest catches several yarns apart; centre each on a real crossing.
    vec2 group = floor((loom + 1.5) / 3.0);
    float seed = hash21(group + 9.0 + p_offset);
    vec2 pick = floor(3.0 * vec2(seed, hash21(group.yx - 7.0 + p_offset))) - 1.0;
    vec2 centre = 3.0 * group + pick;
    vec2 axis = abs(loom - centre);
    float beat = 0.5 + 0.5 * (p_sway * cos(6.283185 * seed) + p_roll * sin(6.283185 * seed));
    float peak = mix(0.75, beat, p_motion);
    float flare = smoothstep(0.38, 0.98, peak) * smoothstep(0.035, 0.45, light);
    float reach = step(1.0 - p_sparkle, hash21(group - 5.0 + p_offset)) * flare;
    float star = sqrt(axis.x) + 0.9 * sqrt(axis.y);
    float glint = fillw((star - 1.03 * sqrt(reach)) / p_threads, 0.045);
    float gleam = halo(length(axis) / p_threads, 0.81 / p_threads) * reach;
    return vec4(mix(c0, c1, 0.65 + 0.35 * flare), body * max(glint * step(0.04, reach), 0.54 * gleam));
  }`,
});
