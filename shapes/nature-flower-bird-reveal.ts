import { defineShape } from '../core/define.ts';

export const nectarBird = defineShape({
  name: 'nectar-bird',
  about: 'A long-billed bird with a fan of overlapping petal feathers and a forked tail.',
  params: { beat: 0.8, span: 1, fan: 0.18 },
  glsl: `float plume(vec2 q, vec2 a, vec2 b, float width) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v,v), 0.0, 1.0);
  return length(q - a - v*t) - width*(0.28 + 0.72*sin(2.94*t));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float tail = plume(q, vec2(-0.18,-0.12), vec2(-0.82,-0.48+p_fan), 0.076);
  float fork = plume(q, vec2(-0.18,-0.12), vec2(-0.64,-0.48-p_fan), 0.085);
  float d = min(tail, fork);
  vec3 col = mix(c1,c0,fillw(tail,0.2));
  vec2 back = vec2(-0.12,0.8)*p_span;
  back.y *= 0.76 + 0.24*p_beat;
  float farWing = plume(q,vec2(0.04,0.0),back,0.115);
  col = mix(col,c1,fillw(farWing,0.25));
  d = min(d,farWing);
  vec2 body = q - vec2(-0.02,-0.05);
  body = vec2(dot(body,vec2(0.89,0.456)),dot(body,vec2(-0.456,0.89)));
  float chest = (length(body/vec2(0.393,0.232))-1.0)*0.232;
  float head = length(q-vec2(0.294,0.134))-0.188;
  float breast = min(chest,head) - 0.036*pow(max(0.0,1.0-abs(head-chest)*6.9),2.0);
  vec2 bill = q-vec2(0.401,0.116);
  float beak = max(abs(bill.y + 0.36*bill.x + 0.075*bill.x*bill.x) - max(max(0.016,0.53*PIXEL),0.059-0.096*bill.x),abs(bill.x-0.227)-0.227);
  col = mix(col,mix(c1,c0,0.54),fillw(beak,0.08));
  d = min(d,beak);
  vec3 coat = mix(c0,c2,fillw(length(q-vec2(0.33,-0.312))-0.39,0.38));
  coat = mix(coat,c1,fillw(length((q-vec2(0.325,0.16))*vec2(0.6,1.0))-0.078,0.1));
  coat = mix(coat,c2,fillw(length(q-vec2(0.34,0.163))-max(0.055,PIXEL*1.15),0.08));
  coat = mix(coat,c1,fillw(length(q-vec2(0.35,0.16))-max(0.033,PIXEL*0.6),0.04));
  coat = mix(coat,c2,fillw(length(q-vec2(0.357,0.177))-0.012,0.025));
  col = mix(col,coat,fillw(breast,0.45));
  d = min(d,breast);
  for(int i=0; i<5; i++) {
    float f = float(i)*0.25;
    float a = 1.95 + f*1.18 + (1.0-p_beat)*0.59;
    vec2 root = vec2(-0.015,-0.048);
    vec2 tip = root + vec2(cos(a),sin(a))*(0.88-0.32*f*f)*p_span;
    float petal = plume(q,root,tip,0.119-0.021*f);
    float vein = plume(q,root,mix(root,tip,0.88),0.016);
    vec3 feather = mix(c0,c1,0.15+0.7*f);
    feather = mix(feather,c2,0.8*fillw(vein,0.045)+0.18*smoothstep(0.32,0.68,length(q)));
    col = mix(col,mix(c1,feather,fillw(petal+0.013,0.09)),fillw(petal,0.17));
    d = min(d,petal);
  }
  return vec4(inked(col,2.8*d),fillw(d,0.32));
}`,
});

export const nectarBloom = defineShape({
  name: 'nectar-bloom',
  about: 'Radial scalloped petals around a pollen disc, with a curved stem and two leaves.',
  params: { petals: 6, radius: 0.46, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0,0.235);
  float stem = max(abs(q.x+0.22*q.y+0.25*q.y*q.y)-0.032,abs(q.y+0.525)-0.53);
  vec2 a = q-vec2(-0.175,-0.713);
  vec2 b = q-vec2(0.255,-0.58);
  float leafL = (length(vec2(a.x-a.y*0.32,a.y+a.x*0.68)*vec2(3.0,8.2))-1.0)*0.13;
  float leafR = (length(vec2(b.x+b.y*0.32,b.y-b.x*0.72)*vec2(3.1,8.7))-1.0)*0.13;
  float plant = min(stem,min(leafL,leafR));
  vec3 col = mix(c1,c0,0.68*fillw(min(max(leafL,a.y+a.x*0.68),max(leafR,b.y-b.x*0.72)),0.14));
  float r = length(q);
  float sector = 6.2831853/p_petals;
  float ang = mod(atan(q.y,q.x)+p_turn+0.5*sector,sector)-0.5*sector;
  vec2 petal = vec2(r*cos(ang),r*sin(ang))/p_radius;
  float edge = (length((petal-vec2(0.535,0.0))*vec2(2.15,p_petals*0.505))-1.0)*0.16;
  vec3 color = mix(c1,c0,smoothstep(0.16,0.74,petal.x));
  color = mix(color,c2,0.7*fillw(abs(petal.y)*p_radius+0.052*petal.x-0.038,0.06));
  color = mix(color,c2,fillw(r-p_radius*0.32,0.16));
  color = mix(color,c1,fillw(r-p_radius*0.14,0.065));
  col = mix(col,color,fillw(edge,0.23));
  float d = min(plant,edge);
  return vec4(inked(col,d*2.6),fillw(d,0.26));
}`,
});

export const liftingVeil = defineShape({
  name: 'lifting-nectar-veil',
  about: 'A low bank of layered fog with drifting folds and a breaking lower edge.',
  params: { phase: 0, roughness: 0.18, drift: 1, clear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 s = uv*vec2(2.25,4.1) + vec2(p_phase-U*p_drift,U*0.51);
  float n = fbm(s);
  float eddy = vnoise(s*2.45+vec2(U*0.7,1.5));
  vec2 q = uv;
  q.y += 0.12*sin(5.6*uv.x+p_phase+U*1.9) + p_roughness*(n-0.5);
  float dist = length(q*vec2(0.91,1.12))-0.69 + p_roughness*(0.56-n-0.36*eddy);
  float d = dist + p_clear*(0.63 + 0.48*eddy + 0.22*n);
  float ridge = q.y*0.52 + 0.48*n + 0.28*eddy;
  vec3 fog = mix(c2,c1,smoothstep(0.04,0.52,ridge));
  fog = mix(fog,c0,0.22+0.68*smoothstep(0.34,0.85,ridge));
  float cover = fill(d);
  if (EDGE>0.2) cover = (1.0-smoothstep(-0.37,0.14,d))*(0.58+0.4*n);
  return vec4(fog,cover);
}`,
});
