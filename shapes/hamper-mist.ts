import { defineShape } from '../core/define.ts';

export const laundryBasket = defineShape({
  name: 'laundry-basket',
  about: 'A tapered ventilated hamper with a rolled lip and a striped towel hanging over one side.',
  params: { columns: 8, fold: 0.45 },
  glsl: `float softBox(vec2 q, vec2 halfSpan, float r) {
  vec2 a = abs(q) - halfSpan + r;
  return length(max(a, vec2(0.0))) + min(max(a.x, a.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - 0.10*x*x;
  float halfWidth = 0.76 + 0.14*y;
  float body = softBox(vec2(x*0.76/halfWidth, y+0.26), vec2(0.76,0.60),0.085);
  vec2 grid = vec2((x/halfWidth+1.0)*0.5*p_columns, (y+0.76)*4.0);
  vec2 slot = (fract(grid)-0.5)*vec2(2.0*halfWidth/p_columns,0.25);
  float vent = softBox(slot, vec2(0.58*halfWidth/p_columns,0.085),0.034);
  vent = max(vent, max(abs(y+0.26)-0.50,abs(x)-halfWidth*0.93));
  body = max(body,-vent);
  float mouth = (length(vec2(x/0.885,(uv.y-0.43)/0.195))-1.0)*0.19;
  float lip = softBox(vec2(x,y-0.283),vec2(0.886,0.069),0.064);
  float wall = min(min(body,lip),mouth);
  vec3 rgb = mix(c0,c1,smoothstep(-0.55,0.82,x)*0.64 + 0.3*smoothstep(0.2,0.86,-y));
  rgb = mix(rgb,c1,fillw(mouth,0.24));
  rgb = mix(rgb,c2,fillw(abs(mouth)-0.032,0.13));
  rgb = mix(rgb,mix(c0,c2,smoothstep(0.25,0.33,y)),fillw(lip,0.2));
  float foldX = x+0.34+0.055*sin(y*4.0);
  float hem = 0.25-p_fold+0.033*sin(x*12.0);
  float towel = softBox(vec2(foldX,y-(hem+0.55)*0.5),vec2(0.221,(0.55-hem)*0.5),0.054);
  float stripe = min(abs(y-hem-0.075)-0.02,abs(y-hem-0.145)-0.012);
  vec3 cloth = mix(c2,c0,0.22+0.16*cos(39.0*foldX));
  cloth = mix(cloth,c1,fillw(stripe,0.07));
  rgb = mix(rgb,inked(cloth,towel*1.9),fillw(towel,0.24));
  float d = min(wall,towel);
  return vec4(inked(rgb,d*2.2),fillw(d,0.2));
}`,
});

export const hamperVeil = defineShape({
  name: 'hamper-veil',
  about: 'A band of wet fog with rolling scallops, a travelling nose and a fraying tail.',
  params: { phase: 0, bend: 0.12, front: 1, tail: 0, thickness: 0.48 },
  glsl: `vec4 shape(vec2 uv) {
  float s = 0.5-0.5*uv.y;
  float t = p_phase;
  float a = 12.0*s-t;
  float mid = p_bend*sin(7.0*s+0.8*sin(t))+0.075*sin(a);
  float x = uv.x-mid;
  vec2 q = vec2(2.6*x,6.0*s-0.48*t);
  float n = vnoise(q+vec2(2.1,4.6));
  float edge = vnoise(q*2.3-vec2(0.6*t,0.0));
  float width = p_thickness*(0.55+0.49*n+0.18*sin(a+1.9*x)+0.24*edge);
  float cap = max(p_tail-s,s-p_front);
  float d = length(vec2(x,max(0.0,cap+0.11)*4.0))-width;
  d += 0.16*(0.5-edge);
  d = max(d, max(abs(uv.x)-0.87,abs(uv.y)-0.93)*1.9);
  float profile = clamp(-d*1.8+0.47*n+0.14*edge,0.0,1.0);
  vec3 colour = mix(c1,c0,smoothstep(0.12,0.77,profile));
  colour = mix(colour,c2,0.72*smoothstep(0.72,1.15,profile+0.18*sin(a+4.3*x)));
  float soft = smoothstep(-0.16,0.35,-d)*(0.36+0.45*n+0.14*edge);
  float coverage = EDGE>0.2 ? soft*fillw(d-0.16,0.3) : fillw(d,0.32);
  return vec4(colour,coverage);
}`,
});
