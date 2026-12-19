import { defineShape } from '../core/define.ts';

// Both passes sample the same curled flow. The wake is empty space, not a
// streak painted over the scene, so the floor shows through on either side.
export const partedMist = defineShape({
  name: 'parted-mist',
  about: 'A bank of vapour with two rolling lips and a channel that seals from the tail.',
  params: { head: 0, half: 0.15, reach: 1, flare: 0.12, depth: 0.53, phase: 0, flow: 0, rolls: 3, open: 1, veil: 1, lip: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float back = p_head - uv.x;
  float t = max(back, 0.0) / p_reach;
  float side = uv.y < 0.0 ? -1.0 : 1.0;
  float seed = p_phase + 1.8 * side;
  float wave = 6.283185 * p_rolls * t + seed - p_flow * 3.0;
  float nose = smoothstep(-1.35 * p_half, -0.45 * p_half, back);
  float split = p_open * nose * (1.0 - smoothstep(0.43, 1.0, t));
  float gap = split * (0.93 * p_half + p_flare * 0.7 * smoothstep(0.0, 0.36, t) + 0.017 * sin(wave));
  float across = abs(uv.y) - gap;
  vec2 q = vec2(uv.x + p_flow * 0.13, uv.y - side * gap * 0.63);
  float curl = split * (1.0 - smoothstep(0.0, 0.24, abs(across - 0.055)));
  q += 0.061 * curl * vec2(cos(wave + 18.0 * across), side * sin(wave + 18.0 * across));
  vec2 cloud = q * vec2(4.3, 6.8) + vec2(p_phase, p_flow * 0.37);
  float n = fbm(cloud);
  float folds = fbm(cloud * 2.2 + vec2(2.4 * n, -p_flow));
  float haze = n * 0.68 + folds * 0.32;
  float rim = length(uv / vec2(0.93, p_depth + 0.07)) - 0.92 + (0.5 - haze) * 0.7;
  float edge = max(rim * 0.53, max(abs(uv.x) - 0.94, abs(uv.y) - 0.94));
  float seam = gap - abs(uv.y) + (0.49 - folds) * 0.1 * split - 0.14 * (1.0 - split);
  float d = max(edge, seam);
  float smoke = smoothstep(0.24, 0.78, haze + 0.08 * curl);
  float fog = max(d, (1.0 - p_veil) * 0.66 - haze * 0.53 - 0.04);
  vec3 tint = mix(c1, c0, smoothstep(0.12, 0.68, smoke));
  tint = mix(tint, c2, smoothstep(0.59, 1.0, smoke) * 0.78);
  float density = 0.14 + 0.7 * smoke;
  if (p_lip > 0.5) {
    float crest = abs(across - 0.049 - 0.036 * sin(wave + 4.0 * folds)) - (0.024 + 0.064 * haze) * split;
    fog = max(max(fog, crest), 0.045 - split * (0.1 + 0.25 * folds));
    tint = mix(c0, c1, smoothstep(0.18, 0.86, folds));
    tint = mix(tint, c2, smoothstep(0.3, 0.88, n) * 0.8);
    density = split * (0.24 + 0.64 * folds);
  }
  float coverage = fillw(fog, 0.38);
  if (EDGE > 0.2) coverage *= density * p_veil;
  return vec4(inked(tint, fog * 3.0), coverage);
}`,
});

export const glidingBlock = defineShape({
  name: 'gliding-block',
  about: 'A solid sliding cube with a chamfered top, shaded end and bright leading bevel.',
  params: { bevel: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.21, 0.21);
  vec2 face = abs(uv) - vec2(0.81);
  float d = max(max(face.x, face.y), (abs(uv.x - uv.y) - 1.2) * 0.7071);
  d = max(d, (face.x + face.y + p_bevel) * 0.7071);
  float top = max(abs(q.x - 0.42), abs(q.y - 0.42)) - 0.6;
  vec3 shade = mix(c1, c0, q.x > q.y ? 0.02 : 0.47) * 0.72;
  vec3 lid = mix(c0, c2, 0.32 + 0.36 * (q.y + 0.18));
  lid = mix(lid, c2, 0.8 * stroke(top + p_bevel * 0.42, p_bevel * 0.75));
  return vec4(inked(mix(shade, lid, fillw(top, 0.09)), d), fillw(d, 0.14));
}`,
});
