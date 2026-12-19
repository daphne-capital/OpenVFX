import { defineShape } from '../core/define.ts';

export const looseSocket = defineShape({
  name: 'loose-metal-socket',
  about: 'A hollow six-sided coupling with a turned lip and a threaded foot.',
  params: { bore: 0.42, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float ax = abs(x);
  float thread = fract(6.5 * (y - 0.095*x + 0.075*x*x));
  float tooth = abs(thread - 0.5) * 2.0;
  float foot = max(ax - 0.51 + 0.07*tooth, abs(y + 0.45 + 0.16*x*x) - 0.30);
  float facet = 0.12*ax + 0.51*max(0.0,ax-0.42);
  float nut = max(ax - 0.79, abs(y + 0.13 - facet) - 0.24);
  float tube = max(ax - 0.63, abs(y - 0.235 + 0.28*(0.40-x*x)) - 0.28);
  vec2 q = vec2(x, (y - 0.39)*2.1);
  float r = length(q);
  float lip = max(ax - 0.72, max(y - 0.39, 0.39-y-0.13-0.34*sqrt(max(0.0,0.52-x*x))));
  float d = min(min(foot,nut),min(tube,min(lip,(r - 0.72)*0.62)));
  float gleam = 1.0-smoothstep(0.045,0.095,abs(x+0.29+p_shine));
  vec3 metal = mix(c1,c0,0.54-0.37*x);
  metal = mix(metal,c2,gleam*0.93 + 0.06);
  metal *= 0.29+0.68*smoothstep(0.08,0.78,thread);
  vec3 faces = mix(c0,c1,0.24+0.67*step(0.42,x));
  faces = mix(faces,c2,0.55*step(x,-0.42));
  faces *= 0.56+0.44*smoothstep(-0.22,-0.06,y-facet);
  faces = mix(faces,c2,0.85*fillw(abs(y-facet-0.067)-0.025,0.12));
  metal = mix(metal,faces,fillw(nut,0.24));
  metal = mix(metal,mix(c1,c0,0.24+0.60*gleam)*0.57,fillw(tube,0.23));
  vec3 collar = mix(c1,c0,0.54-0.45*x);
  collar = mix(collar,c2,gleam);
  metal = mix(metal,collar,fillw(lip,0.22));
  vec3 rim = mix(c0,c2,clamp(0.42-0.65*x+0.4*q.y,0.0,1.0));
  rim = mix(rim,c1,0.54*fillw(abs(r-0.64)-0.02,0.08));
  vec3 recess = mix(c1*0.14,c0*0.64,smoothstep(0.05,0.53,q.y));
  rim = mix(rim,recess,fillw(r-p_bore,0.32));
  metal = mix(metal,rim,fillw(r-0.72,0.3));
  return vec4(inked(metal,d),fillw(d,0.42));
}`,
});

export const socketAir = defineShape({
  name: 'socket-air-pocket',
  about: 'Thin water film with a shaded keel, a crescent reflection and a pinpoint glint.',
  params: { wall: 0.18 },
  glsl: `vec4 shape(vec2 point) {
  vec2 uv = point * 1.38;
  float r = length(uv);
  float side = dot(uv,vec2(-0.58,0.81));
  float width = max(p_wall*(1.0-0.34*side),PIXEL*0.85);
  float d = max(r-0.86,0.86-width-r);
  float arc = max(abs(r-0.58)-0.106,0.43-side);
  float pin = length(uv-vec2(0.18,0.51))-0.105;
  float shine = min(arc,pin);
  vec3 film = mix(c1,c0,smoothstep(-0.83,0.42,side));
  film = mix(film,c2,0.73*fillw(abs(r-0.78)-0.035,0.1)*smoothstep(-0.16,0.64,side));
  return vec4(mix(inked(film,d*1.7),c2,fillw(shine,0.15)),fillw(min(shine,d),0.24));
}`,
});
