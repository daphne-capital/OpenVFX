import { defineShape } from '../core/define.ts';

// All passes share a waterline. The two lobes and the little pool beside them
// stay fixed while the reflected sky moves below the surface.
const shore = `
float shoreline(vec2 q) {
  float bay = length((q - vec2(-0.14,0.07))*vec2(0.96,1.05)) - 0.71;
  float toe = length((q - vec2(0.39,-0.16))*vec2(1.0,1.12)) - 0.48;
  float join = max(0.22 - abs(bay-toe),0.0);
  float d = min(bay,toe) - join*join/0.88;
  vec2 st = q * vec2(4.2,3.1) + vec2(p_seed,2.3);
  d += p_bank * (0.27*(vnoise(st)-0.5) + 0.08*(vnoise(2.7*st)-0.5));
  float bead = length((q-vec2(0.67,0.47))*vec2(1.0,0.7))-0.092;
  float drop = length((q+vec2(0.70,0.57))*vec2(1.0,0.65))-0.056;
  return min(d,min(bead,drop));
}`;

const bank = { seed: 1, bank: 0.65 };

export const daybreakPool = defineShape({
  name: 'daybreak-pool',
  about: 'Scalloped wet edge around a sky reflection warming from the far bank.',
  params: { ...bank, dawn: 0.5, drift: 0, lip: 0.08 },
  glsl: `${shore}
vec4 shape(vec2 uv) {
  float d = shoreline(uv);
  float stripe = vnoise(uv * vec2(3.2,16.0) + vec2(p_seed+p_drift,0.0));
  float cloud = vnoise(uv * vec2(2.8,5.3) - vec2(p_drift,0.0));
  float h = uv.y + 0.22*(stripe-0.5) + 0.38*(cloud-0.5);
  float blush = smoothstep(-0.58,0.63,h + 2.5*(p_dawn-0.5));
  vec3 sky = mix(c0,c1,blush);
  float bankShade = smoothstep(-p_lip-0.016,-p_lip+0.005,d);
  float gleam = stroke(d+p_lip,0.021) * smoothstep(0.32,0.63,stripe);
  vec3 water = mix(sky,c2,0.13+0.28*cloud);
  water *= 0.65 + 0.33*stripe + 0.22*h;
  water = mix(water,0.48*c2,bankShade);
  water = mix(water,sky*1.35,gleam);
  return vec4(inked(water,d*1.7),fillw(d,0.24));
}`,
});

export const daybreakSun = defineShape({
  name: 'daybreak-sun',
  about: 'A broken disc and a ladder of wavering highlights on shallow water.',
  params: { ...bank, dawn: 0.5, drift: 0, sun: 0.16, offset: 0.1, chop: 0.04, bands: 9 },
  glsl: `${shore}
vec4 shape(vec2 uv) {
  float shoreD = shoreline(uv);
  float row = uv.y*p_bands + p_drift;
  float ripple = vnoise(vec2(uv.x*4.0+p_seed,row*2.0));
  float x = uv.x - p_offset + p_chop*(0.4+0.6*smoothstep(-0.1,0.4,-uv.y))*(ripple-0.5);
  float y = uv.y - 0.36 + 0.24*p_dawn;
  float radius = p_sun*(0.22+0.78*p_dawn);
  float discD = length(vec2(x,0.65*y)) - radius;
  float line = abs(fract(row+0.16*ripple)-0.5);
  float cut = smoothstep(0.025,0.21,-y);
  float ray = abs(x+0.04*(ripple-0.5)) - radius*(0.36+1.55*ripple) - 0.025;
  float ladder = max(max(ray, (line-0.21)/p_bands),y+radius*1.4);
  float sunD = max(discD,(line*cut-0.26)/p_bands);
  float edge = max(min(sunD,ladder),shoreD+0.075);
  float shine = fillw(edge,0.064);
  float haze = halo(max(discD,0.0),radius*1.7)*fillw(shoreD+0.08,0.1);
  vec3 tint = mix(c1,c0,0.55+0.45*p_dawn);
  return vec4(mix(c2,tint,shine),max(shine,0.48*EDGE*haze));
}`,
});

export const daybreakRipple = defineShape({
  name: 'daybreak-ripple',
  about: 'Offset pairs of concentric wavelets cut off at the wet edge.',
  params: { ...bank, front: 0.2, back: 0.6, spread: 0.35 },
  glsl: `${shore}
float wavelet(vec2 q, float phase) {
  float d = length(q*vec2(1.0,1.18))-phase*p_spread;
  float weight = max(0.028,0.56*PIXEL)*(1.0-0.58*phase);
  float arc = min(abs(d)-weight,abs(d+0.091)-weight*0.62);
  float gap = 0.15-phase+0.13*sin(14.0*q.x+p_seed);
  return max(arc,max(gap,phase-0.91+0.13*sin(17.0*q.y)));
}
vec4 shape(vec2 uv) {
  float a = wavelet(uv-vec2(-0.36,0.14),p_front);
  float b = wavelet(uv-vec2(0.38,-0.28),p_back);
  float d = max(shoreline(uv)+0.055,min(a,b));
  return vec4(mix(c0,c1,smoothstep(-0.18,0.32,uv.y)),fillw(d,0.036));
}`,
});
