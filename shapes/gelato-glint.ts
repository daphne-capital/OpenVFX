import { defineShape } from '../core/define.ts';

export const gelatoCup = defineShape({
  name: 'gelato-cup',
  about: 'Tapered paper tub with rotating stripes, rolled lip and a little heart seal.',
  params: { turn: 0, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y + 0.075) / p_depth);
  float w = 0.62 + 0.245 * q.y;
  float x = q.x / max(0.28, w);
  float y = q.y - 0.072 * x * x;
  float body = max(abs(q.x) - w, max(-y - 0.62, q.y - 0.025));
  float lip = length(max(abs(vec2(q.x, q.y - 0.17*q.x*q.x + 0.115)) - vec2(0.59, 0.028), 0.0)) - 0.052;
  float d = min(body, lip);
  float lon = asin(clamp(x, -1.0, 1.0)) - p_turn;
  float stripe = smoothstep(-0.10, 0.10, cos(12.0*lon + 3.5*y));
  vec3 col = mix(c0, mix(c0, c2, 0.64), stripe);
  col = mix(col, c1, 0.45 * fillw(y + 0.555, 0.2));
  float labelX = atan(sin(lon), cos(lon));
  vec2 s = vec2(labelX * 0.54, y + 0.368);
  col = mix(col, c2, fillw(length(s) - 0.165, 0.16));
  col = mix(col, c1, fillw(length(s) - 0.14, 0.14));
  vec2 h = vec2(abs(s.x), s.y - 0.006);
  float heart = min(length(h - vec2(0.043, 0.033)) - 0.053, max(h.x*0.96 - h.y*0.86 - 0.085, h.y - 0.03));
  col = mix(col, c2, fillw(heart, 0.08));
  col *= (0.96 - 0.25 * x - 0.26*x*x) * (1.0 - 0.25 * smoothstep(-0.26,-0.18,y));
  col = mix(col, mix(c1,c2,0.25 + 0.65*smoothstep(-0.18,-0.08,y)), fillw(lip, 0.15));
  return vec4(inked(col, d), fillw(d, 0.35));
}`,
});

export const gelatoDome = defineShape({
  name: 'gelato-dome',
  about: 'A hand-scooped dome with a ruffled lower edge, folded ribbons of flavour and frozen flecks.',
  params: { turn: 0, crown: 1, folds: 1, chips: 6, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y + 0.11) / p_crown - 0.235);
  vec2 n = q / vec2(0.654, 0.665);
  float z = sqrt(max(0.0, 1.0-dot(n,n)));
  vec2 p = vec2(n.x*cos(p_turn)-z*sin(p_turn), n.x*sin(p_turn)+z*cos(p_turn));
  float grain = vnoise(vec2(8.0*p.x+3.1*p.y, n.y*9.0+p_phase));
  float ripple = n.y + 0.22*p.x - 0.16*p.y + 0.09*sin(4.2*p.x + 2.3*p.y + p_phase) + 0.055*(grain-0.5);
  float wave = ripple * 12.0 * p_folds;
  float d = max((length(n)-1.0)*0.65 + 0.018*(grain-0.5), -q.y-0.25);
  float skirt = 1.0;
  float edge = 1.0;
  for (int i=0; i<7; ++i) {
    float a = float(i) - 3.0;
    float offset = sin(a*3.3 + p_turn*2.0 + p_phase);
    vec2 f = q - vec2(0.186*a + 0.021*offset, -0.258 + 0.009*a*a + 0.024*offset);
    float lobe = length(f*vec2(0.94,1.15)) - (0.146 + 0.016*offset);
    skirt = min(skirt, lobe);
    edge = min(edge, lobe + 0.065 + f.y*0.38);
  }
  d = min(d, skirt);
  float key = clamp(0.38 - 0.33*n.x + 0.41*n.y + 0.32*z, 0.0, 1.0);
  float groove = 0.5 + 0.5*sin(wave);
  float ribbon = smoothstep(0.66,0.82,groove + 0.13*grain);
  vec3 fruit = mix(c1, c0, 0.24 + 0.74*key);
  fruit = mix(fruit, c2, (0.13 + 0.43*key)*ribbon);
  fruit *= 0.84 + 0.19*key + 0.08*grain - 0.12*smoothstep(0.78,0.98,cos(wave+0.7));
  float curl = fillw(skirt, 0.14) * smoothstep(0.07,0.22,-q.y);
  fruit = mix(fruit, mix(c1,c0,0.37 + 0.36*key + 0.25*fillw(edge,0.1)), curl);
  float spin = atan(n.x,max(0.001,z)) - p_turn + p_phase;
  vec2 grid = vec2(spin*p_chips/3.141593, n.y*3.6 + 0.24*sin(spin*2.0));
  vec2 cell = floor(grid);
  float seed = hash21(cell + vec2(p_phase, 1.4));
  vec2 chip = (fract(grid) - vec2(0.32+0.35*seed,0.32+0.3*fract(7.5*seed))) * vec2(3.141593/p_chips,0.278);
  chip = rot2(seed*5.0)*chip;
  float flake = length(max(abs(chip)-vec2(0.014+0.037*seed,0.012*seed),0.0))-(0.018+0.018*fract(3.7*seed));
  fruit = mix(fruit, mix(c1*0.53,c2,step(0.66,seed)), fillw(flake,0.05)*smoothstep(0.12,0.36,z)*step(0.31,seed)*(1.0-curl));
  float sheen = abs(n.x+0.39 - 0.34*sin(p_turn) - 0.31*n.y*n.y);
  fruit = mix(fruit,c2,0.54*(1.0-smoothstep(0.0,0.23,sheen))*groove*smoothstep(0.3,0.7,key)*smoothstep(0.1,0.5,z));
  return vec4(inked(fruit,d), fillw(d,0.35));
}`,
});

export const gelatoStar = defineShape({
  name: 'gelato-ice-star',
  about: 'Pinpoint of reflected light with four pinched rays and a coloured rim.',
  params: { waist: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.19,1.0);
  float d = (q.x+p_waist)*(q.y+p_waist) - p_waist*(0.89+p_waist);
  vec3 col = mix(c1, c0, fillw(d+0.039, 0.085));
  return vec4(inked(col, d), fillw(d,0.13));
}`,
});
