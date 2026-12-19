import { defineShape } from '../core/define.ts';

// All three passes use the same coordinates in the cloth, including the shadow.
export const sailCast = defineShape({
  name: 'sail-cast',
  about: 'A square sail under a slanted yard, with a swimming seal projected across its folds.',
  params: { layer: 0, billow: 0.06, phase: 0, panels: 5, hem: 0.06, magnitude: 1, shift: 0, lift: 0, kick: 0, tone: 0.1 },
  glsl: `float sailLine(vec2 q, vec2 a, vec2 b, float r, float s) {
  vec2 v = b-a;
  float t = clamp(dot(q-a,v)/dot(v,v),0.0,1.0);
  return length(q-a-v*t)-mix(r,s,t);
}
float sailJoin(float a, float b, float w) {
  float h = max(w-abs(a-b),0.0)/w;
  return min(a,b)-0.25*w*h*h;
}
float sailOval(vec2 p, vec2 r) {
  return (length(p/r)-1.0)*min(r.x,r.y);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y-0.085*uv.x);
  float drop = clamp((0.68-q.y)/1.42,0.0,1.0);
  float arch = 4.0*drop*(1.0-drop);
  float wind = p_billow*sin(p_phase+4.8*drop);
  q.x -= arch*(0.085+wind);
  float span = 0.79-0.084*arch+0.036*drop;
  float edge = q.x/span;
  float fold = sin(3.141593*p_panels*edge+1.8*drop+p_phase);
  float tuck = (1.0-edge*edge)*(0.112+0.47*wind);
  float wave = sin(6.2*edge+1.4*drop+p_phase);
  float foot = -0.752+tuck+0.26*p_billow*wave;
  float top = 0.663-0.042*(1.0-edge*edge);
  float d = max(abs(q.x)-span,max(q.y-top,foot-q.y));
  if (p_layer < 0.5) {
    float seam = abs(fract(0.5*(edge+1.0)*p_panels+0.5)-0.5)*1.5/p_panels;
    float shade = clamp(0.55+0.16*fold+0.17*edge-0.26*drop+0.19*arch,0.0,1.0);
    vec3 cloth = mix(c0,c2,shade);
    cloth = mix(cloth,c1,0.39*fillw(seam-0.008,0.045));
    float corner = span-abs(q.x)+min(top-q.y,q.y-foot);
    float border = fillw(min(-d-p_hem,corner-2.9*p_hem),0.09);
    cloth = mix(cloth,c1*(0.69+0.28*shade),border);
    cloth = mix(cloth,c2,stroke(d+p_hem*1.38,0.013));
    return vec4(inked(cloth,d*2.8),fillw(d,0.2));
  }
  if (p_layer < 1.5) {
    vec2 a = vec2(uv.x,uv.y-0.085*uv.x);
    float spar = sailLine(a,vec2(-0.881,0.699),vec2(0.881,0.699),0.028,0.024);
    float mast = sailLine(uv,vec2(0.0,0.64),vec2(0.0,0.934),0.037,0.029);
    mast = min(mast,sailLine(uv,vec2(0.0,-0.91),vec2(0.0,foot+0.014),0.036,0.036));
    float rope = sailLine(vec2(abs(a.x),a.y),vec2(0.0,0.92),vec2(0.777,0.698),0.01,0.012);
    float loopX = clamp(floor(a.x/0.25+0.5),-3.0,3.0)*0.25;
    float loopY = 0.638+0.06*loopX*loopX;
    float tie = sailLine(a,vec2(loopX,loopY-0.022),vec2(loopX,0.729),0.015,0.016);
    float lines = min(min(spar,mast),min(rope,tie));
    vec3 timber = mix(c1,c0,0.32+0.36*smoothstep(0.68,0.72,a.y));
    vec3 cord = mix(timber*0.68,c2,fillw(min(rope,tie),0.06));
    return vec4(inked(cord,lines*6.0),fillw(lines,0.1));
  }
  vec2 p = (q-vec2(p_shift,-0.058+p_lift))/p_magnitude;
  p.y -= 0.38*tuck + p_billow*0.17*wave;
  // Taper from the breast to the hips, then split the paired hind flippers.
  float body = sailOval(p-vec2(0.025,-0.103),vec2(0.338,0.166));
  body = sailJoin(body,sailLine(p,vec2(-0.084,-0.122),vec2(-0.412,-0.046),0.125,0.045),0.085);
  vec2 heel = vec2(-0.397,-0.051);
  vec2 tip = vec2(-0.554,0.07+p_kick);
  float rear = sailLine(p,heel,tip,0.041,0.063);
  rear = min(rear,sailLine(p,heel,vec2(-0.578,-0.089+p_kick),0.048,0.054));
  body = sailJoin(body,rear,0.042);
  float neck = sailLine(p,vec2(0.174,-0.081),vec2(0.29,0.163),0.165,0.114);
  body = sailJoin(body,neck,0.108);
  float head = sailOval(p-vec2(0.318,0.207),vec2(0.148,0.142));
  float snout = sailLine(p,vec2(0.397,0.209),vec2(0.475,0.232),0.099,0.077);
  snout = min(snout,length(p-vec2(0.528,0.274))-0.036);
  body = sailJoin(body,sailJoin(head,snout,0.037),0.052);
  vec2 paddle = vec2(-0.019+p_kick,-0.388);
  float fin = sailLine(p,vec2(0.154,-0.144),paddle,0.094,0.057);
  body = sailJoin(body,fin,0.042);
  float eye = length(p-vec2(0.363,0.251))-0.02;
  float whisker = sailLine(p,vec2(0.471,0.212),vec2(0.594,0.106),0.013,0.006);
  whisker = min(whisker,sailLine(p,vec2(0.477,0.219),vec2(0.629,0.168),0.011,0.006));
  body = max(min(body,whisker),-eye);
  float silhouette = max(d,body*p_magnitude);
  vec3 umbra = mix(c0,c1,0.4+0.24*fold)*p_tone;
  umbra = mix(umbra,c2*p_tone,0.35*smoothstep(-0.052,0.0,body));
  return vec4(inked(umbra,silhouette*3.0),fillw(silhouette,0.25));
}`,
});
