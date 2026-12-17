import { defineShape } from '../core/define.ts';

/** A hollow in packed snow. The same bank edge clips the hollow and leads the fresh powder. */
export const snowPaw = defineShape({
  name: 'snow-paw',
  about: 'Four splayed toes and a lobed pad under a scalloped front of fresh snow.',
  params: { front: -1.3, rim: 0.08, bank: 0, grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 outer = q - vec2(0.53, 0.16);
  vec2 inner = q - vec2(0.196, 0.49);
  float toe = length(vec2(outer.x * 1.24 + outer.y * 0.48, outer.y * 0.87)) - 0.188;
  toe = min(toe, length(vec2(inner.x * 1.32 + inner.y * 0.16, inner.y * 0.83)) - 0.204);
  vec2 heel = q - vec2(0.205, -0.407);
  float pad = length(vec2(heel.x, heel.y * 1.12)) - 0.245;
  float arch = length(vec2(q.x, (q.y + 0.254) * 0.91)) - 0.293;
  float h = max(0.135 - abs(pad - arch), 0.0);
  pad = min(pad, arch) - h*h / 0.54;
  float d = min(pad, toe);
  float grain = vnoise(uv * 13.0 + p_grain * 9.0) - 0.5;
  d += grain * 0.027;
  float across = uv.x + uv.y * 0.27;
  float edge = uv.y - uv.x * 0.31 - p_front + 0.09 * sin(7.0 * across + p_grain * 6.0) + 0.12 * grain;
  float lip = d - p_rim;
  if (p_bank > 0.5) {
    // Loose powder bridges the toe gaps before settling flush with the ground.
    float mound = length(vec2(uv.x * 1.05, uv.y - 0.035)) - 0.72 + 0.12 * grain;
    float settled = p_front - (uv.y - uv.x * 0.31) - 0.73 + 0.055 * sin(9.0 * across + p_grain);
    float bank = max(max(min(lip - 0.045, mound), edge), settled);
    vec3 drift = mix(c0, c1, smoothstep(-0.65, -0.12, edge));
    drift = mix(drift, c2, 1.0 - smoothstep(0.0, 0.065, abs(edge + 0.07)));
    return vec4(inked(drift, bank * 2.0), fillw(bank, 0.28));
  }
  float boundary = max(lip, -edge);
  float pocket = smoothstep(-0.135, -0.02, d);
  vec3 inside = mix(c1, c0, 0.16 + 0.58 * pocket + 0.13 * grain);
  vec3 snow = mix(inside, c2, smoothstep(-0.01, 0.024, d));
  return vec4(inked(snow, boundary * 1.65), fillw(boundary, 0.32));
}`,
});
