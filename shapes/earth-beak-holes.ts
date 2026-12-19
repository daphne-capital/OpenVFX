import { defineShape } from '../core/define.ts';

// A wedge of displaced silt. The two sides shear unequally as the bill comes out.
export const peckLip = defineShape({
  name: 'peck-lip', about: 'Crumpled mud bank with a broken wet crest around a beak impression.',
  params: { grain: 1, bank: 0.7, settle: 0, opening: 0.66, taper: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.22);
  q.y *= 1.0 + 0.38*q.x;
  float grit = vnoise(q*5.3 + p_grain) - 0.5;
  float lump = vnoise(q*2.6 - p_grain) - 0.5;
  float r = length(q) + 0.13*grit + 0.24*lump;
  float d = r - p_bank;
  float slope = clamp(0.5 + 0.75*q.y - 0.22*q.x + lump, 0.0, 1.0);
  vec3 mud = mix(c2*0.65, c1, slope) * (0.86 + 0.28*grit);
  float edge = fillw(abs(d+0.13)-0.062, 0.16) * smoothstep(-0.1, 0.45, q.y - q.x*0.4 + grit);
  mud = mix(mud, c0, edge*(1.0-p_settle));
  float mouth = max(0.015, p_opening * (1.0 - p_settle));
  vec2 tip = uv / mouth;
  tip.y += 0.045*sin(tip.x*5.0 + SEED*6.28);
  tip.y *= max(0.52, 1.48 + p_taper*tip.x);
  float depth = mix(length(tip), abs(tip.x) + abs(tip.y), smoothstep(-0.35,0.75,tip.x)*0.81);
  float wall = smoothstep(0.34,0.78,depth - tip.y*0.29 + 0.09*tip.x);
  vec3 pit = mix(c2*0.13, c1*0.72, wall);
  float water = fillw(abs(depth-0.66)-0.068,0.12)*smoothstep(0.08,0.45,-tip.y+0.18*tip.x);
  pit = mix(pit, c0, water);
  pit = mix(pit, c1, p_settle*0.65);
  mud = mix(mud, pit, fillw((depth-0.79)*mouth, 0.18));
  return vec4(inked(mud,d), fillw(d,0.45));
}`,
});

export const peckClods = defineShape({
  name: 'peck-clods', about: 'Two uneven wet crumbs pushed out behind the peck.',
  params: { reach: 0.6, radius: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = uv + vec2(p_reach,0.26);
  vec2 b = uv + vec2(p_reach*0.77,-0.49);
  float d = min(length(a*vec2(1.18,0.86))-p_radius, length(b)-p_radius*0.64);
  vec3 clay = mix(c1, c0, smoothstep(-0.06,0.09,uv.y < 0.0 ? a.y : b.y));
  return vec4(inked(clay,d), fillw(d,0.15));
}`,
});
