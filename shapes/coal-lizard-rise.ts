import { defineShape } from '../core/define.ts';

// All joints are in the animal's own plane. The cut across the hearth stays horizontal as it turns.
export const coalNewt = defineShape({
  name: 'coal-newt',
  about: 'A spotted fire newt with a tapering tail and four reaching feet.',
  params: { turn: 0.7, stride: 0, curl: 0.3, floorY: -1, spots: 1 },
  glsl: `float newtBone(vec2 p, vec2 a, vec2 b, float r1, float r2) {
  vec2 v = b - a;
  float f = clamp(dot(p-a,v) / max(dot(v,v),0.0001),0.0,1.0);
  return length(p-a-v*f)-mix(r1,r2,f);
}
float newtOval(vec2 p, vec2 r) {
  return (length(p/r)-1.0)*min(r.x,r.y);
}
float newtFoot(vec2 q, float front, float side) {
  vec2 v = vec2(q.x,q.y*side);
  float swing = front*side*p_stride;
  vec2 root = vec2(0.04+0.225*front,0.065+side*0.046*front);
  vec2 knee = root+vec2(-0.10*front+0.065*swing,0.165);
  vec2 pad = knee+vec2(front*0.155+0.07*swing,0.102+0.03*swing);
  float d = min(newtBone(v,root,knee,0.068,0.047),newtBone(v,knee,pad,0.048,0.031));
  for(int i=0;i<3;i++) {
    float a = 0.85 + (float(i)-1.0)*0.87;
    vec2 tip = pad + vec2(front*cos(a),sin(a)) * 0.102;
    d = min(d,newtBone(v,pad,tip,0.026,0.019));
    d = min(d,length(v-tip)-0.029);
  }
  return d;
}
vec4 shape(vec2 uv) {
  float cs = cos(p_turn), sn = sin(p_turn);
  vec2 q = vec2(dot(uv,vec2(cs,sn)),dot(uv,vec2(-sn,cs)));
  float spine = 0.066*sin(6.2*q.x+0.35*p_stride);
  vec2 b = vec2(q.x,q.y-spine);
  float body = newtOval(b-vec2(0.04,0.0),vec2(0.38,0.156));
  float neck = newtBone(q,vec2(0.23,0.065),vec2(0.51,0.09),0.112,0.101);
  vec2 h = q-vec2(0.565,0.093);
  h.y -= 0.11*h.x;
  float head = newtOval(h,vec2(0.218,0.164-0.16*h.x));
  vec2 eye = vec2(h.x-0.026,abs(h.y)-0.114);
  head = min(head,length(eye)-0.066);
  float legs = min(min(newtFoot(q,1.0,1.0),newtFoot(q,1.0,-1.0)),
                   min(newtFoot(q,-1.0,1.0),newtFoot(q,-1.0,-1.0)));
  float tail = 1.0;
  vec2 last = vec2(-0.19,-0.06);
  for(int j=1;j<=8;j++) {
    float t = float(j)*0.125;
    vec2 next = vec2(-0.19-0.66*sin(1.93*t),-0.06+p_curl*(1.0-cos(4.65*t))*0.5-0.19*t);
    tail = min(tail,newtBone(q,last,next,0.13-0.116*(t-0.125),0.13-0.116*t));
    last = next;
  }
  float skin = min(min(body,neck),min(tail,head));
  float d = max(min(skin,legs),p_floorY-uv.y);
  vec3 paint = mix(c1*0.42,c0,smoothstep(-0.13,0.018,skin));
  paint = mix(paint,c0*0.76,fillw(legs,0.07)*(1.0-fillw(skin,0.08)));
  float m = floor((q.x+0.3)*7.0);
  vec2 dots = vec2((fract((q.x+0.3)*7.0)-0.5)/7.0,abs(b.y)-0.066);
  float spot = length(dots)-p_spots*(0.031+0.012*sin(m*4.0));
  paint = mix(paint,c2,fillw(spot,0.04)*fillw(body+0.014,0.05));
  float band = 0.054+0.018*sin(33.0*q.x+6.0*q.y);
  paint = mix(paint,mix(c0,c2,0.68),fillw(tail+band,0.033)*(1.0-fillw(body,0.08)));
  paint = mix(paint,c1*0.23,fillw(length(eye)-0.059,0.04));
  paint = mix(paint,c2,fillw(length(eye)-0.045,0.04));
  paint = mix(paint,c1*0.13,fillw(newtOval(eye,vec2(0.013,0.035)),0.02));
  paint = mix(paint,c1*0.22,fillw(length(vec2(h.x-0.149,abs(h.y)-0.048))-0.015,0.02));
  return vec4(inked(paint,d*3.7),fillw(d,0.095));
}`,
});

export const clinkerBank = defineShape({
  name: 'clinker-bank',
  about: 'Staggered facets of charcoal with hot seams and cooling crusts.',
  params: { heat: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv*vec2(4.15,1.52);
  p.y += 0.17*sin(3.2*p.x+p_phase)+0.12*sin(5.1*p.x);
  float row = floor(p.y);
  p.x += 0.45*row+0.24*sin(row*2.0+p_phase);
  vec2 cell = floor(p);
  float n = hash21(cell+vec2(p_phase,4.1));
  vec2 f = fract(p)-0.5;
  f.x += 0.19*(n-0.5)*f.y;
  float rock = max(max(abs(f.x),abs(f.y)),0.72*abs(f.x)+0.63*abs(f.y))-0.46;
  float edge = length(uv*vec2(1.08,1.22))-0.94+0.16*(n-0.5);
  float d = max(edge,rock*0.24-0.036);
  float heat = p_heat*(0.71+0.28*sin(6.0*n+T*5.0));
  float face = smoothstep(-0.17,-0.12,f.y+f.x*(n-0.5));
  vec3 col = mix(c1*(0.21+0.46*face),c0,heat*(0.28*n+0.69*smoothstep(-0.24,0.01,rock+0.16*f.y)));
  col = mix(col,c2,heat*smoothstep(-0.044,0.036,rock));
  return vec4(inked(col,d*3.2),fillw(d,0.085));
}`,
});

export const wick = defineShape({
  name: 'coal-newt-wick',
  about: 'Forked, curling tongues with a hot inner lick.',
  params: { phase: 0, sway: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = (uv.y+0.84)*0.57;
  float t = T*7.0*p_sway+p_phase;
  float x = uv.x - (0.24*sin(6.0*y-t)+0.11*sin(12.0*y-1.7*t))*y;
  float w = sqrt(max(0.0,y))*pow(max(0.0,1.0-y),1.24);
  float d = max(abs(x)-w*(1.7+0.34*sin(11.0*y-t)),max(-y,y-0.98));
  float fork = length(vec2((x+0.43-0.23*sin(4.0*y))*0.74,y-0.35))-0.17;
  d = min(d,fork);
  vec3 col = mix(c1,c0,smoothstep(0.0,0.24,-d));
  col = mix(col,c2,fillw(d+0.21+0.36*y,0.14));
  return vec4(inked(col,d*1.9),fillw(d,0.38));
}`,
});
