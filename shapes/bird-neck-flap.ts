import { defineShape } from '../core/index.ts';

// The origin is the hinge just under the bill. All pieces shrink about it together.
export const birdNeckFlap = defineShape({
  name: 'bird-neck-flap',
  about: 'A crested bird in profile with a pair of flexible, pendant throat lobes.',
  params: { piece: 0, nod: 0, swing: 0, curl: 0, reach: 0.7, breadth: 0.18, crest: 1, bill: 1 },
  glsl: `float oval(vec2 v, vec2 r) {
  return (length(v / r) - 1.0) * min(r.x, r.y);
}
float plume(vec2 v, vec2 a, vec2 b, float r) {
  vec2 axis = b - a;
  float t = clamp(dot(v-a, axis) / dot(axis, axis), 0.0, 1.0);
  return length(v - a - axis*t) - r*(1.0-t*t*0.93);
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_nod * 0.48, p_nod);
  float d;
  vec3 paint = c0;
  if (p_piece < 0.5) {
    // Three rounded comb tips lean back as the head rises.
    vec2 v = (q-vec2(-0.23,0.49)) / vec2(1.0,p_crest);
    v.x += v.y * (0.24 + p_nod);
    d = oval(v-vec2(0.0,0.06),vec2(0.32,0.14));
    d = min(d,oval(v-vec2(-0.22,0.145),vec2(0.115,0.155)));
    d = min(d,oval(v-vec2(-0.01,0.185),vec2(0.132,0.213)));
    d = min(d,oval(v-vec2(0.19,0.115),vec2(0.108,0.175)));
    paint = mix(c1,c0,smoothstep(0.02,0.24,v.y));
    paint = mix(paint,c2,0.55*fillw(oval(v-vec2(0.023,0.312),vec2(0.036,0.045)),0.06));
  } else if (p_piece < 1.5) {
    // Scalloped hackles splay out from the cheek, with a contrasting inner bib.
    vec2 v = q;
    v.x += 0.47 * max(0.0,-q.y);
    d = oval(v-vec2(-0.26,0.225),vec2(0.416,0.39));
    d = min(d,plume(v,vec2(-0.37,0.13),vec2(-0.67,-0.31),0.255));
    d = min(d,plume(v,vec2(-0.33,0.04),vec2(-0.45,-0.56),0.26));
    d = min(d,plume(v,vec2(-0.24,0.03),vec2(-0.21,-0.58),0.24));
    d = min(d,plume(v,vec2(-0.16,0.08),vec2(-0.04,-0.41),0.17));
    float bib = oval(v-vec2(-0.175,0.27),vec2(0.355,0.345));
    bib = min(bib,plume(v,vec2(-0.22,0.16),vec2(-0.405,-0.257),0.175));
    bib = min(bib,plume(v,vec2(-0.16,0.21),vec2(-0.17,-0.265),0.17));
    paint = mix(c1,c0,fillw(bib,0.25));
    paint = mix(paint,c2,0.8*fillw(oval(v-vec2(-0.15,0.295),vec2(0.225,0.208)),0.2));
  } else if (p_piece < 3.5) {
    // Bend the centreline progressively: the root holds while the tip lags.
    float rear = 1.0-step(2.5,p_piece);
    float h = p_reach * (1.0-0.24*rear);
    float t = clamp((0.103-q.y)/h,0.0,1.0);
    float free = smoothstep(0.035,0.97,t);
    float bend = p_swing*free + p_curl*free*(1.0-free)*2.15;
    float x = q.x - (-0.018 + 0.137*t - rear*(0.07+0.146*t) + bend);
    float w = p_breadth*(0.78+0.41*t)*(1.0-0.14*rear);
    vec2 v = vec2(x, q.y-0.103+h*0.5);
    d = oval(v,vec2(w,h*0.5));
    float fold = x/w + 0.42*sin(t*4.0) - 0.04;
    paint = mix(c1,c0,smoothstep(-0.51,-0.34,fold));
    paint = mix(paint,c2,0.72*fillw(oval(v-vec2(w*0.49,-h*0.08),vec2(w*0.145,h*0.215)),0.075));
  } else if (p_piece < 4.5) {
    vec2 v = (q - vec2(0.015,0.142)) / vec2(p_bill,1.0);
    float top = 0.154 - 0.8*(v.x-0.015)*(v.x-0.015);
    float bottom = -0.148 + 0.24*v.x;
    d = max(max(v.y-top,bottom-v.y),-v.x-0.052);
    float seam = v.y+0.041+0.046*v.x;
    paint = mix(c1,c0,smoothstep(-0.01,0.01,seam));
    paint = mix(paint,c2,fillw(abs(seam)-0.012,0.06));
    paint = mix(paint,c2,fillw(oval(v-vec2(0.089,0.068),vec2(0.039,0.019)),0.05));
  } else {
    vec2 v = q - vec2(-0.15,0.303);
    d = length(v)-0.101;
    paint = mix(c0,0.18*c1,fillw(length(v-vec2(0.021,-0.004))-0.069,0.09));
    paint = mix(paint,c2,fillw(length(v-vec2(0.039,0.025))-0.023,0.04));
  }
  return vec4(inked(paint,d*1.55),fillw(d,0.28));
}`,
});
