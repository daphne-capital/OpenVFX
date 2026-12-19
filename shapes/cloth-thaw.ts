import { defineShape } from '../core/define.ts';

// All three surfaces share the same biased cut and the wave travelling down the weave.
const cut = `
float foldAt(float x, float v) {
  return sin(8.4*x + p_phase + 1.3*v) + 0.38*sin(15.3*x - p_phase - v);
}
float edgeAt(float x, float v) {
  return 1.42 - 0.14*x - 0.10*(1.0-x*x) - p_len*v
    + p_bend*v*(0.65*foldAt(x,v) + 0.35*x);
}
`;
const clothParams = { span: 1.2, len: 1.9, phase: 0, bend: 0.12, roll: 0.4, turn: 0 };

export const thawWeave = defineShape({
  name: 'thaw-weave', about: 'A bias-cut hanging cloth with fluted folds, bound edges and woven border stripes.',
  params: clothParams,
  glsl: `${cut}
vec4 shape(vec2 uv) {
  vec2 p = uv * 2.0;
  float x = p.x / p_span;
  float v = clamp((edgeAt(x,0.0)-p.y)/p_len,0.0,1.0);
  x -= p_bend*v*(0.51*sin(v*4.0+p_phase)+0.35*x)/p_span;
  float top = edgeAt(x,0.0)-p.y;
  float hem = p.y-edgeAt(x,1.0);
  float side = (1.0-abs(x))*p_span;
  float d = -min(side,min(top,hem));
  float pleat = foldAt(x,v);
  float light = smoothstep(-1.2,1.3,pleat+0.22*x);
  vec3 dye = mix(c1,c0,0.16 + 0.82*light);
  dye = mix(dye,c2,0.32*smoothstep(0.7,1.28,pleat));
  float stripe = max(fillw(abs(side-0.135)-0.05,0.08),fillw(abs(top-0.16)-0.048,0.08));
  stripe = max(stripe,fillw(abs(hem-0.17)-0.06,0.1)*smoothstep(0.65,0.95,p_turn));
  dye = mix(dye,mix(c0,c2,0.58+0.37*light),stripe);
  float stitch = step(0.4,fract(11.0*(p.x+top*0.18)));
  dye = mix(dye,c2,0.68*stitch*fillw(abs(top-0.053)-0.014,0.04));
  float thread = sin(112.0*x)*sin(109.0*top);
  dye *= 0.97+0.03*thread;
  dye = mix(dye,c1,0.65*(1.0-smoothstep(p_roll,p_roll+0.13,hem))*(1.0-p_turn));
  return vec4(inked(dye,d*1.5),fillw(d,0.19));
}`,
});

export const thawRoll = defineShape({
  name: 'thaw-roll', about: 'A rolled hem with a rotating spiral on the exposed cut end.',
  params: clothParams,
  glsl: `${cut}
vec4 shape(vec2 uv) {
  vec2 p = uv * 2.0;
  float r = max(0.001,p_roll);
  float x = clamp(p.x/p_span,-1.0,1.0);
  float y = p.y-edgeAt(x,1.0);
  vec2 ends = vec2(max(0.0,abs(p.x)-p_span)*1.85,y);
  float d = length(ends)-r;
  float t = clamp(y/r,-1.0,1.0);
  float lit = 0.5+0.5*cos((t-0.26)*2.85);
  vec3 dye = mix(c1,c0,lit);
  float seam = sin(asin(t)+p_turn*10.8+0.28*x);
  dye = mix(dye,c2,0.78*fillw(abs(seam)-0.15,0.1));
  dye = mix(dye,c2,0.68*fillw(abs(abs(p.x)-p_span+0.135)-0.05,0.1));
  dye = mix(dye,c2,0.44*smoothstep(0.72,0.98,t));
  vec2 q = vec2((p.x-p_span)*1.85,y)/r;
  float radius = length(q);
  float theta = atan(q.y,q.x+0.0001);
  float spiral = abs(fract(2.0*radius-theta*0.159155-p_turn*1.72)-0.5);
  vec3 endDye = mix(c1,c2,0.85*smoothstep(0.06,0.26,spiral));
  endDye = mix(c1,endDye,smoothstep(0.06,0.23,radius));
  dye = mix(dye,endDye,fillw((radius-0.96)*r,0.1));
  return vec4(inked(dye,d*1.6),fillw(d,0.14));
}`,
});

export const thawRime = defineShape({
  name: 'thaw-rime', about: 'A broken shell of frost tapering into irregular faceted icicles.',
  params: { ...clothParams, frost: 1 },
  glsl: `${cut}
vec4 shape(vec2 uv) {
  vec2 p = uv*2.0;
  float x = p.x/p_span;
  float y = p.y-edgeAt(x,1.0)+p_roll*0.82;
  float cell = 5.5*x+0.31*p_phase;
  float i = floor(cell);
  float a = hash21(vec2(i,p_phase));
  float f = fract(cell)-0.5;
  float peak = 1.0-2.0*abs(f);
  float depth = (0.09+0.36*a)*pow(peak,2.8);
  float strength = p_frost*clamp((1.0-p_turn)*1.65-0.38*(x+1.0),0.0,1.0);
  float d = max((abs(x)-0.97)*p_span,max(-y-strength*depth,y-strength*(0.085+0.105*peak)));
  vec3 col = mix(c0,c1,smoothstep(-0.45,0.22,f));
  col = mix(col,c2,0.82*step(0.08,f)*step(f,0.23));
  return vec4(col,fillw(d,0.06)*smoothstep(0.0,0.075,strength));
}`,
});
