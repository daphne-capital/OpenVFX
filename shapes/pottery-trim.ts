import { defineShape } from '../core/define.ts';

// All three layers follow the same wheel-thrown profile, including the lip of the exposed clay.
const profile = `
float belly(vec2 q) {
  float z = q.y + 0.035;
  float r = 0.755 - 0.64*z*z - 0.275*smoothstep(0.14, 0.56, q.y)
          + 0.155*smoothstep(0.52, 0.77, q.y);
  return max(abs(q.x)-r, max(q.y-0.735, -0.747-q.y+0.24*q.x*q.x));
}`;

export const thrownJar = defineShape({
  name: 'thrown-jar',
  about: 'Wheel-thrown ceramic urn with an open rolled rim, a foot and curved glaze ridges.',
  params: { grain: 0 },
  glsl: `${profile}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float lip = length(vec2(x*0.33, y-0.733))-0.144;
  float mouth = length(vec2(x*0.212, y-0.766))-0.074;
  float foot = max(abs(x)-0.478, abs(y+0.731-0.18*x*x)-0.067);
  float d = min(min(belly(uv), lip), foot);
  float v = y - 0.225*x*x;
  float side = abs(x + 0.185 - 0.36*y*y);
  float lightness = 1.0-smoothstep(0.12,0.82,side);
  float ridge = min(abs(v-0.346),abs(v+0.572));
  float grain = sin(119.0*v + 1.5*sin(9.0*x+p_grain));
  vec3 clay = mix(c1,c0,0.14+0.7*lightness+0.045*grain);
  clay *= 0.62 + 0.32*smoothstep(-0.72,0.28,v);
  clay = mix(clay,c1*0.56,stroke(ridge,0.061));
  clay = mix(clay,c2,stroke(ridge-0.025,0.018));
  float spec = length(vec2(0.64*(x+0.37-0.85*y*y), 0.31*(y-0.188)));
  clay = mix(clay,1.28*c0+0.19*c2,0.8*fillw(spec-0.044,0.14));
  float beads = length(vec2(mod(x+0.054,0.108)-0.054,v-0.278));
  clay = mix(clay,c2,fillw(beads-0.016,0.035));
  clay = mix(clay,mix(c1,c0,lightness),fillw(foot,0.1));
  clay = mix(clay,mix(c0,c2,0.7*lightness),fillw(lip,0.12));
  clay = mix(clay,c1*0.28,fillw(mouth,0.07));
  return vec4(inked(clay,d),fillw(d,0.35));
}`,
});

const seam = `${profile}
float edgeOfGlaze(vec2 q, float h) {
  float nick = vnoise(q*29.0+vec2(p_grain,0.0))-0.5;
  float front = abs(q.x) - p_open + 0.082*nick + h*0.16;
  return max(max(front,abs(h)-p_band),belly(q)+0.009);
}`;
const controls = { grain: 0, open: 0.85, band: 0.208 };

export const nightGlaze = defineShape({
  name: 'night-glaze',
  about: 'A curved inlay emerges between two chipped clay edges with a bright double border.',
  params: controls,
  glsl: `${seam}
vec4 shape(vec2 uv) {
  float h = uv.y+0.14-0.275*uv.x*uv.x;
  float d = edgeOfGlaze(uv,h);
  float rim = p_band-abs(h);
  float cloud = vnoise(vec2(uv.x*4.0+p_grain,h*13.0+uv.x*4.0-1.4*U));
  vec3 sky = mix(c0*0.12,c1*0.48,cloud*cloud);
  sky = mix(sky,c2,stroke(rim-0.025,0.032));
  sky = mix(sky,c1,stroke(rim-0.058,0.012));
  float peel = max(abs(uv.x)-p_open+0.08,0.0);
  sky = mix(sky,c2,0.95*smoothstep(0.0,0.08,peel));
  return vec4(inked(sky,d*3.8),fillw(d,0.1));
}`,
});

export const lunarFrieze = defineShape({
  name: 'lunar-frieze',
  about: 'A crescent flanked by two trains of alternating four-point stars and tiny pinpricks of light.',
  params: { ...controls, stars: 3, moon: 0.125, gleam: 0 },
  glsl: `${seam}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float h = uv.y+0.14-0.275*x*x;
  float r = p_moon;
  vec2 q = vec2(uv.x,h);
  float moon = max(length(q)-r, r*0.92-length(q-r*vec2(0.47,0.32)));
  float pitch = (0.715-r)/p_stars;
  float cell = floor((x-r)/pitch);
  float dx = x-r-(cell+0.5)*pitch;
  float beat = 0.5+0.5*cos(cell*3.14159);
  float shine = 1.0-smoothstep(0.0,0.2,abs(p_gleam-x));
  vec2 a = abs(vec2(dx,h));
  float s = min(pitch*0.48,p_band-0.067)*(0.76+0.24*beat+0.18*shine);
  float star = max(max(a.x,a.y)*0.48+min(a.x,a.y)-s*0.48, r-x);
  float pin = length(vec2(dx+pitch*0.49,abs(h)-0.46*p_band))-max(0.014,PIXEL*0.58);
  float marks = min(moon,min(star,max(pin,r-x)));
  float clipD = edgeOfGlaze(uv,h);
  float mask = fillw(max(marks,clipD),0.05);
  vec3 metal = max(c0,c1)*0.85 + mix(c0,c1,0.5+0.4*sin(16.0*h+1.4))*0.43;
  metal += shine*(0.48*c2+0.26*c0);
  float bloom = EDGE*0.48*halo(max(marks,0.0),0.052)*fillw(clipD,0.12);
  return vec4(metal,max(mask,bloom));
}`,
});
