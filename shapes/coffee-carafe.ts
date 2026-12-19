import { defineShape } from '../core/define.ts';

// Both the reflections and the brew follow the same curved shoulder and rolled foot.
const profile = `float potRadius(float y) {
  float foot = clamp((-0.605-y)/0.205, 0.0, 1.0);
  return 0.604 - 0.256*smoothstep(-0.49,0.094,y) - 0.21*(1.0-sqrt(max(0.0,1.0-foot*foot)));
}`;

const line = `float segmentDist(vec2 v, vec2 a, vec2 b) {
  vec2 ab = b-a;
  return length(v-a-ab*clamp(dot(v-a,ab)/dot(ab,ab),0.0,1.0));
}`;

export const carafeGlass = defineShape({
  name: 'carafe-glass', about: 'Bellied glass with a pinched pouring lip, measuring ticks and reflected window lights.',
  params: { breadth: 1, rim: 0.02, shine: 0.5 },
  glsl: `${profile}
${line}
vec4 shape(vec2 uv) {
  float x = (uv.x+0.11)/p_breadth;
  float y = uv.y;
  float r = potRadius(y);
  float lip = 0.17*smoothstep(0.075,0.231,y);
  float wall = max(max(x-r,-x-r-lip),max(y-0.231,-0.81-y));
  float edge = abs(wall)-p_rim;
  vec2 v = vec2(x,y);
  float rim = abs(length(vec2(x+0.085,(y-0.23)*6.5))-0.434)*0.32-0.014;
  float foot = segmentDist(v,vec2(-0.425,-0.803),vec2(0.425,-0.803))-p_rim*1.25;
  float outer = min(edge,min(foot,rim));
  float beam = max(abs(x+r*(0.76+0.046*p_shine))-0.036,max(y+0.096,-0.494-y));
  float glint = max(abs(x+r*0.78)-0.026,max(y+0.535,-0.61-y));
  float echo = max(abs(x-r*0.872)-0.013,max(y+0.226,-0.598-y));
  float ticks = max(abs(mod(y+0.72,0.126)-0.063)-0.011,max(y+0.094,-0.57-y));
  ticks = max(ticks,abs(x-0.235)-mix(0.041,0.078,step(0.126,mod(y+0.72,0.252))));
  float reflection = min(min(beam,glint),min(ticks,echo));
  float d = min(outer,reflection);
  vec3 glass = mix(c0,c1,0.49*smoothstep(-0.52,0.58,x));
  glass = mix(glass,c2,0.12+0.68*fillw(reflection,0.06)+0.17*fillw(rim,0.1));
  float tint = EDGE*0.086*fillw(wall,0.22);
  return vec4(inked(glass,d*4.8),max(tint,fillw(d,0.067)));
}`,
});

export const carafeGrip = defineShape({
  name: 'carafe-grip', about: 'A deep enamel D handle with a double metal collar and a thumb rest.',
  params: { breadth: 1, grip: 0.061 },
  glsl: `${line}
vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x+0.11,uv.y);
  float w = p_breadth;
  vec2 a = vec2(0.316*w,0.073);
  vec2 b = vec2(0.706*w,0.073);
  vec2 c = vec2(0.817*w,-0.026);
  vec2 e = vec2(0.787*w,-0.286);
  vec2 f = vec2(0.593*w,-0.481);
  float bar = min(min(segmentDist(v,a,b),segmentDist(v,b,c)),min(segmentDist(v,c,e),segmentDist(v,e,f)));
  float collar = length(max(abs(v-vec2(0.0,0.074))-vec2(0.349*w,0.04),0.0))-0.027;
  float d = min(collar,bar-p_grip);
  float trim = abs(v.y-0.105)-0.012;
  float bevel = max(bar-p_grip*0.74,p_grip*0.38-bar);
  vec3 enamel = c0*(0.47+0.31*smoothstep(-0.4,0.15,v.y));
  enamel = mix(enamel,c1,0.68*fillw(min(trim,bevel),0.05));
  enamel = mix(enamel,c2,0.8*fillw(abs(v.x+0.211*w)-0.035,0.1));
  return vec4(inked(enamel,d*2.7),fillw(d,0.141));
}`,
});

export const coffeeFilter = defineShape({
  name: 'coffee-filter', about: 'Fluted filter basket tapering into a short outlet.',
  params: { spread: 0.36 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x+0.11);
  float t = (uv.y-0.614)/0.204;
  float basket = max(x-mix(0.1,p_spread,clamp(t,0.0,1.0)),abs(uv.y-0.716)-0.102);
  float band = length(max(vec2(x-p_spread,abs(uv.y-0.81)-0.013),0.0))-0.025;
  float tip = max(x-0.074,abs(uv.y-0.604)-0.05);
  float d = min(band,min(tip,basket));
  float grooves = abs(x/(0.1+p_spread*max(t,0.0))-0.51)-0.056;
  vec3 paint = mix(c0*(0.62+0.31*clamp(t,0.0,1.0)),c1*0.74,fillw(max(grooves,uv.y-0.776),0.1));
  paint = mix(paint,c2,0.81*fillw(band,0.1));
  paint = mix(paint,c0,0.86*fillw(abs(uv.y-0.811)-0.014,0.04));
  return vec4(inked(paint,d*2.9),fillw(d,0.15));
}`,
});

export const darkBrew = defineShape({
  name: 'carafe-brew', about: 'Dark roast with a raised meniscus, an elliptical crema line and a wave at the landing point.',
  params: { breadth: 1, level: -0.54, wave: 0, origin: 0, phase: 0, roast: 0.5 },
  glsl: `${profile}
vec4 shape(vec2 uv) {
  float x = (uv.x+0.11)/p_breadth;
  float y = uv.y;
  float r = potRadius(y)-0.026;
  float w = potRadius(p_level)-0.027;
  float q = x/w;
  float wave = p_wave*cos(22.0*abs(x-p_origin)-p_phase)*(1.0-smoothstep(0.0,1.0,abs(q)));
  float h = 0.079*sqrt(max(0.0,1.0-q*q));
  float dy = y-p_level-wave;
  float d = max(max(abs(x)-r,-0.786-y),dy-h);
  float top = fillw(abs(dy)-h,0.08);
  float foam = fillw(abs(dy+h)-0.013,0.04);
  float roast = p_roast*(0.34+0.33*smoothstep(-0.64,0.1,x)+0.33*smoothstep(-0.74,-0.27,y));
  vec3 base = mix(c0*c0*c0,c0,0.12)*roast*0.72;
  vec3 surface = mix(c0*c0*c0,c0,0.2)*(p_roast+0.12);
  vec3 coffee = mix(base,surface,top);
  coffee = mix(coffee,mix(c0,c1,0.2),foam*0.92);
  coffee = mix(coffee,c2,0.52*fillw(abs(dy-h)-0.014,0.04));
  return vec4(inked(coffee,d*4.0),fillw(d,0.14));
}`,
});

export const brewDrop = defineShape({
  name: 'coffee-bead', about: 'A pendant drop rounded at the bottom with a small catchlight on the left.',
  params: { pinch: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = 0.78-p_pinch*0.53*smoothstep(-0.29,0.72,uv.y);
  float d = length(vec2(uv.x,uv.y*r/0.91))-r;
  float gloss = length((uv-vec2(-0.29, -0.1))*vec2(1.7,1.0))-0.25;
  vec3 bean = mix(c0*c0*0.48,c0,smoothstep(-0.29,0.04,d));
  return vec4(inked(mix(bean,c1,fill(gloss)),d),fill(d));
}`,
});
