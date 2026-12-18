import { defineShape } from '../core/index.ts';

// Each vane splits from the same shoulder but turns up at a different distance.
export const cinderMantle = defineShape({
  name: 'cinder-mantle',
  about: 'A pair of swept shadow wings with ember light showing between the feathers.',
  params: { lift: 0.5, open: 1, bend: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y - p_lift * x * x - 0.065;
    float silhouette = 2.0;
    float seam = 2.0;
    float heat = 0.0;
    for (int i = 0; i < 6; i++) {
      float f = float(i);
      float endX = (0.93 - f * 0.098) * p_open;
      float t = clamp(x / endX, 0.0, 1.0);
      float arch = sin(t * 3.141593);
      float ridge = (0.29 - 0.091 * f) * t + p_bend * arch - 0.009 * f;
      float w = (0.097 + 0.052 * arch) * (1.0 - t * t);
      float d = max(x - endX, abs(y - ridge) - w);
      silhouette = min(silhouette, d);
      float line = abs(y - ridge + w * 0.56) - 0.011 * arch;
      seam = min(seam, max(line, max(0.32 - t, t - 0.94)));
      heat = max(heat, fillw(d, 0.16) * (0.14 + 0.21 * t));
    }
    float rim = fillw(silhouette + 0.028, 0.18);
    vec3 fire = mix(c1, c2, smoothstep(0.12, 0.84, x));
    vec3 shade = mix(c0, c2, heat);
    vec3 col = mix(shade, fire, max(1.0 - rim, fillw(seam, 0.06)));
    return vec4(inked(col, silhouette * 2.8), fillw(silhouette, 0.14));
  }`,
});

export const coalBank = defineShape({
  name: 'coal-bank',
  about: 'A bank of angular coals with irregular clinker crusts and bright cracks.',
  params: { heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 3.0;
    vec3 col = c0;
    for (int i = 0; i < 7; i++) {
      float f = float(i);
      float side = f - 3.0;
      float r = hash21(vec2(f, PLAY * 13.0));
      vec2 p = uv - vec2(side * 0.245, 0.11 * mod(f, 2.0) - 0.05 - side * side * 0.011);
      p.y *= 1.24;
      p.x += p.y * (r - 0.5) * 0.8;
      float rock = max(max(abs(p.x), abs(p.y)), (abs(p.x) + abs(p.y)) * 0.71) - (0.145 + 0.041 * r);
      float crack = abs(p.x + 0.56 * abs(p.y + 0.055) - 0.06 + 0.035 * r);
      float shell = min(-rock, crack);
      vec3 hot = mix(c1, c2, smoothstep(-0.09, 0.13, p.y + 0.06 * r));
      vec3 facet = mix(c0, hot, (0.13 + 0.33 * p_heat) * step(0.02, p.y - p.x * 0.36));
      vec3 stone = mix(facet, hot, fillw(shell - 0.012 - 0.034 * p_heat, 0.06));
      col = mix(col, stone, fillw(rock, 0.12));
      d = min(d, rock);
    }
    return vec4(inked(col, d * 2.2), fillw(d, 0.12));
  }`,
});
