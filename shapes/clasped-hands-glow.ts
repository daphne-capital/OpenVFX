import { defineShape } from '../core/index.ts';

export const claspedPalms = defineShape({
  name: 'clasped-palms',
  about: 'Two palms joined down the centre, with folded thumbs and turned cuffs.',
  params: { width: 1, beat: 0 },
  glsl: `float digitDist(vec2 q, vec2 a, vec2 b, float r, float endR) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0);
  return length(q - a - t * v) - mix(r, endR, t);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x) / p_width, uv.y);
  // Stagger the fingertips down the outside of the two touching index fingers.
  float indexD = digitDist(q, vec2(0.104, 0.04), vec2(0.066, 0.77), 0.104, 0.065);
  float longD = digitDist(q, vec2(0.202, 0.01), vec2(0.146, 0.71), 0.093, 0.061);
  float ringD = digitDist(q, vec2(0.292, -0.03), vec2(0.232, 0.59), 0.094, 0.058);
  float smallD = digitDist(q, vec2(0.375, -0.10), vec2(0.317, 0.42), 0.087, 0.055);
  float fingers = min(min(indexD, longD), min(ringD, smallD));
  float palm = digitDist(q, vec2(0.231, 0.003), vec2(0.297, -0.265), 0.224, 0.225);
  float wrist = digitDist(q, vec2(0.295, -0.213), vec2(0.47, -0.49), 0.222, 0.176);
  float thumb = digitDist(q, vec2(0.213, -0.21), vec2(0.086, 0.23), 0.135, 0.075);
  float hand = min(min(palm, wrist), min(fingers, thumb));
  vec2 t = q - vec2(0.522, -0.562);
  vec2 st = vec2(dot(t, vec2(0.8, 0.6)), dot(t, vec2(0.6, -0.8)));
  vec2 box = abs(st) - vec2(0.231, 0.149);
  float cuff = length(max(box, 0.0)) + min(max(box.x, box.y), 0.0) - 0.028;
  float d = min(hand, cuff);
  float seam = min(abs(indexD), min(abs(longD), abs(ringD)));
  float crease = (1.0 - smoothstep(0.004, 0.018, seam)) * smoothstep(0.05, 0.38, q.y);
  float fold = (1.0 - smoothstep(0.005, 0.024, abs(thumb))) * smoothstep(-0.31, -0.06, q.y);
  float shade = smoothstep(0.06, 0.51, q.x - 0.11 * q.y);
  vec3 skin = mix(c0, c1, 0.18 + 0.66 * shade);
  skin = mix(skin, c2, (0.32 + 0.6 * p_beat) * (1.0 - smoothstep(0.0, 0.32, q.x)));
  skin = mix(skin, c1 * 0.52, max(crease * 0.8, fold));
  skin = mix(skin, c1 * 0.32, 1.0 - smoothstep(0.006, 0.023, q.x));
  float trim = 1.0 - smoothstep(0.018, 0.03, abs(st.y + 0.095));
  vec3 cloth = mix(c1 * 0.57, c0, trim);
  vec3 rgb = mix(skin, cloth, fillw(cuff, 0.16));
  return vec4(inked(rgb, d), fillw(d, 0.22));
}`,
});

export const prayerLight = defineShape({
  name: 'prayer-light',
  about: 'A feathered pool, a fan of alternating tapered rays, or the star at the join.',
  params: { layer: 0, beat: 0, count: 12, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  if (p_layer < 0.5) {
    float d = r - 0.54;
    vec3 col = mix(c1, c0, smoothstep(0.04, 0.68, r));
    if (EDGE < 0.2) {
      return vec4(mix(col, c2, 0.45 * p_beat), fill(d) * (1.0 - fill(d + 0.11)));
    }
    return vec4(col, halo(max(0.0, r - 0.08), 0.78) * (0.37 + 0.46 * p_beat));
  }
  if (p_layer < 1.5) {
    float a = atan(uv.y, uv.x + 0.00001) + p_phase;
    float stepA = 6.2831853 / p_count;
    float spoke = floor(a / stepA + 0.5);
    float along = a - spoke * stepA;
    float reach = 0.14 + 0.065 * cos(spoke * 3.14159265) + 0.06 * p_beat;
    float d = abs(sin(along) * r) + 0.032 * abs(r - 0.69) / reach - 0.032;
    float elevation = sin(spoke * stepA - p_phase);
    float freeArc = step(-0.5, elevation) * (1.0 - step(0.96, elevation));
    return vec4(mix(c0, c1, smoothstep(0.47, 0.84, r)), freeArc * fillw(d, 0.07));
  }
  vec2 v = abs(uv) * vec2(1.28, 0.96);
  float star = sqrt(v.x) + sqrt(v.y) - 0.91;
  float mist = halo(r, 0.83);
  float edge = fillw(star, 0.17);
  float rim = fillw(star - 0.052, 0.17);
  vec3 shine = mix(c0, c1, edge);
  return vec4(shine, max(rim, EDGE < 0.2 ? 0.0 : mist * 0.87));
}`,
});
