import { defineShape } from '../core/define.ts';

// The caster and its projection share a profile in wheel-contact coordinates.
export const luggageTrolley = defineShape({
  name: 'luggage-trolley',
  about: 'A bent push rail, two casters and a pair of tagged hard cases, also seen in oblique projection.',
  params: { cast: 0, shift: 0, load: 1, grip: 0.2, depth: 0.8, light: 0, tint: 0 },
  glsl: `float bagBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x,d.y),0.0) - r;
}
float tube(vec2 p, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));
}
vec4 shape(vec2 uv) {
  float y = 0.86 + (1.0-2.0*p_cast)*uv.y*0.94;
  float x = uv.x*(0.91+abs(p_shift)*0.5) - p_shift*(y/1.72-0.5);
  vec2 q = vec2(x,y);
  float deck = bagBox(q-vec2(0.055,0.3),vec2(0.705,0.082),0.04);
  float rail = min(tube(q,vec2(-0.55,0.31),vec2(-0.67,1.27)),tube(q,vec2(-0.67,1.27),vec2(-0.81,1.32)))-0.057;
  float stopBar = tube(q,vec2(0.68,0.3),vec2(0.68,0.56))-0.055;
  float axle = abs(x-0.035)-0.455;
  float wheel = length(vec2(axle,y-0.142));
  float chassis = min(min(deck,min(rail,stopBar)),wheel-0.144);
  float h = 0.85*p_load;
  float s = 0.54*(2.0-p_load);
  vec2 tall = q-vec2(-0.22,0.365+0.5*h);
  vec2 small = q-vec2(0.355,0.365+0.5*s);
  float shell = bagBox(tall,vec2(0.267,h*0.5),0.075);
  float trunk = bagBox(small,vec2(0.27,s*0.5),0.069);
  vec2 lug = tall-vec2(0.0,h*0.5);
  float handle = max(abs(bagBox(lug,vec2(0.123,p_grip),0.042))-0.034,-lug.y);
  float loopD = max(abs(bagBox(small-vec2(0.0,s*0.5),vec2(0.119,0.124),0.042))-0.035,s*0.5-small.y);
  float d = min(chassis,min(min(shell,trunk),min(handle,loopD)));
  if (p_cast > 0.5) {
    float t = clamp(y/1.7,0.0,1.0);
    vec3 shade = mix(c1,c0,0.1+0.24*t) * (1.0-p_depth*(0.95-0.23*t));
    shade = mix(shade,c0,p_tint);
    // Unite the narrow rail and suitcase edges when a gap is smaller than an art pixel.
    float edge = min(0.038,0.42*PIXEL);
    return vec4(shade,fillw(d-edge,0.042+0.15*t));
  }
  vec3 col = mix(c1,c2,0.25)*0.54;
  if (wheel < 0.145) col = mix(c1*0.16,c2,fillw(wheel-0.064,0.03));
  if (deck < 0.0) col = mix(c1*0.22,c0,step(0.334,y));
  if (shell < 0.0) {
    float rib = abs(abs(tall.x)-0.105)-0.021;
    col = mix(c0,c1,0.54*fillw(max(rib,abs(tall.y)-0.36*h),0.03));
    col = mix(col,c2,fillw(bagBox(tall-vec2(0.11,0.29*h),vec2(0.072,0.052),0.012),0.025));
  }
  if (trunk < 0.0) {
    col = mix(c2,c1,0.82*fillw(abs(abs(small.x)-0.144)-0.032,0.025));
    col *= 0.8+0.2*step(0.06*s,small.y);
  }
  float rim = 1.0-smoothstep(0.01,0.065,abs(x+0.43-0.11*y));
  col = mix(col,c2,0.46*rim*p_light);
  return vec4(inked(col,d*2.8),fillw(d,0.048));
}`,
});

export const apronLight = defineShape({
  name: 'baggage-apron-light',
  about: 'A pool of raking light across expansion joints and dashed paint on an airport apron.',
  params: { light: 0, shift: 0, marks: 7, illumination: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x + y*p_shift;
  float d = max(abs(y)-0.94,abs(x)-0.88+0.03*y);
  d = max(d,abs(y)*0.7+abs(x)-1.42);
  float band = smoothstep(-0.9,0.87,y+0.34*x-0.54*p_light);
  vec3 ground = mix(c1,c0,0.27+0.53*band);
  float seam = min(abs(y+0.27),abs(fract((x+0.09*y)*2.1+0.5)-0.5));
  ground *= 1.0-0.28*fillw(seam-0.011,0.013);
  float lane = max(abs(y+0.765)-0.044,abs(fract(0.5+x*p_marks*0.5)-0.5)-0.31);
  float border = max(abs(y-0.826)-0.026,abs(x)-0.75);
  float stripe = abs(abs(x)-0.81)-0.018;
  ground = mix(ground,c2,0.92*fillw(min(stripe,min(lane,border)),0.025));
  return vec4(inked(ground*p_illumination,d*3.0),fillw(d,0.16));
}`,
});
