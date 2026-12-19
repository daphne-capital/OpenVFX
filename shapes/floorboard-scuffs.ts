import { defineShape } from '../core/define.ts';

/** Short lengths of timber with a bevel, a butt joint and grain that parts round a knot. */
export const scuffBoard = defineShape({
  name: 'scuff-board',
  about: 'A worn strip of floor with grain and a recessed pair of nail heads.',
  params: { end: 1, joint: 0.5, knot: -0.3, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 1.24;
  float y = uv.y * 1.16;
  vec2 q = (vec2(x,y) - vec2(p_knot, 0.25)) * vec2(8.0, 2.6);
  float r = length(q);
  float warp = 0.10 * sin(5.0*x + 9.0*SEED) + 0.28*q.y*exp(-r*r);
  vec2 fiber = vec2(x * 3.0 + SEED * 10.0, (y + warp) * 7.0);
  float grain = vnoise(fiber) + 0.35*vnoise(fiber * vec2(1.6, 4.0));
  float rings = smoothstep(0.5, 0.9, cos(14.0*r)) * (1.0 - smoothstep(0.3, 1.3, r));
  float joint = abs(x-p_joint);
  float nails = length(vec2((joint-0.05)*7.0, abs(y)-0.61));
  float shade = 0.77 + SEED*0.13 + p_grain*(0.24*(grain-0.7) - rings*0.27);
  shade -= 0.53 * (1.0-smoothstep(0.06, 0.105, nails));
  shade += 0.12*smoothstep(0.75,0.9,y) - 0.24*smoothstep(0.77,0.96,-y);
  vec3 wood = mix(c0, c1, 0.15 + 0.23*SEED);
  wood = mix(wood, c2, smoothstep(0.81,1.09,grain)*0.42);
  float edge = abs(x) + 0.18*grain + 0.04*abs(y) - 1.18*p_end;
  float split = (1.0-p_end)*(0.8 + 0.65*grain + 0.21*abs(y)) - 0.88;
  float d = max(max(edge*4.0, split), max(abs(y)-0.96, (0.007-joint)*6.0));
  return vec4(inked(wood*shade, d), fillw(d,0.1));
}`,
});

/** A sliding heel lays down more rubber at the stop than along the initial drag. */
export const soleRub = defineShape({
  name: 'sole-rub',
  about: 'Parallel worn ridges in a curved rubber smear with a rounded heel stop.',
  params: { head: 1, wear: 0, bend: 0.35, ridges: 6, tone: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_bend * (x*x-0.44);
  float lane = (y+1.0)*p_ridges;
  float tooth = vnoise(vec2(lane*2.3, SEED*17.0));
  float grit = vnoise(vec2(x*23.0, y*34.0) + SEED*12.0);
  float rub = vnoise(vec2(x*3.0 + SEED*9.0, lane*1.6));
  float pressure = smoothstep(-0.91,0.69,x);
  float outside = abs(y) - 0.38 - 0.26*pressure + 0.17*(grit-0.5);
  float heel = x - 0.88 + 0.46*y*y + 0.095*grit;
  float start = -x - 0.48 - 0.45*tooth + 0.18*rub;
  float boundary = max(max(start,heel),max(outside,x+1.0-2.0*p_head));
  float deposit = 0.51*tooth + 0.34*rub + 0.15*grit + 0.21*pressure;
  float d = max(boundary + p_wear*0.17, (0.39 + p_wear*0.91 - deposit)*0.42);
  vec3 rubber = mix(mix(c0,c1,tooth),c2,smoothstep(0.48,0.86,rub));
  float value = p_tone*(1.26 - 0.51*pressure + 0.29*grit);
  return vec4(inked(rubber*value,d*2.5),fillw(d,0.065));
}`,
});
