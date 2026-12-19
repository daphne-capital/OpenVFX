import { defineShape } from '../core/define.ts';

// Coordinates along the steel run from the guard (0) to the point (1).
export const wetBlade = defineShape({
  name: 'wet-blade',
  about: 'Wrapped grip, recurved guard and two ground facets catching a travelling reflection.',
  params: { sweep: 0 },
  glsl: `vec4 shape(vec2 point) {
  vec2 uv = point * 1.16;
  float t = (uv.x + 0.57) / 1.52;
  float y = uv.y;
  float h = min(1.0 - 0.22*t, (1.0-t)*3.9);
  float edge = max(-t*4.0, abs(y) - h*0.47);
  float grip = max(abs(uv.x+0.762)-0.167, (abs(y)-0.188)*0.38);
  float endcap = length(vec2((uv.x+0.922)*4.7,y))-0.26;
  float crossbar = max(abs(y)-0.9, abs((uv.x+0.59)*5.0 - y*y*0.21) - 0.19 + 0.09*abs(y));
  float stud = length(vec2((uv.x+0.59)*3.7,y))-0.32;
  float d = min(min(edge,grip),min(endcap,min(crossbar,stud)));
  float face = y / max(0.001, h*0.47);
  float stripe = abs(t - p_sweep - 0.054*y);
  vec3 steel = mix(c1,c0,0.18+0.53*step(0.0,y));
  steel = mix(steel,c2,0.68*smoothstep(0.64,0.7,abs(face)));
  steel = mix(steel,c2,0.85*fillw(abs(face)-0.05,0.05));
  steel = mix(steel,c2,0.52*halo(stripe,0.083)+0.32*halo(abs(stripe-0.104),0.018));
  float wrap = abs(fract(uv.x*18.0+y*0.42)-0.5);
  vec3 handle = mix(c1,c0,0.56*smoothstep(0.29,0.34,wrap));
  vec3 col = mix(steel,handle,fillw(grip,0.1));
  col = mix(col,mix(c0,c2,step(0.03,y)),fillw(min(crossbar,endcap),0.2));
  col = mix(col,mix(c1,c2,step(-0.09,stud)),fillw(stud,0.25));
  return vec4(inked(col,d*1.8),fillw(d,0.24));
}`,
});

export const bladePearl = defineShape({
  name: 'blade-pearl',
  about: 'A translucent air bead with an inverted lower rim and a pair of reflected pin lights.',
  params: { ax: 0, ay: 0, ar: 0, ag: 0, bx: 0, by: 0, br: 0, bg: 0, cx: 0, cy: 0, cr: 0, cg: 0 },
  glsl: `vec4 pearl(vec2 point, float radius, float gleam) {
  vec2 uv = point / max(radius, 0.001);
  float r = length(uv);
  float d = r-0.84;
  float rim = smoothstep(0.45,0.79,r);
  float spec = length((uv-vec2(-0.29,0.38))*vec2(0.78,1.14))-0.19;
  float dot2 = length(uv-vec2(0.09,0.54))-0.086;
  float shine = fillw(min(spec,dot2),0.2);
  float crescent = fillw(abs(r-0.65)-0.094,0.14)*smoothstep(0.19,0.54,uv.x*0.47-uv.y);
  vec3 film = mix(c1,c0,rim);
  film = mix(film,c2,max(max(shine,crescent),rim*(0.76+0.23*gleam)));
  float coverage = max(max(shine,crescent),mix(1.0,0.57+0.43*rim,step(0.2,EDGE)));
  return vec4(inked(film,d),coverage*fillw(d,0.43)*step(0.001,radius));
}
vec4 shape(vec2 uv) {
  vec4 a = pearl(uv-vec2(p_ax,p_ay),p_ar,p_ag);
  vec4 b = pearl(uv-vec2(p_bx,p_by),p_br,p_bg);
  vec4 c = pearl(uv-vec2(p_cx,p_cy),p_cr,p_cg);
  vec4 pair = a.a > b.a ? a : b;
  return pair.a > c.a ? pair : c;
}`,
});

export const bladeGlint = defineShape({
  name: 'blade-glint',
  about: 'A four-point glint with concave sides and a soft central reflection.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv)*vec2(1.28,1.0);
  float d = (q.x+q.y+8.0*q.x*q.y-0.92)*0.28;
  float r = length(uv);
  return vec4(mix(c1,c0,smoothstep(0.09,0.57,r)),max(fillw(d,0.17),EDGE*0.7*halo(r,0.48)));
}`,
});
