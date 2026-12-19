import { defineShape } from '../core/define.ts';

export const pastryFold = defineShape({
  name: 'pastry-fold',
  about: 'A rolled arc of dough with a rising crown, toasted ridges and a travelling egg-wash reflection.',
  params: { layer: 0, seed: 1, puff: 0.34, folds: 3.6, curl: 1.88, toast: 0.78, gloss: 1, bake: 0, shine: 0, tinted: 0 },
  glsl: `vec4 shape(vec2 uv) {
    // Unroll the arc. A fold reaches further around the outside than on the inside.
    vec2 q = uv + vec2(0.0, 0.40);
    float angle = atan(q.x, q.y);
    float t = abs(angle) / p_curl;
    float radial = length(q) - 0.635;
    float rise = smoothstep(0.0, 0.72, p_bake);
    float girth = p_puff * (0.69 + 0.31 * rise) * (1.0 - 0.86 * pow(min(t, 1.0), 1.55));
    float h = radial / girth;
    float turn = t * p_folds + 0.11 * sin(angle * 3.0 + p_seed) - 0.18 * h + 0.09 * h * h;
    float fold = fract(turn + 0.5) - 0.5;
    float ridge = cos(6.283185 * fold);
    float noise = vnoise(uv * 23.0 + p_seed);
    float d = abs(radial) - girth * (0.95 + 0.06 * ridge) + 0.012 * (noise - 0.5);
    d = max(d, (t - 1.0) * 1.2 + 0.45 * abs(radial));
    float seam = smoothstep(0.32, 0.49, abs(fold));
    float flake = smoothstep(0.73, 0.98, sin(43.98 * turn + 2.5 * noise));
    float value = 0.87 + 0.15 * h + 0.095 * ridge - 0.32 * seam - 0.06 * flake + 0.12 * (noise - 0.5);
    float heat = 1.3 * p_bake + 0.44 * abs(h) + 0.28 * t + 0.14 * ridge + 0.24 * noise;
    if (p_layer < 0.5) {
      vec3 dough = mix(c0, c2, 0.12 + 0.21 * seam);
      if (p_tinted < 0.5) dough = mix(c0, vec3(max(c0.r, max(c0.g, c0.b))), 0.65);
      return vec4(inked(dough * value, d * 1.6), fillw(d, 0.22));
    }
    if (p_layer < 1.5) {
      float toasted = p_toast * clamp(0.55 * p_bake + 0.36 * abs(h) + 0.22 * seam + 0.27 * noise, 0.0, 1.0);
      vec3 crust = mix(mix(c0, c2, 0.28 + 0.3 * ridge), c1, 0.16 + 0.58 * toasted);
      if (p_tinted < 0.5) crust = mix(c0, c0 * c0 * c0 * 0.55, toasted);
      float edge = max(d, (0.97 - heat) * 0.12);
      return vec4(inked(crust * value, d * 1.6), fillw(edge, 0.20));
    }
    float sweep = 1.0 - smoothstep(0.05, 0.62, abs(angle + 1.45 - 2.9 * p_shine));
    float breadth = p_gloss * smoothstep(0.18, 0.74, p_bake) * (0.071 + 0.082 * sweep);
    float gleam = abs(h - 0.62 - 0.085 * ridge) - breadth * (1.0 - 3.5 * fold * fold);
    float bead = length(vec2((h - 0.32) * 0.6, fold + 0.23)) - breadth * 0.7;
    float lens = max(min(gleam, bead), abs(fold) - 0.37);
    float mask = max(max(lens * girth, d + 0.022), (0.21 - p_bake) * 0.4);
    vec3 gloss = mix(c0, c2, 0.36 + 0.42 * sweep);
    if (p_tinted < 0.5) {
      float peak = max(c0.r, max(c0.g, c0.b));
      gloss = mix(c0, vec3(peak), 0.54 + 0.4 * sweep) * (1.1 + 0.36 * sweep);
    }
    return vec4(gloss, fillw(mask, 0.045));
  }`,
});
