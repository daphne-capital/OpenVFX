import { defineShape } from '../core/define.ts';

export const woolStripe = defineShape({
  name: 'wool-stripe',
  about: 'One dye in a sliding three-color knit, with paired loops of twisted yarn and a scalloped selvage.',
  params: { count: 5.5, stitches: 3, tilt: 0.4, slide: 0, height: 0.67, loft: 0.75, ripple: 0.06, wave: 0, lane: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float fold = 5.0 * uv.y + p_wave;
  float pitch = 1.84 / p_count;
  float band = (uv.x - uv.y * p_tilt - p_ripple * sin(fold)) / pitch - p_slide;
  float stepSize = pitch / p_stitches;
  vec2 knit = vec2(band * p_stitches, uv.y * 1.2 / stepSize);
  float yarn = mod(floor(knit.x), 3.0 * p_stitches);
  float jitter = hash21(vec2(yarn, floor(knit.y))) - 0.5;
  vec2 cell = fract(knit) - 0.5;
  // Each stitch is a mirrored pair of bent, overlapping lengths of yarn.
  float arm = abs(cell.x) - 0.215 - cell.y * 0.28 - jitter * 0.035;
  float arch = length(vec2(arm * 4.4, cell.y * 1.5));
  float tube = sqrt(max(0.0, 1.0 - arch * arch));
  float ply = sin(27.0 * arm + 14.0 * cell.y + 2.0 * jitter);
  float nap = vnoise(vec2(yarn + cell.x, knit.y) * 16.0);
  float ridge = tube * (0.85 - 0.7 * arm - 0.23 * cell.y + 0.08 * ply);
  float detail = 1.0 - smoothstep(0.2, 0.65, PIXEL / stepSize);
  float light = mix(0.87, 0.32 + 0.85 * ridge + 0.22 * (nap - 0.5), p_loft * detail);
  vec3 dye = mix(c0, c1, 0.09 * (1.0 - tube));
  vec3 cloth = mix(dye * light, c2, 0.24 * p_loft * detail * smoothstep(0.65, 1.0, ridge));
  cloth *= 0.94 + p_ripple * cos(fold) + jitter * 0.075;
  float seam = (abs(mod(band - p_lane + 1.0, 3.0) - 1.5) - 0.5) * pitch;
  vec2 edge = abs(uv) - vec2(0.85, p_height - 0.07);
  float border = length(max(edge, 0.0)) + min(max(edge.x, edge.y), 0.0) - 0.07;
  border += detail * stepSize * (0.06 * cos(knit.x * 6.283185) + 0.045 * cos(knit.y * 6.283185) + 0.04 * (nap - 0.5));
  // Overlap the soft edges of neighboring dyes so the backdrop cannot show through.
  return vec4(inked(cloth, border * 2.0), fillw(max(border, seam - 0.012), 0.08));
}`,
});
