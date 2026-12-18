import { defineShape } from '../core/define.ts';

// All three planes sample the same pair of crossing wave trains. The log uses the
// local slope as a lens; the top plane catches light where that slope turns over.
export const lakeTimber = defineShape({
  name: 'lake-timber',
  about: 'Rippling shallows, displaced trunk with end grain, and broken surface reflections.',
  params: { thickness: 0.16, slope: 0.36, bend: 0.052, waves: 5, shine: 1, phase: 0, time: 0, drift: 0.72, plane: 0 },
  glsl: `float twig(vec2 q, vec2 a, vec2 b, float r) {
  vec2 v = b - a;
  float h = clamp(dot(q-a, v) / dot(v, v), 0.0, 1.0);
  return length(q-a-v*h) - r*(1.0-0.58*h);
}
vec4 shape(vec2 uv) {
  float t = p_time;
  float x = uv.x + 0.1*p_drift*sin(t);
  float w = 3.141593*p_waves*uv.y + 0.68*sin(5.0*x + 2.0*uv.y + p_phase) + t;
  float crossWave = 9.0*uv.x - 13.0*uv.y + p_drift*sin(t + uv.x*3.0) - t;
  float swell = sin(w) + 0.32*cos(crossWave);
  float pool = length(uv*vec2(1.0,1.46)) - 0.86 + 0.058*swell + 0.025*sin(19.0*x+uv.y*6.0);
  if (p_plane < 0.5) {
    float shelf = smoothstep(-0.72, -0.06, pool + 0.075*sin(crossWave));
    vec3 water = mix(c0, c1, 0.19 + 0.44*shelf + 0.10*swell);
    water = mix(water, c2, 0.1*smoothstep(0.2, 1.1, swell));
    return vec4(inked(water*0.61, pool*3.0), fillw(pool,0.28));
  }
  if (p_plane > 1.5) {
    float gleam = 0.50 + 0.31*cos(crossWave+1.5) + 0.19*sin(17.0*x + w + t);
    float stripe = abs(sin(w*0.5)) - p_shine*(gleam-0.36)*0.61;
    float trace = abs(sin(0.5*w+0.38)) - 0.19*p_shine*(gleam-0.47);
    float d = max(pool, max(min(stripe,trace)/(p_waves*1.55), (0.38-gleam)*0.19));
    vec3 glitter = mix(c0,c1,smoothstep(0.56,0.97,gleam));
    return vec4(glitter, fillw(d,0.06));
  }
  float refraction = p_bend * min(1.0, 5.0 / p_waves);
  vec2 lens = refraction * vec2(0.88*cos(w)+0.4*sin(crossWave), 0.54*swell);
  vec2 q = rot2(-p_slope)*(uv+lens);
  float r = p_thickness;
  float bark = sin(21.0*q.x + p_phase) + 0.5*sin(47.0*q.x+q.y*12.0);
  float rad = r*(0.88-0.19*q.x + 0.035*bark);
  vec2 end = (q-vec2(-0.6,0.0))*vec2(1.6,1.0);
  float cut = length(end)-r;
  float trunk = length(vec2(1.6*max(abs(q.x)-0.6,0.0),q.y))-rad;
  float branch = twig(q, vec2(0.04,0.04), vec2(0.24,0.37), r*0.47);
  branch = min(branch,twig(q,vec2(0.16,0.24),vec2(0.36,0.29),r*0.235));
  branch = min(branch,twig(q,vec2(0.31,-0.045),vec2(0.51,-0.26),r*0.37));
  float wood = max(min(min(trunk, cut),branch),pool+0.022);
  float along = q.y/r + 0.09*sin(8.0*q.x+0.25*bark);
  float knot = length((q-vec2(-0.18,0.024))*vec2(0.57,1.0));
  float grain = sin(14.0*along + 0.6*bark + 3.2*exp(-knot*16.0));
  float grainLine = smoothstep(0.49,0.93,grain);
  float shade = 0.43 + 0.28*clamp(along,-1.0,1.0) + 0.21*grainLine;
  vec3 timber = mix(c1*0.29,c0,shade);
  timber = mix(timber,c1*0.32,0.84*fillw(knot-0.031,0.06));
  float rings = length(end + vec2(0.016,0.012))/r + 0.025*sin(q.y*66.0);
  vec3 heart = mix(c0, c1*0.4,0.61*smoothstep(0.44,0.92,cos(18.0*rings)));
  timber = mix(timber,heart,fillw(cut+0.021,0.1));
  timber = mix(timber,c2,0.09+0.24*smoothstep(0.35,1.18,swell));
  return vec4(inked(timber,wood*2.6),fillw(wood,0.15));
}`,
});
