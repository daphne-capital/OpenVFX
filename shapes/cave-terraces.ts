import { defineShape } from '../core/define.ts';

// Both halves of a ledge use the same gently scalloped waterline.
const rim = `
float shore(float x, float seed) {
  return 0.45 - 0.40 * sqrt(max(0.0, 1.0 - x*x))
    + 0.048 * sin(8.0*x + seed) + 0.027 * sin(17.0*x - seed) + 0.011 * sin(34.0*x + seed);
}`;

export const grotto = defineShape({
  name: 'terrace-grotto',
  about: 'Recessed cave wall with long calcite teeth above the spring.',
  params: { seed: 0, overhang: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float seam = vnoise(vec2(x*13.0+p_seed, y*1.3));
  float ridges = vnoise(vec2(x*32.0+p_seed, y*2.0));
  float rock = 0.65*seam + 0.35*ridges;
  float roof = 0.94 - 0.35*x*x - 0.11*rock;
  float wall = abs(x) - 0.88 + 0.12*y + 0.18*y*y + 0.11*rock;
  float d = max(wall,max(y-roof,-y-0.77+0.12*x*x+0.08*rock));
  float tooth = 1.0 - abs(2.0*fract(11.5*x + 0.33*seam)-1.0);
  float lip = roof - (0.07 + tooth*tooth*(0.06+0.42*seam))*p_overhang;
  float arch = min(y-lip,0.17-wall);
  float band = smoothstep(-0.04,0.06,arch);
  float mouth = smoothstep(0.37,0.82,abs(x)+0.16*rock);
  vec3 stone = mix(c0,c1,0.62*rock) * (0.13 + 0.34*mouth + 0.2*band);
  stone += c2 * (0.04 + 0.24*band + 0.12*mouth)*ridges*ridges;
  stone += c1 * (1.0-smoothstep(0.0,0.022,abs(arch))) * 0.37;
  return vec4(inked(stone,d),fillw(d,0.11));
}`,
});

export const calciteShelf = defineShape({
  name: 'calcite-shelf',
  about: 'Fluted flowstone beneath a scalloped rimstone dam.',
  params: { seed: 1, cut: 1 },
  glsl: `${rim}
vec4 shape(vec2 uv) {
  float x = uv.x / 0.94;
  float top = shore(x, p_seed);
  float h = top - uv.y;
  float groove = vnoise(vec2(x * 23.0 + p_seed, h * 1.8));
  float flute = vnoise(vec2(x * 8.0 + p_seed, h * 0.6));
  float lip = 0.44 + 0.34 * flute + 0.14 * groove;
  float d = max(abs(x) + max(h,0.0) * 0.23 - 1.0, max(-h-0.04, h - p_cut * lip));
  float streak = smoothstep(0.33,0.78,groove) * (0.4 + 0.6*flute);
  vec3 rock = mix(c0, c1, 0.15 + 0.48*streak) * (0.30 + 0.44*flute);
  rock *= 1.0 - 0.56*smoothstep(0.10,0.70,h);
  rock = mix(rock, c1, 1.0 - smoothstep(0.06,0.11 + 0.20*streak,h));
  rock = mix(rock, c2, 1.0 - smoothstep(0.012,0.065,h));
  return vec4(inked(rock,d),fillw(d,0.18));
}`,
});

export const rimstonePool = defineShape({
  name: 'rimstone-pool',
  about: 'A tier of water with ripples spreading from the incoming fall and light on the far bank.',
  params: { seed: 1, inlet: 0, tide: 0, gleam: 1, fronts: 3 },
  glsl: `${rim}
vec4 shape(vec2 uv) {
  float x = uv.x / 0.94;
  float bank = 0.45 + 0.36 * sqrt(max(0.0,1.0-x*x)) + 0.03*sin(12.0*x-p_seed);
  float front = shore(x,p_seed);
  float d = max(abs(x)-1.0,max(uv.y-bank,front-uv.y));
  float y = uv.y-0.45;
  float radius = length(vec2((uv.x-p_inlet)*1.25, y*2.7));
  float bend = sin(15.0*x + p_seed + 6.283185*p_tide) * 0.025;
  float crest = cos(6.283185*(radius*p_fronts - 2.0*p_tide + bend));
  float sheen = sin(37.0*y + 3.0*sin(6.0*x+p_seed) + 6.283185*p_tide);
  float shine = 0.5 + 0.5*cos(6.283185*p_tide + p_seed - 3.0*x + 0.55*sheen);
  vec3 water = mix(c0,c1,clamp(0.52 - y + 0.15*sheen + 0.15*crest,0.0,1.0));
  float glint = smoothstep(0.60,0.98,crest)*exp(-1.7*radius) + smoothstep(0.73,0.98,sheen)*shine;
  float edge = 1.0-smoothstep(0.015,0.065,-d);
  vec3 reflection = mix(c2,1.7*c1,1.0-smoothstep(0.20,0.56,max(max(c2.r,c2.g),c2.b)));
  water = mix(water,reflection,clamp(p_gleam*(glint + edge*(0.28+0.66*shine)),0.0,1.0));
  return vec4(water,fillw(d,0.12));
}`,
});

export const caveSpill = defineShape({
  name: 'cave-spill',
  about: 'A veil of striped water curling over a lip and breaking into a foot of white water.',
  params: { phase: 0, seed: 1, gleam: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 0.50 - uv.y * 0.76;
  float wave = 6.283185*p_phase;
  float x = uv.x * 1.24 + 0.09*sin(p_seed + 3.5*t + wave) + 0.06*sin(4.0*t + p_seed);
  float column = x * (1.0 + 0.35*sin(3.14*t));
  float strand = sin(column*17.0 + p_seed + 0.55*sin(wave-5.0*t));
  float stripe = 0.5 + 0.5*cos(column*8.0 + p_seed + strand*0.52);
  float run = sin(8.0*t-wave*2.0 + 0.65*strand + 2.0*stripe);
  float side = abs(column) - 0.68 - 0.07*run;
  float d = max(side,max(-t+0.08*column*column,t-1.0+0.055*strand));
  float froth = length(vec2(uv.x*1.40,(t-0.97)*6.0)) - 0.82 + 0.09*strand + 0.05*run;
  d = min(d,froth);
  vec3 stream = mix(c0,c1,0.18 + 0.64*stripe + 0.15*run);
  float light = smoothstep(0.55,1.0,run) * stripe + 0.28*smoothstep(0.4,0.85,strand);
  light += (1.0-smoothstep(-0.4,0.0,froth)) * (0.66+0.31*run);
  vec3 foam = mix(c2,1.9*c1,1.0-smoothstep(0.20,0.56,max(max(c2.r,c2.g),c2.b)));
  return vec4(mix(stream,foam,clamp(light*p_gleam,0.0,1.0)),fillw(d,0.12));
}`,
});
