import { defineShape } from '../core/define.ts';

// The two liners separate locally behind the cut. Only the exposed edge shows the fluted core.
export const cutCarton = defineShape({
  name: 'cut-carton',
  about: 'Two worn cardboard flaps with a tape strip and a fluted cross section along the cut.',
  params: { head: 0, tail: 0, gap: 0.22, flutes: 16, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.94;
  float t = 0.5 + 0.5 * x;
  float cut = smoothstep(0.0, 0.115, p_head - t);
  float face = abs(uv.y);
  float seed = p_grain + sign(uv.y) * 2.0;
  float fleck = vnoise(vec2(x * 53.0, seed));
  float lip = cut * (p_gap + 0.085 * (fleck - 0.5));
  float h = face - lip;
  float end = abs(x + 0.026 * uv.y) - 0.976;
  float outer = 0.58 + 0.04 * x + 0.018 * fleck;
  float wipe = p_tail - t + 0.065 * h + 0.03 * fleck;
  float edge = max(max(end, wipe), max(h - outer, 0.009 - h));

  float tooth = vnoise(vec2(37.0 * x, 92.0 * h + seed));
  float pulp = vnoise(vec2(9.0 * x, 35.0 * h + seed));
  vec3 liner = mix(c0, c1, 0.13 + 0.25 * tooth + 0.12 * pulp);
  if (uv.y < 0.0) liner *= 0.82;
  float tape = fillw(h - 0.255 - 0.012 * fleck, 0.05);
  liner = mix(liner, mix(c0, c2, 0.40 + 0.24 * pulp), tape);
  float score = stroke(h - 0.245, 0.012);
  liner = mix(liner, c1, 0.65 * score);

  float depth = 0.19 * cut;
  float ridge = 0.5 + 0.5 * sin(6.2831853 * t * p_flutes);
  float fold = stroke(h - depth * (0.24 + 0.61 * ridge), 0.052);
  vec3 flute = mix(c1 * 0.42, c2, fold);
  vec3 paper = mix(liner, flute, cut * fillw(h - depth, 0.055));
  paper = mix(paper, c2, cut * stroke(h - depth - 0.014, 0.026));
  return vec4(inked(paper, edge * 1.9), fillw(edge, 0.07));
}`,
});
