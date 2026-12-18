import { defineShape } from '../core/define.ts';

export const tideBed = defineShape({
  name: 'tide-bed',
  about: 'A turned bedstead with a pillow, a folded quilt and an inset crescent.',
  params: { fold: -0.22 },
  glsl: `float roundPanel(vec2 q, vec2 halfSpan, float r) {
  vec2 a = abs(q) - halfSpan + r;
  return length(max(a, vec2(0.0))) + min(max(a.x, a.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.58);
  float rail = roundPanel(q - vec2(0.0,-0.19), vec2(0.86,0.064),0.028);
  float left = roundPanel(q - vec2(-0.835,0.032),vec2(0.051,0.395),0.037);
  float right = roundPanel(q - vec2(0.835,-0.095),vec2(0.051,0.268),0.037);
  float knobs = min(length(q-vec2(-0.835,0.445)),length(q-vec2(0.835,0.201)))-0.078;
  float d = min(min(left,right),min(rail,knobs));
  vec3 col = mix(c1,c0,0.28 + 0.45 * smoothstep(-0.24,-0.13,q.y));
  col = mix(col,c2,fillw(knobs+0.022,0.05));
  float mattress = roundPanel(q-vec2(0.0,-0.048),vec2(0.80,0.097),0.067);
  vec2 p = q-vec2(-0.542,0.139);
  p.y += 0.22*p.x;
  float pillow = roundPanel(p,vec2(0.248,0.102),0.087);
  float sheets = min(mattress,pillow);
  col = mix(col, mix(c0,c2,0.56+0.44*smoothstep(0.01,0.11,p.y+0.06)),fillw(sheets,0.09));
  d = min(d,sheets);
  vec2 quilt = q;
  quilt.y += 0.014*sin(11.0*q.x) + 0.022*q.x;
  float seam = p_fold - 0.09*quilt.y;
  float cover = roundPanel(quilt-vec2(0.5*(0.789+seam),-0.044),vec2(0.5*(0.789-seam),0.171),0.064);
  vec3 fabric = mix(c1,c0,0.36+0.64*smoothstep(-0.15,0.13,quilt.y));
  float hem = min(abs(quilt.y+0.165)-0.011,abs(q.x-seam-0.078)-0.054);
  vec2 moon = q-vec2(0.28,-0.043);
  float crescent = max(length(moon)-0.108,0.092-length(moon-vec2(0.041,0.041)));
  fabric = mix(fabric,c2,fillw(min(hem,crescent),0.045));
  col = mix(col,inked(fabric,cover*2.8),fillw(cover,0.1));
  d = min(d,cover);
  return vec4(inked(col,d*2.1),fillw(d,0.12));
}`,
});

export const tideGlints = defineShape({
  name: 'tide-glints',
  about: 'A staggered band of twinkling reflections above the bed, one star per cell.',
  params: { count: 9, phase: 0, motion: 1, size: 0.12, arc: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  float cell = (uv.x/0.92+1.0)*0.5*p_count;
  float i = floor(cell);
  if (i<0.0 || i>=p_count) return vec4(0.0);
  float seed = hash21(vec2(i+0.5,PLAY*92.0));
  float t = p_phase+6.2831853*seed;
  float cx = (i+0.5)*2.0/p_count-1.0;
  float cy = 0.61*cx*cx + 0.28*mod(i,2.0) + 0.34*seed - 0.58;
  cy += 0.12*p_motion*sin(t) + p_arc*smoothstep(0.25,0.8,-cx);
  vec2 q = abs(vec2((fract(cell)-0.5)*1.84*SIZE.x/p_count,(uv.y-cy)*SIZE.y));
  float r = p_size*(0.71+0.24*seed+0.29*p_motion*cos(t+p_phase));
  vec2 axis = vec2(min(r,0.85*SIZE.x/p_count),min(r*1.25,0.27*SIZE.y));
  vec2 star = q/max(axis,vec2(0.0001));
  float d = (star.x+star.y+2.6*star.x*star.y-1.0)*min(axis.x,axis.y)/max(SIZE.y,0.001);
  return vec4(mix(c1,c0,smoothstep(0.08,0.78,length(star))),fillw(d,0.04));
}`,
});

export const sleepingTide = defineShape({
  name: 'sleeping-tide',
  about: 'Tapered luminous swell with a broken line of reflected light below the crest.',
  params: { phase: 0, swell: 0.32, curls: 7, depth: 0.32, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = p_phase;
  float strand = x*p_curls - t;
  float taper = max(0.0,1.0-x*x*1.18);
  float surface = p_swell*(sin(strand)+0.36*sin(1.75*strand - 0.25*t + 1.2))*sqrt(taper);
  float y = uv.y-surface;
  float h = p_depth*taper*(0.81+0.13*cos(8.0*x+t)+0.85*surface);
  float d = max(abs(y+h)-h,abs(x)-0.91);
  float crest = smoothstep(0.0,0.12,y+0.12);
  float streaks = smoothstep(0.12,0.36,sin(16.0*x+t)+0.5*cos(31.0*x-t));
  float fleck = stroke(y+0.21+0.05*cos(11.0*x+t),0.044)*streaks;
  vec3 water = mix(c1,c0,smoothstep(-0.55,0.0,y));
  water = mix(water,c2,max(crest,fleck));
  float haze = EDGE*p_shine*halo(abs(y),0.4)*smoothstep(0.0,0.38,taper);
  return vec4(mix(water,c0,smoothstep(0.0,0.08,d)),max(fillw(d,0.09),haze));
}`,
});
