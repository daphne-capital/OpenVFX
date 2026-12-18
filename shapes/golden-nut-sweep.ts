import { defineShape } from '../core/define.ts';

export const sweepNut = defineShape({
  name: 'sweep-nut',
  about: 'A plump pointed hazelnut with a scalloped heel, turning shell ribs and a stationary catchlight.',
  params: { turn: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float cs = cos(p_turn), sn = sin(p_turn);
  vec2 q = vec2(cs*uv.x + sn*uv.y, cs*uv.y - sn*uv.x);
  float tip = 0.14 * exp(-abs(q.x)*7.0) * smoothstep(0.4,0.8,q.y);
  float d = length(vec2(q.x*(1.1 + 0.15*q.y), q.y-tip)) - 0.82;
  float lit = dot(uv,vec2(-0.48,0.68));
  float heel = q.y + 0.48 - 0.24*q.x*q.x + 0.025*sin(17.0*q.x+p_grain);
  float arc = q.x / max(0.34,1.0-0.65*q.y*q.y-0.14*q.y);
  float rib = abs(fract(arc*2.4 + 0.06*sin(7.0*q.y+p_grain)+0.5)-0.5);
  float cut = fillw(rib-0.105,0.1) * smoothstep(-0.5,-0.24,q.y) * (1.0-smoothstep(0.48,0.76,q.y));
  vec3 shell = mix(c1*0.39,c0,smoothstep(-0.58,0.14,lit+0.12-0.31*dot(uv,uv)));
  shell = mix(shell,c1*0.36,cut*0.68);
  shell = mix(shell,c1*0.43,fillw(heel,0.28));
  shell = mix(shell,c0*0.83,fillw(heel+0.09,0.21));
  shell = mix(shell,c2,0.57*fillw(heel+0.15,0.18));
  float shine = length(vec2(uv.x+0.29,uv.y-0.36)*vec2(0.72,1.42)) - 0.135;
  shell = mix(shell,c2,fillw(shine,0.14));
  shell = mix(shell,c1*0.29,0.82*smoothstep(-0.1,-0.038,d));
  return vec4(inked(shell,d),fillw(d,0.55));
}`,
});

export const sweepPaddle = defineShape({
  name: 'nut-sweep-paddle',
  about: 'A broad curved scraper blade with a bevel, socket and banded wooden grip.',
  params: { depth: 0.27 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x-0.615-0.085*uv.y*uv.y,uv.y);
  vec2 box = abs(q) - vec2(p_depth*0.5-0.062,0.808);
  float blade = length(max(box,vec2(0.0))) + min(max(box.x,box.y),0.0) - 0.062;
  vec2 h = vec2(uv.x,uv.y + 0.39*(uv.x-0.59));
  float shaft = length(vec2(h.x-clamp(h.x,-0.79,0.68),h.y))-0.087;
  float grip = length(vec2(h.x-clamp(h.x,-0.79,-0.39),h.y))-0.126;
  float socket = length(vec2(h.x-clamp(h.x,0.37,0.65),h.y))-0.14;
  float handle = min(shaft,min(grip,socket));
  float d = min(handle,blade);
  vec3 wood = mix(c0*0.52,c2,smoothstep(-0.08,0.04,h.y));
  wood = mix(wood,c1,fillw(grip,0.15));
  wood = mix(wood,c0*0.58,fillw(abs(h.x+0.43)-0.039,0.09));
  wood = mix(wood,c1*0.7,fillw(socket,0.15));
  wood = mix(wood,c2,fillw(abs(h.x-0.37)-0.03,0.07));
  float edge = q.x - p_depth*0.5;
  vec3 face = mix(c0*0.56,c0,smoothstep(-0.12,0.02,q.x));
  face = mix(face,c1,fillw(-edge-0.096,0.09));
  face = mix(face,c2,fillw(-edge-0.043,0.05));
  float pin = length(vec2(q.x+0.029,abs(q.y)-0.63));
  face = mix(face,c0*0.35,fillw(pin-0.061,0.08));
  face = mix(face,c2,fillw(pin-0.037,0.05));
  vec3 paint = mix(wood,face,fillw(blade,0.24));
  return vec4(inked(paint,d),fillw(d,0.32));
}`,
});
