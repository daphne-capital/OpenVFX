import { defineShape } from '../core/index.ts';

// Mirrored coordinates keep the sockets aligned, but each fire has its own phase.
const socket = `
float socketPhase(float side) {
  return 6.2831853 * (U + PLAY) + side * 1.17;
}
float socketSwing(float t) {
  return 0.65 * sin(2.0*t) + 0.35 * sin(5.0*t + 0.8);
}
float socketPulse(float t) {
  return 0.65 * sin(3.0*t - 0.6) + 0.35 * sin(7.0*t);
}
`;

export const socketBone = defineShape({
  name: 'socket-bone',
  about: 'Hollow skull with faceted temples, a dental arch and firelight on the brow.',
  params: { heat: 0.72, curl: 1 },
  glsl: `${socket}
vec4 shape(vec2 uv) {
  float t = socketPhase(sign(uv.x));
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 eye = q - vec2(0.245, 0.0);
  float dome = length((q - vec2(0.0, 0.115)) * vec2(1.0, 0.98)) - 0.545;
  dome = max(dome, -q.y - 0.24 + 0.38 * (q.x-0.38));
  float cheek = length((q - vec2(0.353,-0.174)) * vec2(0.88,1.15))-0.153;
  float jaw = max(q.x - 0.306 - 0.16*q.y, abs(q.y+0.33)-0.196);
  float arch = length(vec2(q.x, q.y+0.17))-0.407;
  jaw = max(jaw,arch);
  float d = min(dome,min(cheek,jaw));
  float tooth = abs(mod(q.x,0.115)-0.0575) - 0.048;
  d = max(d, min(tooth,-0.433-q.y+0.12*q.x));
  vec2 e = vec2(eye.x,eye.y - 0.32*eye.x);
  float socketD = length(e*vec2(0.87,1.09))-0.175;
  float nose = max(abs(q.x-0.043) - 0.051 + 0.33*(q.y+0.313), abs(q.y+0.241)-0.079);
  nose = max(nose, length(vec2(q.x-0.046,q.y+0.275))-0.124);
  float hollow = min(nose,socketD);
  float flicker = socketPulse(t);
  float rim = length((e-vec2(0.034*p_curl*socketSwing(t),0.025))*vec2(0.92,1.05));
  float bevel = smoothstep(-0.006,0.02,q.y-0.31*q.x-0.093);
  float facet = smoothstep(0.0,0.012,q.x+0.28*q.y-0.392);
  vec3 bone = mix(c0,c1,0.10 + 0.08*bevel + 0.21*facet);
  float brow = smoothstep(0.13,0.22,q.y)*(1.0-smoothstep(0.34,0.56,q.y));
  bone *= 0.44 + 0.16*bevel + 0.13*smoothstep(-0.1,0.32,q.y) - 0.2*facet - 0.24*brow;
  float spill = (1.0-smoothstep(0.13,0.28+0.035*flicker,rim))*p_heat;
  bone = mix(bone,c1,spill*(0.86+0.13*flicker));
  bone = mix(bone,c2,fillw(socketD-0.024,0.12)*(0.56+0.4*p_heat));
  bone = mix(bone,0.64*c1,0.64*smoothstep(0.35,0.49,-q.y));
  bone = mix(bone,0.082*c0,fillw(hollow,0.10));
  return vec4(inked(bone,d),fillw(d,0.23));
}`,
});

export const socketCast = defineShape({
  name: 'socket-cast',
  about: 'Two moving wedges of shade cast down and out from the socket rims.',
  params: { shadow: 1, curl: 1 },
  glsl: `${socket}
vec4 shape(vec2 uv) {
  float t = socketPhase(sign(uv.x));
  vec2 q = vec2(abs(uv.x),uv.y);
  float fall = -q.y-0.158;
  float reach = p_shadow*(0.37+0.06*socketPulse(t));
  float f = clamp(fall/reach,0.0,1.0);
  float drift = 0.52-0.27*socketSwing(t)*p_curl;
  float x = q.x-0.284-fall*drift;
  float edge = max(abs(x)-0.096+0.034*f*f, max(-fall+0.26*x,fall-reach+0.33*x));
  float notch = abs(x-0.011-f*0.018)-0.043*smoothstep(0.31,0.92,f);
  edge = max(edge,-notch-0.009);
  vec3 shade = mix(c0*0.45,c1*0.24,0.34+0.4*f);
  float coverage = fillw(edge,0.15+0.46*f);
  if (EDGE > 0.2) coverage *= 1.0-smoothstep(0.27,1.0,f);
  else coverage *= fillw(f-0.84,0.1);
  return vec4(inked(shade,edge),coverage);
}`,
});

export const socketCinders = defineShape({
  name: 'socket-cinders',
  about: 'Bright flecks that wink on and off along the edges of each tongue.',
  params: { count: 4, height: 1, curl: 1 },
  glsl: `${socket}
vec4 shape(vec2 uv) {
  float t = socketPhase(sign(uv.x));
  vec2 q = vec2(abs(uv.x)-0.245,uv.y+0.012);
  float h = p_height*(0.488+0.107*socketPulse(t));
  float d = 1.0;
  for (int i=0; i<7; ++i) {
    float j = float(i);
    if (j < p_count) {
      float s = 1.0-2.0*mod(j,2.0);
      float v = 0.45+0.54*fract(0.54+0.382*j);
      float x = 0.072*v + p_curl*v*(0.07*sin(2.0*t-5.7*v)+0.031*sin(4.0*t-8.8*v));
      vec2 a = q-vec2(x+s*(0.16-0.07*v),h*v);
      float r = 0.018+0.013*sin(3.0*t+2.14*j);
      d = min(d,abs(a.x+0.23*a.y)+0.62*abs(a.y)-r);
    }
  }
  return vec4(mix(c0,c1,0.46),fillw(d,0.048));
}`,
});

export const socketFire = defineShape({
  name: 'socket-fire',
  about: 'Forked flames with a sinuous spine, hot base and detached licking tips.',
  params: { height: 1, width: 1, curl: 1 },
  glsl: `${socket}
float tongue(vec2 q, float h, float r, float t, float bend) {
  float v = clamp(q.y/h,0.0,1.0);
  float spine = bend*v + p_curl*v*(0.07*sin(2.0*t-5.7*v)+0.031*sin(4.0*t-8.8*v));
  float taper = (1.0-v)*(1.0+0.27*sin(3.0*t-9.0*v)*v);
  vec2 a = vec2(q.x-spine,min(0.0,q.y));
  return max(length(a)-r*taper,0.32*(q.y-h));
}
vec4 shape(vec2 uv) {
  float t = socketPhase(sign(uv.x));
  vec2 q = vec2(abs(uv.x)-0.245,uv.y+0.012);
  float h = p_height*(0.488+0.107*socketPulse(t));
  float r = 0.129*p_width;
  float d = tongue(q,h,r,t,0.072);
  float fork = tongue(q-vec2(0.079*p_width,0.022),p_height*(0.246+0.078*sin(4.0*t)),0.064*p_width,t+0.51,0.099);
  float spur = tongue(q+vec2(0.074*p_width,0.003),p_height*(0.184+0.048*cos(3.0*t)),0.054*p_width,t+1.2,-0.039);
  d = min(d,min(fork,spur));
  float heart = tongue(q+vec2(0.006,0.028),0.64*h,r*0.66,t,-0.012);
  float wick = tongue(q+vec2(0.003,0.054),0.27*h,r*0.34,t,0.012);
  vec3 flame = mix(c0,c1,fillw(heart,0.12));
  flame = mix(flame,c2,fillw(wick,0.067));
  float alpha = fillw(d,0.105);
  if (EDGE > 0.2) alpha = max(alpha,0.46*halo(max(d,0.0),0.095));
  return vec4(inked(flame,d*2.5),alpha);
}`,
});
