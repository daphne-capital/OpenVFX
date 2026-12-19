import { defineShape } from '../core/define.ts';

const wall = `
float lightEdge(vec2 q) {
  vec2 r = vec2(q.x, max(0.0, q.y - 0.02) * 1.22);
  return max(max(length(r) - 0.955, -q.y - 0.53),max(abs(q.x),abs(q.y))-p_reveal);
}
float rod(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a,v) / max(dot(v,v),0.00001),0.0,1.0));
}
`;

export const kitchenLight = defineShape({
  name: 'pot-rack-light', about: 'An arch of lamplight on the plaster behind the pans.', params: { reveal: 1.1 },
  glsl: wall + `vec4 shape(vec2 uv) {
    float d = lightEdge(uv);
    float light = 1.0 - smoothstep(0.24,1.12,length(uv * vec2(0.93,1.2) + vec2(0.28,-0.13)));
    vec3 plaster = mix(c2,c0,0.37 + 0.56 * light);
    plaster = mix(plaster,c1,0.38 * smoothstep(-0.19,0.0,d));
    float sill = max(-0.49 - uv.y,uv.y + 0.425);
    plaster = mix(plaster,c1,0.62 * fillw(sill,0.06));
    return vec4(inked(plaster,2.7*d),fillw(d,0.45));
  }`,
});

const rackParams = { reveal: 1.1, breadth: 1, drop: 0.32, swing: 0.04, phase: 0 };
const rack = wall + `
// Each point belongs to the nearest hook; the cords pivot at the hook, not the rim.
vec4 hanging(vec2 q) {
  float i = clamp(floor(q.x / 0.56 + 0.5),-1.0,1.0);
  float x = q.x - i * 0.56;
  float y = q.y - 0.48;
  float tilt = p_swing * sin(p_phase + 2.32 * i);
  float h = p_drop + 0.061 * i - 0.052 * abs(i);
  float w = (0.202 - 0.026 * abs(i) - 0.012 * i) * p_breadth;
  return vec4(x + tilt * y, y - tilt * x + h, w, h);
}
float potBody(vec2 p, float w) {
  float depth = 1.19 * w + 0.121;
  float curve = p.y + 0.038 * (1.0 - min(1.0,p.x*p.x/(w*w)));
  vec2 box = vec2(abs(p.x) - w + 0.054 * (-p.y), abs(curve + depth * 0.5) - depth * 0.5);
  float r = mix(0.11,0.018,smoothstep(-0.18,-0.07,curve));
  return length(max(box+r,vec2(0.0))) + min(max(box.x,box.y)+r,0.0) - r;
}
`;

export const copperRack = defineShape({
  name: 'hanging-cookware', about: 'Three round-bellied pots on wire bails with rolled lips and reflected light.',
  params: rackParams,
  glsl: rack + `vec4 shape(vec2 uv) {
    vec4 pos = hanging(uv);
    vec2 p = pos.xy;
    float w = pos.z;
    float wire = max(0.016,PIXEL * 0.58);
    float rail = rod(uv,vec2(-0.72,0.55),vec2(0.72,0.55)) - 0.032;
    rail = min(rail,length(vec2(abs(uv.x)-0.72,uv.y-0.55))-0.049);
    float hook = abs(length(vec2(uv.x - 0.56 * clamp(floor(uv.x / 0.56 + 0.5),-1.0,1.0),uv.y-0.523))-0.05)-wire;
    vec2 a = vec2(abs(p.x),p.y);
    float bail = rod(a,vec2(0.0,pos.w),vec2(w*0.94,-0.064))-wire;
    float metal = min(min(rail,hook),bail);
    float bowl = potBody(p,w);
    float lip = length(p / vec2(w+0.012,0.047)) - 1.0;
    float rolled = abs(lip)*0.047 - 0.013;
    float d = max(min(metal,min(bowl,lip*0.047-0.013)),max(abs(uv.x),abs(uv.y))-p_reveal);
    float t = p.x / w;
    float shade = smoothstep(0.02,0.93,t) + 0.36 * smoothstep(0.16,0.43,-p.y);
    vec3 copper = mix(c0,c1,clamp(shade,0.0,0.93));
    float sheen = 1.0-smoothstep(0.065,0.25,abs(t+0.52-p.y*0.38));
    copper = mix(copper,c2,0.62 * sheen * smoothstep(0.06,0.15,-p.y));
    copper = mix(copper,c1,fillw(lip*0.047,0.045));
    copper = mix(copper,mix(c0,c2,0.7),fillw(rolled,0.03));
    float stud = length(a - vec2(w*0.83,-0.086)) - 0.019;
    copper = mix(copper,c2,fillw(stud,0.03));
    vec3 iron = mix(c1*0.37,c2,0.72 * smoothstep(0.55,0.57,uv.y));
    vec3 paint = mix(iron,copper,fillw(min(bowl,lip*0.047-0.013),0.09));
    return vec4(inked(paint,4.0*d),fillw(d,0.09));
  }`,
});

export const prowlingShade = defineShape({
  name: 'cat-on-cookware', about: 'A projected cat in profile with flexing hocks, pricked ears and a hooked tail.',
  params: { ...rackParams, cat: 1, travel: 0, gait: 0, tail: 1, side: 1 },
  glsl: rack + `
  float oval(vec2 p, vec2 halfSize) {
    return (length(p/halfSize) - 1.0) * min(halfSize.x,halfSize.y);
  }
  float paw(vec2 p, float stride, float hip) {
    float stepX = sin(stride);
    float lift = max(0.0,cos(stride));
    vec2 foot = vec2(0.108 * stepX, -0.266 + 0.074 * lift);
    vec2 knee = 0.53 * foot + vec2(hip * (0.046 + 0.034 * lift),0.001);
    float leg = rod(p,vec2(0.0,0.012),knee) - mix(0.046,0.031,smoothstep(0.0,0.14,-p.y));
    leg = min(leg,rod(p,knee,foot)-0.029);
    return min(leg,oval(p-foot-vec2(0.021,0.0),vec2(0.052,0.028)));
  }
  float feline(vec2 p) {
    float bounce = 0.012 * sin(2.0*p_gait);
    vec2 q = p - vec2(0.0,bounce);
    float d = oval(q,vec2(0.254,0.115));
    d = min(d,oval(q-vec2(-0.162,0.005),vec2(0.116,0.133)));
    d = min(d,rod(q,vec2(0.155,0.0),vec2(0.259,0.085))-0.092);
    vec2 h = q - vec2(0.287,0.119);
    d = min(d,oval(h,vec2(0.105,0.101)));
    d = min(d,oval(h-vec2(0.08,-0.021),vec2(0.059,0.044)));
    float ear = max(abs(h.x+0.054+0.24*h.y)-0.057+0.294*h.y,h.y-0.18);
    float nearEar = max(abs(h.x-0.033-0.23*h.y)-0.059+0.29*h.y,h.y-0.193);
    d = min(d,max(min(ear,nearEar),0.025-h.y));
    vec2 rear = p + vec2(0.165,0.02);
    vec2 front = p + vec2(-0.174,0.02);
    d = min(d,paw(rear,p_gait,-1.0));
    d = min(d,paw(rear,p_gait+3.14159,-1.0));
    d = min(d,paw(front,p_gait+1.85,0.72));
    d = min(d,paw(front,p_gait+4.99159,0.72));
    vec2 last = vec2(-0.22,0.065);
    float curl = 0.047 * sin(p_gait*0.52);
    for (int i=1; i<=8; i++) {
      float s = float(i)*0.125;
      float v = 1.0-s;
      vec2 nextPt = vec2(-0.22,0.065) + vec2(-0.64*v*v*s-0.30*v*s*s-0.34*s*s*s+curl*s*s,
        p_tail*(0.16*v*v*s+1.48*v*s*s+0.235*s*s*s));
      d = min(d,rod(q,last,nextPt)-mix(0.04,0.025,s));
      last = nextPt;
    }
    return d;
  }
  vec4 shape(vec2 uv) {
    vec4 pan = hanging(uv);
    float onPot = 1.0 - smoothstep(-0.045,0.018,potBody(pan.xy,pan.z));
    vec2 q = vec2(uv.x*p_side-p_travel,uv.y+0.404);
    q.y += onPot * (0.022-0.032*pow(abs(pan.x/pan.z),2.0));
    q.x += onPot * pan.x*0.078*p_side;
    q = q/p_cat - vec2(0.0,0.31);
    float d = max(feline(q)*p_cat,lightEdge(uv));
    vec3 shade = mix(c0,c1,0.12+0.13*onPot) * (0.17+0.12*onPot);
    shade = mix(shade,c2,0.17*smoothstep(-0.026,0.008,d));
    return vec4(inked(shade,4.0*d),fillw(d,0.14)*(1.0-0.12*EDGE));
  }`,
});
