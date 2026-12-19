import { defineShape } from '../core/define.ts';

export const crownPlume = defineShape({
  name: 'crown-plume',
  about: 'Swept crest feather with split vanes, a pale shaft and a curved terminal marking.',
  params: { bow: 0.18, cap: 0.76 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (uv.y + 0.92) / 1.84;
  float h = clamp(t, 0.0, 1.0);
  float x = uv.x - p_bow * (4.0*h*(1.0-h));
  float web = sqrt(max(0.0, 4.0*h*(1.0-h))) * (0.34 + 0.68*h) * (1.0-0.42*smoothstep(0.78,1.0,h));
  float vane = abs(x) - web;
  float barb = h - abs(x)*0.15;
  float cut = min(abs(barb-0.38), abs(barb-0.59));
  vane = max(vane, min((0.021-cut)*8.0, abs(x)-web*0.68));
  float d = max(vane, abs(uv.y)-0.92);
  float line = h - 0.14*abs(x);
  vec3 paint = mix(c1, c0, 0.28 + 0.7*smoothstep(-0.045,0.045,x));
  paint = mix(paint, c2, smoothstep(p_cap-0.025,p_cap,line));
  paint = mix(paint, c1, smoothstep(p_cap+0.048,p_cap+0.067,line));
  paint = mix(paint, c2, fillw(abs(x) - (0.074-0.069*h),0.05)*(1.0-smoothstep(0.59,0.8,h)));
  return vec4(inked(paint, d*0.78), fillw(d, 0.27));
}`,
});

export const crestedProfile = defineShape({
  name: 'crested-profile',
  about: 'A bird in profile with a curved bill, cheek patch, scalloped bib and blinking eye.',
  params: { bill: 1, lid: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(-0.045,0.035);
  float skull = length(q*vec2(1.0,1.06))-0.53;
  float bib = length((q+vec2(0.11,0.24))*vec2(1.12,0.97))-0.469;
  bib += smoothstep(0.23,0.52,-q.y)*0.042*cos(32.0*q.x+2.0*q.y);
  float head = min(skull,bib);
  vec2 b = vec2((q.x-0.38)/p_bill, q.y-0.018);
  float top = 0.153-0.22*b.x-0.96*b.x*b.x;
  float bottom = -0.165+0.27*b.x-0.48*b.x*b.x;
  float beak = max(-b.x, max(b.y-top,bottom-b.y));
  float d = min(head,beak);
  vec3 paint = mix(c1,c0,fillw(length((q-vec2(0.145,0.195))*vec2(0.9,1.06))-0.57,0.32));
  float collar = length((q-vec2(0.028,-0.062))*vec2(1.0,0.93))-0.41;
  collar += 0.033*cos(28.0*q.x+7.0*q.y);
  paint = mix(paint,mix(c1,c0,0.48),fillw(max(collar,q.y+0.255),0.14));
  vec2 patchPos = q+vec2(0.08,0.16);
  patchPos.y -= 0.24*patchPos.x;
  float cheek = length(patchPos*vec2(0.67,1.0))-0.155;
  cheek += 0.025*smoothstep(0.0,0.16,-patchPos.x)*cos(53.0*patchPos.y);
  paint = mix(paint,c2,fillw(cheek,0.19));
  float brow = abs(q.y-0.16-0.27*q.x+0.68*q.x*q.x)-0.069;
  paint = mix(paint,c1,fillw(max(brow,-q.x-0.29),0.1));
  vec2 e = (q-vec2(0.197,0.161))/vec2(1.0,p_lid);
  paint = mix(paint,c2,fillw(length(e)-0.126,0.12));
  paint = mix(paint,c1*0.18,fillw(length(e-vec2(0.01,0.0))-0.092,0.08));
  paint = mix(paint,c2,fillw(length(e-vec2(0.044,0.036))-0.031,0.04));
  float seam = b.y+0.022+0.52*b.x*b.x;
  vec3 bill = mix(c1,c2,smoothstep(0.0,0.018,seam));
  bill = mix(bill,c1,fillw(length((b-vec2(0.153,0.055))*vec2(0.64,1.0))-0.021,0.03));
  paint = mix(paint,bill,fillw(max(beak,0.024-b.x+0.46*b.y),0.14));
  return vec4(inked(paint,d),fillw(d,0.35));
}`,
});
