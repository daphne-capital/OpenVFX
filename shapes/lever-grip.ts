import { defineShape } from '../core/index.ts';

// Work in the lever's frame, with the hinge fixed below the grip.
const tools = `
vec2 localPoint(vec2 uv, float lean) {
  vec2 p = uv * 1.8 + vec2(0.0, 1.18);
  float c = cos(lean), s = sin(lean);
  return vec2(c*p.x-s*p.y, s*p.x+c*p.y) - vec2(0.0, 1.18);
}
float boxGrip(vec2 p, vec2 r, float corner) {
  vec2 d = abs(p) - r + corner;
  return length(max(d, vec2(0.0))) + min(max(d.x,d.y),0.0) - corner;
}
float seamGrip(vec2 p, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));
}
`;

export const lever = defineShape({
  name: 'grip-lever', about: 'A flanged grip, steel shaft and socket pivot.',
  params: { lean: 0, radius: 0.23 },
  glsl: tools + `vec4 shape(vec2 uv) {
  vec2 p = localPoint(uv, p_lean);
  float bar = boxGrip(p+vec2(0.0,0.79),vec2(0.103,0.43),0.04);
  float pivot = length(p+vec2(0.0,1.18));
  float body = boxGrip(p-vec2(0.0,0.17),vec2(p_radius,0.72),0.105);
  float rim = boxGrip(vec2(p.x,abs(p.y-0.17)-0.67),vec2(p_radius+0.047,0.073),0.045);
  float d = min(min(body,rim), min(bar,pivot-0.231));
  vec3 rgb = mix(c0,c2,step(abs(p.x+0.036),0.026));
  if (body < 0.02) {
    float groove = step(0.76,fract((p.y+0.18*p.x)*8.0));
    rgb = mix(c0,c1,0.34+0.35*p.x/p_radius+0.16*groove);
    rgb = mix(rgb,c2,0.45*step(abs(p.x+p_radius*0.7),0.019));
  }
  if (rim < 0.01) rgb = inked(mix(c1,c2,step(abs(p.x+0.1),0.055)),rim*2.0);
  if (pivot < 0.24) {
    rgb = mix(c1,c0,step(pivot,0.164));
    rgb = mix(rgb,c2,step(pivot,0.096));
    rgb = mix(rgb,c0,step(abs(p.y+1.18-0.5*p.x),0.019)*step(pivot,0.078));
  }
  return vec4(inked(rgb,d*1.55),fillw(d/1.8,0.09));
}`,
});

export const gloveBack = defineShape({
  name: 'grip-palm', about: 'A curved palm with a turned gauntlet cuff.',
  params: { lean: 0, squeeze: 0, cuff: 0.38 },
  glsl: tools + `vec4 shape(vec2 uv) {
  vec2 p = localPoint(uv,p_lean);
  p.y -= 0.13 + 0.22*p.x;
  p.x += 0.07*(1.0-p_squeeze);
  float palm = boxGrip(p+vec2(0.17,0.0),vec2(0.64,0.49+0.035*p_squeeze),0.28);
  float wrist = boxGrip(p+vec2(0.75,0.0),vec2(0.31,0.325),0.11);
  vec2 q = p + vec2(0.89+0.5*p_cuff,0.0);
  float cuff = boxGrip(q,vec2(0.5*p_cuff,0.409-0.085*q.x),0.067);
  float d = min(min(palm,wrist),cuff);
  vec3 rgb = mix(c0,c1,0.24+0.65*smoothstep(0.09,0.4,-p.y));
  float crease = seamGrip(p,vec2(-0.75,-0.21),vec2(-0.43,-0.05));
  rgb = mix(rgb,c1,step(crease,0.021));
  if (cuff < 0.01) {
    rgb = mix(c2,c1,0.48*step(q.y,-0.17));
    rgb = mix(rgb,c1,step(abs(q.x-0.5*p_cuff+0.086),0.033));
    rgb = mix(rgb,c0,step(length(q+vec2(0.05,-0.17)),0.055));
    rgb = inked(rgb,cuff*1.6);
  }
  return vec4(inked(rgb,d*1.5),fillw(d/1.8,0.12));
}`,
});

export const gloveCurl = defineShape({
  name: 'grip-curl', about: 'Four fingers folding in sequence, with raised knuckles and joint seams.',
  params: { lean: 0, curl: 0, spread: 0.45, radius: 0.23, lag: 0.12 },
  glsl: tools + `vec4 shape(vec2 uv) {
  vec2 p = localPoint(uv,p_lean);
  float d = 3.0;
  vec3 rgb = c0;
  for (int i=0; i<4; i++) {
    float f = float(i);
    float shut = smoothstep(f*p_lag,1.0+f*p_lag,p_curl);
    float open = 1.0-shut;
    float little = max(f-2.0,0.0);
    float r = 0.14-0.022*little;
    vec2 base = vec2(p_radius+0.073-0.055*little,0.485-0.246*f+0.018*little);
    vec2 knuckle = base + vec2(0.114+0.17*open,(1.45-f)*p_spread*open*0.24);
    vec2 tip = knuckle + vec2(-0.523+0.1*little+open*(0.54+p_spread*0.37-0.235*little)-shut*(p_radius-0.18)*1.5,
      (1.5-f)*open*p_spread*(0.36-0.13*little)-0.037-0.116*sin(3.14159*shut));
    float pad = seamGrip(p,knuckle,tip)-r;
    float joint = seamGrip(p,base,knuckle)-r*1.05;
    float finger = min(joint,pad);
    if (finger < d) {
      d = finger;
      float y = (p.y-mix(knuckle.y,tip.y,0.5))/r;
      float lightness = smoothstep(-0.78,0.35,y+0.2);
      rgb = mix(c1,c0,0.24+0.76*lightness);
      float stitch = abs(p.x-knuckle.x+0.145+0.25*(p.y-knuckle.y));
      rgb = mix(rgb,c1,0.68*step(stitch,0.014)*step(abs(p.y-knuckle.y),0.08));
      float gleam = seamGrip(p,knuckle+vec2(-0.05,0.068),knuckle+vec2(0.025,0.052));
      rgb = mix(rgb,c2,step(gleam,0.023));
      rgb = mix(rgb,c1,0.9*step(-0.021,finger));
    }
  }
  return vec4(inked(rgb,d*2.1),fillw(d/1.8,0.073));
}`,
});

export const strain = defineShape({
  name: 'grip-strain', about: 'Short tapered stress ticks radiating from the knuckles.',
  params: { lean: 0, pressure: 0, count: 3, reach: 0.38 },
  glsl: tools + `vec4 shape(vec2 uv) {
  vec2 p = localPoint(uv,p_lean)-vec2(0.24,0.15);
  float d = 2.0;
  for (int i=0; i<6; i++) {
    float k = float(i);
    if (k < p_count) {
      float a = (k/(p_count-1.0)-0.5)*1.94+0.07;
      vec2 v = vec2(cos(a),sin(a));
      float t = dot(p,v)-0.61;
      float w = p_reach*(0.73+0.15*cos(k*3.14))*p_pressure;
      float across = abs(dot(p,vec2(-v.y,v.x)));
      d = min(d,max(across-0.056*p_pressure+0.095*t,max(-t,t-w)));
    }
  }
  return vec4(mix(c0,c1,smoothstep(0.6,0.9,length(p))),fillw(d/1.8,0.04)*step(0.015,p_pressure));
}`,
});

export const gloveThumb = defineShape({
  name: 'grip-thumb', about: 'An opposing thumb rolling down over the curled fingers.',
  params: { lean: 0, squeeze: 0, reach: 0.31 },
  glsl: tools + `vec4 shape(vec2 uv) {
  vec2 p = localPoint(uv,p_lean);
  vec2 a = vec2(-0.51,0.195);
  vec2 b = vec2(-0.32+0.1*p_squeeze,0.64-0.14*p_squeeze);
  vec2 tip = b + vec2(p_reach,0.29-0.405*p_squeeze);
  float root = seamGrip(p,a,b)-0.184;
  float end = seamGrip(p,b,tip)-0.151;
  float d = min(root,end);
  vec3 rgb = mix(c1,c0,smoothstep(-0.14,0.02,p.y-b.y+0.5*(b.x-p.x)));
  rgb = mix(rgb,c0,smoothstep(0.0,0.19,p.x-b.x)*0.82);
  float piping = seamGrip(p,b+vec2(-0.06,0.088),mix(b,tip,0.73)+vec2(-0.04,0.087));
  rgb = mix(rgb,c2,step(piping,0.027));
  float bend = seamGrip(p,b+vec2(-0.03,-0.11),b+vec2(0.06,-0.052));
  rgb = mix(rgb,c1,step(bend,0.018));
  return vec4(inked(rgb,d*1.45),fillw(d/1.8,0.09));
}`,
});
