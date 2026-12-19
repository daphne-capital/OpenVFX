import { defineShape } from '../core/define.ts';

// A continuous sheet between the fingers: widening its foot as the lip sinks
// lets the last few frames become a low mound instead of a miniature crown.
export const mudFan = defineShape({
  name: 'rewinding-mud-fan',
  about: 'A scalloped sheet of mud with heavy curled tips and wet ridges.',
  params: { phase: 0, reach: 1, girth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(1.16*uv.x, (uv.y + 0.59) * 0.7);
  float h = p_reach;
  float d = length(vec2(q.x * 0.46, q.y - 0.025)) - 0.155;
  float ridge = 0.0;
  for (int i = 0; i < 7; i++) {
    float k = float(i) - 3.0;
    float f = k / 3.0;
    float wob = sin(4.2 * k + p_phase);
    float top = (0.64 - 0.22 * abs(f) + 0.116 * wob - 0.09 * cos(2.7*k + 0.9)) * h;
    vec2 tip = vec2(0.78*f + 0.064*wob, max(0.16,top));
    vec2 foot = vec2(0.32*f,0.04);
    vec2 axis = tip - foot;
    vec2 v = q - foot;
    float t = clamp(dot(v,axis) / dot(axis,axis), 0.0, 1.0);
    v.x += (0.19*f + 0.11*wob) * t * (1.0-t);
    t = clamp(dot(v,axis) / dot(axis,axis), 0.0, 1.0);
    float width = p_girth * (0.056 + 0.105*(1.0-t)*(1.0-t) + 0.024*smoothstep(0.81,1.0,t));
    float finger = length(v-axis*t) - width;
    float join = max(0.075 - abs(finger - d), 0.0);
    d = min(d,finger) - join * join / 0.30;
    ridge = max(ridge, fillw(length(v-axis*t+vec2(width*0.43,-0.009))-width*0.23,0.04) * smoothstep(0.24,0.78,t));
  }
  d = max(d, -q.y - 0.021 + 0.013*sin(14.0*q.x + p_phase));
  float lip = smoothstep(-0.095,-0.028,d) * smoothstep(0.025,0.17,q.y);
  float shade = smoothstep(0.05,0.29,q.y + 0.047*sin(q.x*15.0+p_phase));
  vec3 paint = mix(c1, c0, 0.16 + 0.84*shade);
  paint = mix(paint, c2, max(0.60*lip, ridge));
  return vec4(inked(paint, d*2.7), fillw(d,0.11));
}`,
});

export const mudPearl = defineShape({
  name: 'rewinding-mud-pearl',
  about: 'A glossy bead with a tapered neck pointing back into the splash.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x * (1.19 - 0.4*uv.y), uv.y);
  float d = length(v) - 0.83;
  float gleam = fillw(length((v-vec2(-0.28,0.36))*vec2(1.35,0.94))-0.23,0.26);
  vec3 body = mix(c1,c0,smoothstep(-0.6,0.43,v.y-0.32*v.x));
  return vec4(inked(mix(body,c2,gleam),d),fill(d));
}`,
});
