import { defineShape } from '../core/index.ts';

// A short, domed cap. Cell boundaries stay fixed to the expanding skin until it tears.
export const crustBlister = defineShape({
  name: 'crust-blister',
  about: 'A swelling crust with luminous seams, broken open from the crown outwards.',
  params: { swell: 0.5, split: 0, seam: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / 0.84, uv.y / (0.26 + 0.52 * p_swell));
  vec2 site = q * vec2(2.35, 1.95) + vec2(4.0 * PLAY, 0.37);
  vec2 base = floor(site + 0.5);
  float nearD = 9.0;
  float nextD = 9.0;
  float tone = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      vec2 offset = vec2(hash21(id + 5.2), hash21(id - 8.4)) - 0.5;
      vec2 delta = site - id - 0.73 * offset;
      float d = dot(delta, delta);
      if (d < nearD) {
        nextD = nearD;
        nearD = d;
        tone = offset.x + 0.5;
      } else {
        nextD = min(nextD, d);
      }
    }
  }
  float edge = sqrt(nextD) - sqrt(nearD);
  float grain = vnoise(site * 3.7 + PLAY);
  float shell = max((length(q) - 0.96) * 0.72, -uv.y - 0.16 + 0.19 * uv.x * uv.x);
  shell += 0.042 * (grain - 0.5);
  float tear = 1.48 * p_split - length(q - vec2(-0.09, 0.51)) - 0.16 + (tone - 0.5) * 0.36;
  float cut = max(shell, tear);
  float crack = p_seam * (0.18 + 0.82 * p_swell) + (grain - 0.5) * 0.045;
  float hot = 1.0 - smoothstep(crack, crack + 0.04, edge);
  float bevel = 1.0 - smoothstep(crack, crack + 0.13, edge);
  float top = clamp(0.55 * q.y - 0.28 * q.x + 0.24, 0.0, 1.0);
  vec3 rock = mix(c0, c1, 0.48 * top + 0.23 * tone + 0.27 * bevel);
  rock *= 0.31 + 0.42 * top + 0.18 * grain;
  vec3 heat = mix(c1, c2, 0.25 + 0.75 * p_swell);
  float rim = 1.0 - smoothstep(0.0, 0.065, abs(shell));
  vec3 col = mix(rock, heat, max(hot, rim * 0.8));
  return vec4(inked(col, cut), fillw(cut, 0.18));
}`,
});

export const ventFlare = defineShape({
  name: 'crust-vent-flare',
  about: 'An offset eye of heat with unequal pointed tongues and a low molten lip.',
  params: { height: 0.4, rays: 0.5, lift: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float lip = 1.0 - smoothstep(0.22, 0.48, p_height);
  vec2 q = vec2(uv.x, (uv.y - p_lift) / max(0.01, p_height)) * mix(1.0, 0.56, lip);
  float a = atan(q.y, q.x + 0.0001);
  float tips = pow(max(0.0, cos(9.0 * a + 0.8 * sin(5.0 * a + PLAY * 6.28))), 2.5);
  float r = length(q);
  float ripple = vnoise(q * vec2(11.0, 6.0) + PLAY * 17.0) - 0.5;
  float d = r - 0.29 - 0.10 * lip - p_rays * tips * (0.46 + 0.19 * sin(3.0 * a)) - 0.12 * lip * ripple;
  float border = smoothstep(0.13, 0.39, r + 0.26 * lip * ripple);
  vec3 col = mix(mix(c0, c1, border), c2, smoothstep(0.33, 0.7, r + 0.22 * lip * ripple));
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});
