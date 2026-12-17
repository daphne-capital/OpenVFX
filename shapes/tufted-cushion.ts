import { defineShape } from '../core/define.ts';

export const tuftedCushion = defineShape({
  name: 'tufted-cushion',
  about: 'A plump cushion with pinched corners, a piped edge and one covered button.',
  params: { piping: 0.07, fullness: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  // The stuffing swells in the middle of each edge, then tucks in before the corner.
  vec2 b = a - vec2(0.68, 0.64) - p_fullness * vec2(0.12, 0.2) *
    (1.0 - smoothstep(vec2(0.04), vec2(0.63), a.yx));
  b -= 0.1 * smoothstep(vec2(0.49), vec2(0.77), a.yx);
  float d = length(max(b + 0.13, 0.0)) + min(max(b.x, b.y) + 0.13, 0.0) - 0.13;
  float seam = uv.y + 0.47 - 0.44 * uv.x * uv.x;
  float top = fillw(-seam, 0.21);
  vec3 cloth = mix(c1, c0, top);
  vec2 q = uv - vec2(0.0, 0.18);
  float r = length(q * vec2(1.0, 0.93));
  float pleat = abs(abs(q.y) - 0.6 * abs(q.x));
  float tuck = fillw(pleat + r * 0.16 - 0.094, 0.13);
  cloth = mix(cloth, c1, 0.65 * max(tuck, halo(r, 0.28)));
  float rim = fillw(abs(d + 0.115) - 0.053, 0.1) * smoothstep(0.12, 0.64, uv.y - 0.32 * uv.x);
  cloth = mix(cloth, c2, max(rim, stroke(seam, p_piping)));
  cloth = mix(cloth, c1, fillw(r - 0.15, 0.14));
  cloth = mix(cloth, c2, fillw(length(q - vec2(-0.01, 0.026)) - 0.108, 0.1));
  return vec4(inked(cloth, d), fillw(d, 0.38));
}`,
});
