import { defineShape } from '../core/define.ts';

/** A cut-off fan viewed from the road, with drifting sheets of dust across its depth. */
export const dustyFan = defineShape({
  name: 'dusty-fan',
  about: 'Headlight scatter through shifting bands of grit, widening towards the viewer.',
  params: { side: 1, mouth: 0.13, drift: 0.28, width: 0.61, phase: 0, ripple: 1, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float z = (0.9-uv.y)/1.8;
  float x = uv.x*p_side - z*p_drift;
  float radius = mix(p_mouth,p_width,clamp(z,0.0,1.0));
  float q = x/max(radius,0.01);
  float t = U*6.2831853+p_phase;
  vec2 wind = vec2(cos(t),sin(t))*p_ripple;
  vec2 dust = vec2(uv.x*p_side*2.8, z*10.0+uv.x*p_side*0.54);
  float haze = vnoise(dust+wind+PLAY*8.0);
  float cuts = vnoise(dust*vec2(1.4,3.5)+1.6*wind.yx+PLAY*3.0);
  float fringe = abs(x)-radius*(0.88+0.12*haze);
  float endZ = p_open*(0.83+0.14*haze+0.05*cuts-0.16*q*q);
  float d = max(fringe, max(-z,z-endZ));
  float hot = (1.0-smoothstep(0.08,0.74,z))*(1.0-smoothstep(0.12,1.0,abs(q)));
  vec3 body = mix(c0,c1,0.15+0.48*z+0.14*(1.0-haze));
  vec3 rgb = mix(body,c2,hot*0.92);
  if (EDGE < 0.2) {
    float split = abs(q+0.4)-0.065;
    float gap = min(split,abs(q-0.56)-0.036);
    float edge = max(d,max(0.06-gap,0.0)*smoothstep(0.25,0.8,z)-0.03);
    edge = max(edge,z-endZ+0.17*(1.0-cuts));
    return vec4(inked(rgb,edge*4.0),fillw(edge,0.12));
  }
  float density = (0.52+0.44*haze+0.22*cuts)*(1.0-smoothstep(0.06,1.0,abs(q)));
  float tail = 1.0-smoothstep(p_open*0.27,max(p_open*0.27+0.001,endZ),z);
  return vec4(rgb,fillw(d,0.18)*density*tail);
}`,
});

/** Three thin grille slats under a bevelled bonnet, seen between the lamps. */
export const dustyGrille = defineShape({
  name: 'dusty-grille',
  about: 'A dark car nose with a raised hood and three short louvres.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float top = 0.71-0.34*a.x*a.x-0.14*smoothstep(0.7,0.93,a.x);
  float d = max(a.x-0.93+0.14*uv.y*uv.y,max(uv.y-top,-uv.y-0.72+0.18*a.x));
  float rib = abs(fract((uv.y+0.38)*4.0)-0.5)-0.15;
  float grille = fillw(max(rib,max(a.x-0.39+0.08*uv.y,a.y-0.37)),0.06);
  vec3 paint = mix(c0*0.18,c1*0.47,smoothstep(0.24,0.68,uv.y));
  paint = mix(paint,c2*0.55,grille);
  paint = mix(paint,c1*0.88,stroke(uv.y-top+0.1,0.045));
  return vec4(inked(paint,d),fillw(d,0.18));
}`,
});

export const roadLamp = defineShape({
  name: 'dusty-road-lamp',
  about: 'An angled projector lens with a bright centre, side marker and horizontal glare.',
  params: { side: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x*p_side,uv.y);
  vec2 b = vec2(v.x*2.6, v.y-0.27*v.x);
  vec2 k = abs(b)-vec2(0.58,0.24);
  float d = length(max(k,0.0))+min(max(k.x,k.y),0.0)-0.18;
  vec3 light = mix(c1,c0,1.0-smoothstep(-0.24,-0.015,d));
  light = mix(light,c2,smoothstep(0.43,0.51,b.x));
  float line = abs(v.y)*9.0+abs(v.x);
  float a = fillw(d,0.18);
  if (EDGE < 0.2) return vec4(inked(light,d),a);
  float glow = halo(max(d,0.0),0.54)+0.7*halo(line,0.5);
  return vec4(mix(c1,light,a),max(a,glow*(1.0-smoothstep(0.66,1.0,length(v)))));
}`,
});
