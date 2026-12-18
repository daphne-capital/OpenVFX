import { defineShape } from '../core/define.ts';

export const pitchPool = defineShape({
  name: 'pitch-pool',
  about: 'An uneven slick with a rolled lip and broken reflections across the back edge.',
  params: { phase: 1, shine: 0.7, tone: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001);
  float bend = 0.048*sin(3.0*a+p_phase) + 0.028*sin(7.0*a-p_phase) + 0.019*cos(11.0*a);
  float r = length(uv);
  float d = r - 0.846 - bend;
  float rim = stroke(d + 0.075, 0.058);
  float arc = smoothstep(-0.2,0.65,uv.y-uv.x*0.62);
  float cut = smoothstep(-0.3,0.3,sin(a*6.0+p_phase)+0.42);
  float sheen = stroke(d + 0.22 + 0.04*sin(uv.x*12.0),0.135)*arc*cut;
  float lower = stroke(d+0.16,0.06)*smoothstep(0.1,0.7,uv.x-uv.y)*cut;
  vec3 oil = mix(mix(c0,c1,0.26+0.17*uv.y),c2,0.16*r)*p_tone*(0.58+0.42*r);
  oil = mix(oil,c1*(0.35+0.35*arc),rim*p_shine);
  oil = mix(oil,c2,(sheen+lower)*p_shine);
  return vec4(inked(oil,d),fillw(d,0.12));
}`,
});

export const pitchBead = defineShape({
  name: 'pitch-bead',
  about: 'A round lower bulb pulled up into a fine neck, with a curved reflection.',
  params: { pull: 0.68, tone: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x,uv.y+0.22);
  q.y /= 0.7 + p_pull*smoothstep(-0.1,1.0,q.y)*0.84;
  q.x *= 1.0+p_pull*max(0.0,q.y)*2.2;
  float d = length(q)-0.79;
  float edge = smoothstep(0.4,0.76,length(q));
  vec3 body = mix(c0*p_tone,c1,0.08+edge*(0.44+0.44*smoothstep(-0.7,0.5,q.x-q.y)));
  float glint = length((q-vec2(-0.32,0.3))*vec2(1.55,0.79)+vec2(-q.y*0.24+0.072,0.0));
  float dotD = length(q-vec2(-0.48,-0.05));
  body = mix(body,c2,fillw(min(glint-0.29,dotD-0.11),0.12));
  return vec4(inked(body,d),fillw(d,0.22));
}`,
});

export const pitchDent = defineShape({
  name: 'pitch-dent',
  about: 'A sinking crater squeezed into a short, uneven travelling fold.',
  params: { age: 0, tone: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.77 + 0.035*sin(uv.x*9.0+uv.y*4.0);
  float w = 0.19*(1.0-p_age)+0.015;
  float trough = d+0.35*(1.0-p_age)*(1.0-p_age)+w;
  float lip = stroke(d,w);
  float bright = smoothstep(-0.15,0.55,uv.y-uv.x*0.65);
  vec3 fold = mix(c0*p_tone,c1*(0.36+0.55*bright),lip);
  fold = mix(fold,c2,bright*stroke(d+0.025,w*0.45));
  float mask = min(max(d-w*0.5,-trough),d+1.5*p_age);
  return vec4(fold,fillw(mask,0.12));
}`,
});

export const pitchSpire = defineShape({
  name: 'pitch-spire',
  about: 'A heavy rebound with a broad foot, drawn-out waist and rounded tip.',
  params: { lean: 0, tone: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  uv *= 1.35;
  float h = clamp((uv.y+0.76)/1.35,0.0,1.0);
  float x = uv.x-p_lean*h*h;
  float w = 0.22+0.64*pow(1.0-h,3.0);
  float stem = max(abs(x)-w,max(uv.y-0.48,-uv.y-0.73+0.14*x*x));
  float bulb = length(vec2(x,uv.y-0.48))-0.315;
  float join = max(0.0,0.13-abs(stem-bulb));
  float d = min(stem,bulb)-join*join/0.52;
  vec3 oil = mix(c0*p_tone,c1*0.86,smoothstep(0.0,0.23,x));
  float shine = min(abs(x+w*0.64)-0.048,length(vec2(x+0.1,uv.y-0.57))-0.12);
  oil = mix(oil,c2,fillw(max(shine,abs(uv.y-0.05)-0.61),0.08));
  return vec4(inked(oil,d),fillw(d,0.1));
}`,
});
