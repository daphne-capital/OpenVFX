import { defineShape } from '../core/index.ts';

// The low, broad cross section and the pale mineral seam follow the same tilt.
export const riverCobble = defineShape({
  name: 'river-cobble',
  about: 'A water-worn stone with a flattened foot, a curved seam and a polished shoulder.',
  params: { depth: 0.44, lean: 0.08, seam: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y - p_lean * uv.x) / p_depth);
    q.x += 0.09 * q.y;
    float d = (length(q * vec2(1.0, 1.0 + 0.12 * q.x)) - 0.88) * p_depth;
    d = max(d, -uv.y - 0.69 * p_depth);
    float shade = q.y - 0.25 * q.x + 0.34 * q.x * q.x;
    vec3 rock = mix(c0, c1, 0.52 * smoothstep(-0.15, 0.03, shade));
    float vein = abs(q.x + 0.32 * q.y + 0.1 * q.y * q.y - p_seam);
    rock = mix(rock, c2, 0.42 * fillw(vein - 0.042, 0.08));
    float rim = length((q - vec2(-0.24, 0.53)) * vec2(0.73, 2.3)) - 0.29;
    rock = mix(rock, c2, 0.8 * fillw(rim, 0.16));
    return vec4(inked(rock, d), fillw(d, p_depth));
  }`,
});
