import { defineShape } from '../core/define.ts';

// The open back and close slats straddle the fruit, in the same turning frame.
export const produceCrate = defineShape({
  name: 'produce-crate',
  about: 'A slatted packing case with battens, nail heads and a recessed mouth.',
  params: { front: 1, open: 1 },
  glsl: `float board(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.018;
}
vec4 shape(vec2 uv) {
  if (p_open < 0.018) return vec4(0.0);
  vec2 p = uv * 1.195 / max(p_open,0.018);
  p.x -= 0.065*p.y;
  if (p_front < 0.5) {
    float box = board(p-vec2(0.0,0.12), vec2(0.85,0.68));
    float mouth = board(p-vec2(0.0,0.54), vec2(0.78,0.17));
    vec3 back = mix(c0, c1, fillw(mouth, 0.16));
    return vec4(inked(back, box), fillw(box,0.3));
  }
  vec2 slat = vec2(p.x, p.y+0.24-clamp(floor((p.y+0.44)/0.4),-1.0,1.0)*0.4);
  float plank = board(slat, vec2(0.87,0.155));
  vec2 end = vec2(abs(p.x)-0.717,p.y+0.24);
  float rail = board(end,vec2(0.086,0.595));
  float d = min(plank,rail);
  float grain = sin(42.0*slat.y+2.4*sin(5.0*p.x+PLAY*5.0)+p.x*3.0);
  vec3 wood = mix(c0,c1,0.19+0.105*grain+0.4*smoothstep(0.045,0.15,-slat.y));
  wood = mix(wood,c2,0.66*smoothstep(0.105,0.142,slat.y));
  wood = mix(wood, mix(c1,c0,0.4+0.28*end.x*9.0),fillw(rail,0.1));
  float nail = length(vec2(end.x, slat.y*0.75))-0.041;
  wood = mix(wood,c2,fillw(nail,0.05));
  return vec4(inked(wood,d),fillw(d,0.19));
}`,
});

export const floodRun = defineShape({
  name: 'flood-run',
  about: 'Broken wave lips and long bands of reflected light carried by a swift current.',
  params: { drift: 1, chop: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - p_drift;
  float w = 0.085*sin(12.0*x+PLAY*4.0) + 0.044*sin(24.0*x+2.6*uv.y);
  float h = uv.y + p_chop*w;
  float d = length(vec2(uv.x*1.085,h*1.36))-0.94;
  float band = h*4.2 + 0.36*sin(9.0*x+2.0*h);
  float line = abs(fract(band)-0.5);
  float fleck = sin(13.0*x - 7.0*floor(band)) + 0.32*sin(23.0*x);
  vec3 water = mix(c1,c0,0.19+0.54*smoothstep(-0.5,0.65,h)+0.13*cos(6.28*band));
  water = mix(water,c2,fillw(line-0.115*max(0.0,fleck),0.08)*smoothstep(0.0,0.28,fleck));
  water = mix(water,c2,0.88*smoothstep(-0.12,-0.065,d)*smoothstep(0.0,0.33,h));
  return vec4(inked(water,d),fillw(d,0.24));
}`,
});
