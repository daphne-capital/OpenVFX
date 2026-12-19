import { defineShape } from '../core/define.ts';

export const figSection = defineShape({
  name: 'drying-fig-section',
  about: 'Longitudinal cut through a fig with a narrowing neck, seed pockets and a rolled, puckering skin.',
  params: { layer: 0, breadth: 0.69, phase: 0, curl: 0.31, shrink: 0.19, folds: 9, seeds: 9, dry: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Work back from the contracted silhouette to the fresh fruit. The neck loses less height than the belly.
  float dry = smoothstep(0.0, 1.0, p_dry);
  vec2 v = uv / (1.0 - p_shrink * dry * vec2(1.0, 0.72));
  float y = (v.y + 0.055) / 0.833;
  float neck = smoothstep(0.08, 0.98, y);
  float axis = 0.083 * neck * neck + 0.014 * sin(4.0*y + p_phase);
  vec2 q = vec2((v.x - axis) / (p_breadth * (1.0 - 0.53 * neck - 0.11*y)), y);
  float r = length(q);
  float a = atan(q.y, q.x + 0.00001);
  float wave = sin(3.0*a + p_phase) + 0.48*cos(5.0*a - 2.0*p_phase);
  float rib = p_folds*a + p_phase + 0.82*wave + 0.62*(r-1.0);
  float fold = 0.5 + 0.5*cos(rib);
  float turn = smoothstep(0.06, 0.92, p_dry + 0.12*wave - 0.05*cos(rib)) * (1.0 - 0.86*neck);
  float gather = (0.83 + 0.17*cos(4.0*a - p_phase)) * min(1.0, 9.0/p_folds);
  float outer = 1.0 + 0.014*wave - turn*gather*(0.084*fold*fold + 0.016*sin(2.0*rib));
  float under = outer - r;
  float roll = p_curl * turn * (0.77 + 0.26*gather*sin(rib - 0.36) + 0.17*wave);
  float lip = 0.065 + roll;
  float inside = under - lip;
  float edge = -under*0.61;
  if (p_layer < 0.5) {
    // Fibres radiate out of a narrow hollow, with a band of pale pith under the skin.
    float fibre = 0.5 + 0.5*sin(38.0*a + 2.4*sin(9.0*a + p_phase) + 3.0*r);
    float pulp = 0.755 - 0.16*neck + 0.046*wave + 0.043*fibre - dry*0.07;
    float cavity = length(vec2(q.x*1.8, q.y+0.1)) - 0.195 + 0.038*wave;
    vec3 flesh = mix(c1, c0, (0.47 + 0.44*fibre + 0.075*q.y)*(1.0 - 0.31*dry));
    flesh = mix(c1*0.39, flesh, smoothstep(-0.04, 0.07, cavity));
    vec3 pith = mix(c0, c2, 0.68 - 0.32*dry + 0.11*fibre);
    vec3 rgb = mix(flesh, pith, smoothstep(-0.056, 0.036, r-pulp));
    rgb *= (0.88 + 0.11*q.y - 0.08*q.x) * (0.56 + 0.44*smoothstep(0.0, 0.09, inside));
    return vec4(inked(rgb, edge), fillw(edge, 0.25));
  }
  if (p_layer < 1.5) {
    vec2 grid = vec2(q.x, q.y*1.28) * p_seeds + p_phase;
    vec2 cell = floor(grid);
    float h = hash21(cell + vec2(p_phase, 3.0));
    vec2 off = fract(grid) - 0.5 - 0.46*(vec2(h, hash21(cell+7.0)) - 0.5);
    float c = cos(a+1.3*h), s = sin(a+1.3*h);
    vec2 oval = vec2(c*off.x+s*off.y, -s*off.x+c*off.y) * vec2(0.76, 1.24);
    float pit = (length(oval) - (0.21 + 0.115*h)) * 0.67 / p_seeds;
    float field = max(r - 0.71 + 0.13*neck + dry*0.065 - 0.045*wave, 0.24 - length(vec2(q.x*1.8, q.y+0.1)));
    vec3 seed = mix(c0, c1, 0.17 + 0.38*h + 0.24*dry);
    return vec4(mix(seed, c2, smoothstep(0.09, 0.27, -oval.y)), fillw(max(pit, field), 0.048));
  }
  // The inner side of the rolled lip casts a dark return below a moving crest.
  float t = clamp(under / lip, 0.0, 1.0);
  float crown = sin(3.14159*t);
  float gleam = smoothstep(0.72, 1.0, crown) * (0.52 + 0.37*sin(rib+0.4));
  vec3 peel = mix(c0*0.49, c1, crown*(0.67+0.21*sin(rib)));
  peel = mix(peel, c2, gleam*0.54);
  float pleat = smoothstep(0.64, 1.0, sin(2.0*rib + 2.7*t + wave));
  peel *= (0.94 + 0.13*q.y - 0.12*q.x) * (1.0 - turn*(0.35*fold*fold + 0.28*pleat*crown));
  float skin = max(edge, inside*0.62);
  vec2 stalk = v - vec2(0.086, 0.72);
  stalk.x -= 0.24*stalk.y;
  float stem = max(abs(stalk.x)-0.058+0.075*stalk.y, abs(stalk.y-0.082)-0.102);
  if (stem < skin) peel = mix(c0, c1, smoothstep(-0.04, 0.04, -stalk.x));
  float d = min(stem, skin);
  return vec4(inked(peel, d*2.5), fillw(d, 0.125));
}`,
});
