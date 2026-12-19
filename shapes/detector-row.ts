import { defineShape } from '../core/index.ts';

// Five readout bins on a horizontal sensor row. Charge falls off on either side of the struck bin.
export const detectorRow = defineShape({
  name: 'detector-row',
  about: 'A segmented charge readout with a tall central bin and paired, stepped shoulders.',
  params: { thickness: 0.15, bias: 0, charge: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float bin = clamp(floor(uv.x / 0.39 + 0.5), -2.0, 2.0);
    float depth = abs(bin);
    float energy = (1.0 - 0.25 * depth) * (1.0 + p_bias * bin);
    float h = max(0.54 * PIXEL, p_thickness * energy * p_charge);
    vec2 q = abs(uv - vec2(0.39 * bin, 0.0)) - vec2(0.162, h);
    float d = min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0)));
    vec3 rgb = depth < 0.5 ? c0 : (depth < 1.5 ? c1 : c2);
    return vec4(inked(rgb, d), fillw(d, 0.16));
  }`,
});
