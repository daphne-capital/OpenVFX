// A sheet of molten metal lying on the ground, seen from the side: a lens between a back edge and a front edge that
// crawl along it, mottled by heat. `heat` runs from 1 (white hot) down to 0 (a dull crust with only veins left glowing).
// Everything is measured in units from the left edge of the quad, so the sheet keeps its real size as the quad grows.
import { defineShape } from '../core/define.ts';

export const meltSheet = defineShape({
  name: 'ambient-melt',
  about:
    'A thin lens of molten metal on the ground, seen from the side, from p_back to p_front (units from the quad\'s left edge) ' +
    'and p_thick units tall at its middle, with a mound of p_mound times that over p_source, the landing point. c1 is white heat, c0 orange, c2 deep red; as p_heat falls from 1 to 0 the colours cool ' +
    'through them into a dull crust of c2, with veins that stay hot longest.',
  params: { back: 0, front: 1, thick: 0.25, round: 0.35, heat: 1, mound: 0, source: 0.4 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 pu = vec2((uv.x + 1.0) * SIZE.x, uv.y * SIZE.y);
  float w1 = max(p_round, 0.02);
  float span = max(p_front - p_back, 0.001);
  float kb = clamp((pu.x - p_back) / w1, 0.0, 1.0);
  float kf = clamp((p_front - pu.x) / w1, 0.0, 1.0);
  float bump = 0.8 + 0.4 * vnoise(vec2(pu.x * 2.3 + PLAY * 11.0, 1.5));
  float mx = (pu.x - p_source) / 0.3;
  float hh = p_thick * sqrt(kb * kf) * bump + p_mound * p_thick * exp(-mx * mx) * kb * kf;
  float d = max(abs(pu.y) - hh, max(p_back - pu.x, pu.x - p_front)) / SIZE.y;
  float xn = clamp((pu.x - p_back) / span, 0.0, 1.0);
  float n = vnoise(vec2(pu.x * 3.1 + PLAY * 17.0, pu.y * 9.0 + 3.0));
  float core = 1.0 - clamp(abs(pu.y) / max(hh, 0.01), 0.0, 1.0);
  float t = p_heat * (1.0 - 0.4 * xn) + (n - 0.5) * 0.7 * (1.0 - 0.5 * p_heat) + 0.18 * core * p_heat;
  vec3 crust = mix(vec3(dot(c2, vec3(0.333))), c2, 0.4) * 0.5;
  vec3 rgb = mix(crust, c2, smoothstep(0.08, 0.3, t));
  rgb = mix(rgb, c0, smoothstep(0.3, 0.6, t));
  rgb = mix(rgb, c1, smoothstep(0.68, 1.0, t));
  // Nothing at all once the sheet has no thickness: a lens of height 0 would still draw a hairline.
  return vec4(inked(rgb, d), fill(d) * smoothstep(0.01, 0.04, p_thick));
}`,
});
