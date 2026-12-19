import { defineShape } from '../core/define.ts';

/** A tapered, banded navigation can with a lifting eye and a broad float at the waterline. */
export const buoyCan = defineShape({
  name: 'water-buoy-can',
  about: 'Striped channel buoy with a rounded collar and a metal eye.',
  params: { stripe: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y*1.68-0.65);
  float x = abs(q.x);
  float body = max(x - (0.40 - 0.19*q.y), abs(q.y+0.01) - 0.56) - 0.046;
  float cap = max(x - 0.31, abs(q.y-0.57) - 0.035) - 0.038;
  float eye = abs(length(q-vec2(0.0,0.772))-0.128) - max(0.049,0.54*PIXEL);
  float collar = (length(vec2(q.x,(q.y+0.565)*2.55))-0.77)*0.58;
  float skirt = max(x-0.70,abs(q.y+0.64)-0.11)-0.05;
  float foot = min(collar,skirt);
  float d = min(min(body,foot),min(eye,cap));
  float band = abs(q.y-0.045+0.26*q.x*q.x) - p_stripe;
  vec3 paint = mix(c0,c1,fillw(band,0.16));
  paint = mix(paint,c2,0.49*smoothstep(0.06,0.35,q.x+0.12*q.y));
  float glint = max(abs(q.x+0.215-0.14*q.y)-0.038,abs(q.y-0.15)-0.30);
  paint = mix(paint,c1,0.64*fillw(glint,0.07));
  if (min(cap,eye)<body) paint = mix(c2,c0,0.68*step(q.x,0.08));
  if (foot<body && q.y<0.0) {
    float rim = q.y+0.56-0.23*q.x*q.x;
    paint = mix(c2,c0,smoothstep(-0.075,-0.03,rim));
    paint = mix(paint,c1,0.88*fillw(abs(rim-0.038)-0.033,0.07));
  }
  return vec4(inked(paint,d),fillw(d,0.25));
}`,
});
