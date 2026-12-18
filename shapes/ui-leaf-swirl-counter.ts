import { defineShape } from '../core/define.ts';

/** A folded blade with a curved midrib, three pairs of side veins and a short stalk. */
export const tallyLeaf = defineShape({
  name: 'tally-leaf',
  about: 'Two tapered faces of a leaf curl away from a bent stem.',
  params: { curl: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
    float t = (uv.x + 0.62) / 1.54;
    float arch = 4.0 * t * (1.0 - t);
    float y = uv.y - p_curl * arch;
    float blade = abs(y) - 0.43 * arch * (1.12 - 0.32 * clamp(t, 0.0, 1.0));
    float stem = max(abs(y) - 0.044, abs(uv.x + 0.72) - 0.20);
    float d = min(blade, stem);
    float rib = abs(y) - 0.074 * (1.0 - t);
    float ribs = abs(fract((t - 0.58 * abs(y)) * 5.0 + 0.5) - 0.5) * 0.2;
    float detail = fillw(ribs - 0.011, 0.07) * (1.0 - smoothstep(0.23, 0.38, abs(y)));
    vec3 face = mix(c0, c1, smoothstep(-0.03, 0.03, y));
    vec3 tint = mix(face, c2, max(fillw(rib, 0.09), 0.55 * detail));
    return vec4(inked(tint, d), fill(d));
  }`,
});
