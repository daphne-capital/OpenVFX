import { defineShape } from '../core/define.ts';

export const castingPalm = defineShape({
  name: 'wind-casting-palm',
  about: 'A splayed casting glove with a turned cuff and a line across the heel of the thumb.',
  params: { open: 1 },
  glsl: `float gloveLine(vec2 p, vec2 a, vec2 b, float r, float tip) {
  vec2 v = b - a;
  float h = clamp(dot(p-a,v) / dot(v,v), 0.0, 1.0);
  return length(p-a-v*h) - mix(r,tip,h);
}
vec4 shape(vec2 uv) {
  vec2 p = uv;
  float spread = p_open;
  float wrist = gloveLine(p, vec2(-0.72,-0.46), vec2(-0.14,-0.23), 0.19, 0.155);
  float palm = length((p-vec2(-0.035,-0.075))*vec2(1.04,0.87))-0.307;
  float d = min(wrist,palm);
  d = min(d,gloveLine(p,vec2(-0.255,0.045),vec2(-0.29-0.16*spread,0.40),0.086,0.06));
  d = min(d,gloveLine(p,vec2(-0.125,0.135),vec2(-0.14-0.09*spread,0.635),0.088,0.065));
  d = min(d,gloveLine(p,vec2(0.01,0.155),vec2(0.033,0.745),0.092,0.067));
  d = min(d,gloveLine(p,vec2(0.155,0.105),vec2(0.19+0.126*spread,0.62),0.085,0.066));
  d = min(d,gloveLine(p,vec2(0.115,-0.205),vec2(0.33,-0.075),0.14,0.093));
  d = min(d,gloveLine(p,vec2(0.33,-0.075),vec2(0.482+0.078*spread,0.124),0.093,0.072));
  float cuff = gloveLine(p,vec2(-0.585,-0.186),vec2(-0.407,-0.574),0.052,0.056);
  d = min(d,cuff);
  float crease = abs(length((p-vec2(0.34,-0.26))*vec2(0.93,1.0))-0.276)-0.016;
  crease = max(crease,max(-p.y-0.22,p.x-0.204));
  vec3 paint = mix(c0,c1,smoothstep(-0.32,0.38,p.x+0.45*p.y));
  paint = mix(paint,c0,fillw(crease,0.08));
  paint = mix(paint,c2,fillw(min(cuff,d+0.044+max(0.0,-p.x)*0.12),0.14) * fillw(cuff,0.16));
  float rim = max(d,-d-0.037+min(p.x,0.0)*0.018);
  paint = mix(paint,c2,fillw(rim,0.06)*smoothstep(-0.12,0.28,p.x+0.23*p.y));
  return vec4(inked(paint,d*2.3),fillw(d,0.26));
}`,
});
