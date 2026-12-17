import { defineShape } from '../core/index.ts';

export const quenchMetal = defineShape({
  name: 'quench-metal',
  about: 'A polished blade with a wrapped grip, or a casting die with a recessed channel.',
  params: { die: 0, depth: 1, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y / p_depth);
  float shine = 1.0 - smoothstep(0.0, 0.115, abs(q.x + 0.6*q.y - p_gleam));
  float d;
  vec3 metal;
  if (p_die > 0.5) {
    vec2 box = abs(q - vec2(0.0,-0.092)) - vec2(0.69,0.133);
    d = length(max(box,vec2(0.0))) + min(max(box.x,box.y),0.0) - 0.034;
    float slot = length(vec2(max(abs(q.x)-0.50,0.0),q.y-0.006)) - 0.044;
    float lip = smoothstep(-0.09,-0.08,q.y);
    metal = mix(c1,c0,lip*0.86 + 0.13*shine);
    metal = mix(metal,c2,0.83*fillw(slot-0.018,0.06));
    metal = mix(metal,c1,fillw(slot,0.04));
    float seam = abs(q.y+0.17)-0.008;
    metal = mix(metal,c0,0.64*fillw(seam,0.03));
  } else {
    float tip = max(q.x-0.56,0.0);
    float spine = 0.012 + 0.11*tip;
    float edge = -0.141 + 0.095*(q.x+0.52) + 1.66*tip*tip;
    float blade = max(max(q.y-spine,edge-q.y),-0.515-q.x);
    float guard = length(vec2(q.x+0.547,max(abs(q.y+0.055)-0.121,0.0))) - 0.038;
    float grip = max(abs(q.x+0.734)-0.166,abs(q.y+0.056)-0.054);
    float pommel = length(q-vec2(-0.894,-0.056))-0.066;
    d = min(min(blade,guard),min(grip,pommel));
    float facet = smoothstep(0.31,0.36,(q.y-edge)/max(spine-edge,0.001));
    metal = mix(c2,c0,facet);
    metal = mix(metal,c1,0.8*smoothstep(-0.028,-0.022,q.y)*step(q.x,0.42));
    metal = mix(metal,c2,0.72*shine);
    float wraps = smoothstep(0.4,0.6,sin(96.0*(q.x-0.39*q.y)));
    if (grip < blade) metal = mix(c1,c0,0.46*wraps);
    if (min(guard,pommel) <= d) metal = mix(c1,c2,0.8*smoothstep(-0.12,0.13,q.y));
  }
  return vec4(inked(metal,d*2.2),fillw(d,0.085));
}`,
});
