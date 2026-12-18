import { defineShape } from '../core/define.ts';

// Two passes let the first turn sink into the opening behind the rolled lip.
export const sundaeCup = defineShape({
  name: 'sundae-cup',
  about: 'A tapered dessert tub with a rolled lip, striped paper and a heart seal.',
  params: { front: 1, taper: 0.22, stripes: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - 0.62;
  float mouth = length(vec2(x, y * 3.9)) - 0.905;
  if (p_front < 0.5) {
    vec3 inside = mix(c1 * 0.42, c2, smoothstep(-0.13, -0.07, mouth));
    return vec4(inked(inside, mouth), fillw(mouth, 0.25));
  }
  float curve = sqrt(max(0.0, 1.0 - x*x / 0.82));
  float v = y + 0.231 * curve;
  float r = 0.848 + p_taper * v;
  vec2 wall = vec2(abs(x) - r, abs(v + 0.54) - 0.54) + 0.062;
  float d = length(max(wall, vec2(0.0))) + min(max(wall.x,wall.y),0.0) - 0.062;
  float side = x / max(0.35, r);
  float stripe = cos((side + 0.34*v) * p_stripes * 3.14159);
  vec3 paper = mix(c0, c1, smoothstep(-0.12,0.12,stripe));
  paper = mix(paper, c2, fillw(abs(v+0.974)-0.022,0.05));
  paper *= (0.76 + 0.24 * sin(1.9 - 1.55 * side)) * (0.72 + 0.28 * smoothstep(0.05,0.22,-v));
  vec2 badge = vec2(x, (v + 0.54) * 0.84);
  paper = mix(paper, c1 * 0.65, fillw(length(badge) - 0.304,0.25));
  paper = mix(paper, c2, fillw(length(badge) - 0.27,0.25));
  vec2 h = vec2(abs(badge.x), badge.y - 0.012);
  h.y -= 0.096 * sqrt(h.x * 8.0) - 0.057;
  paper = mix(paper, c0, fillw(length(h) - 0.149,0.16));
  float lip = length(vec2(max(abs(x)-0.865,0.0),v)) - 0.083;
  vec3 rim = mix(c1, c2, smoothstep(-0.07,0.02,v));
  vec3 rgb = mix(inked(paper, d), inked(rim,lip*1.7), fillw(lip,0.13));
  return vec4(rgb, fillw(min(d,lip),0.24));
}`,
});

export const creamTurn = defineShape({
  name: 'cream-turn',
  about: 'One curved pass of a fluted piping tip, with a round advancing end.',
  params: { head: 1, bend: 0.28, rise: 0.18, cap: 0.24, direction: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float along = uv.x * p_direction;
  float end = 1.0 - p_cap - 0.035;
  float head = mix(-end, end, p_head);
  float x = clamp(along, -end, head);
  float t = x / end;
  float y = uv.y - p_bend * (t*t - 0.45) - p_rise*t;
  vec2 q = vec2((along-x)/p_cap, y/0.535);
  float d = (length(q)-1.0) * 0.4;
  float flute = q.y + 0.22 * q.x*q.x + 0.11*t;
  vec3 body = mix(c1,c0,smoothstep(-0.88,-0.22,flute));
  body = mix(body,c1,fillw(abs(flute+0.21)-0.13,0.11));
  body = mix(body,c2,0.81*smoothstep(0.02,0.66,flute));
  float shine = length(vec2((t+0.47)*2.4,(flute-0.53)*5.0))-1.0;
  body = mix(body,c2,fillw(shine*0.12,0.15));
  body *= 1.0 - 0.27*smoothstep(0.58,1.0,length(q)) - 0.09*t;
  return vec4(inked(body,d),fillw(d,0.24));
}`,
});

export const creamPeak = defineShape({
  name: 'cream-peak',
  about: 'A soft dollop pulled to a bent point as the piping tip lifts.',
  params: { curl: 0.48 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((uv.y+0.34)/1.2,0.0,1.0);
  float x = uv.x - p_curl*(2.0*t*t*t-0.89*t);
  float r = 0.83 * (1.0-t*t*(2.6-1.6*t));
  float d = max(length(vec2(x,min(uv.y+0.34,0.0)*1.55))-r,uv.y-0.86);
  float channel = x - 0.38*uv.y + 0.13*cos(4.5*uv.y);
  vec3 rgb = mix(c0,c1,smoothstep(-0.1,0.18,channel));
  rgb = mix(rgb,c2,0.86*fillw(abs(channel+0.31*(1.0-t))-0.16*(1.0-t),0.15));
  rgb = mix(rgb, mix(c0,c1,0.46), smoothstep(0.32,0.79,-uv.y));
  rgb *= 1.0 - 0.18 * smoothstep(-0.28,0.0,d);
  return vec4(inked(rgb,d),fillw(d,0.36));
}`,
});
