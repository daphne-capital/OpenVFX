import { defineShape } from '../core/define.ts';

// The gap at each depth remembers the lip a little earlier: the water already
// over the edge keeps travelling after the last opening at the top seals.
export const spill = defineShape({
  name: 'crust-spill',
  about: 'A folded sheet of water draining from a narrowing spillway.',
  params: { progress: 0, lag: 0.3, flow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float z = (0.75 - uv.y) / 1.56;
  float x = uv.x * 1.1;
  float clock = T * p_flow;
  float drop = sqrt(max(0.0,z) + 0.045) - 0.21;
  float band = x / (0.98 + 0.08*z) + 0.014*sin(11.0*drop - clock*4.0 + 9.0*x);
  float lane = band*7.0 + 2.0*PLAY;
  float h = hash21(vec2(floor(lane),PLAY));
  float fold = abs(fract(lane)-0.5);
  float openGap = 1.07 - 1.24*smoothstep(0.0,1.0,p_progress-p_lag*drop);
  float edge = min(0.99,openGap + 0.055) - 0.018*sin(band*24.0 + 4.0*z + PLAY*9.0);
  float end = 0.94 + 0.04*sin(28.0*band+clock*3.0) - 0.17*pow(fold*2.0,4.0) - 0.08*h;
  float d = max(abs(band)-edge, max(-z-0.05+0.035*band*band, z-end));
  float glint = fract(2.3*drop-clock*(1.5+0.4*h)+h);
  float ridge = smoothstep(0.1,0.48,fold);
  vec3 rgb = mix(c0,c1,0.16+0.62*h+0.19*ridge);
  rgb = mix(rgb,c2,0.88*(1.0-smoothstep(0.045,0.12,abs(fract(lane)-0.32)))*smoothstep(0.4,0.62,glint));
  rgb = mix(rgb,c2,0.82*(1.0-smoothstep(0.01,0.055,abs(z-0.033+0.016*sin(lane*2.4)))));
  rgb = mix(rgb,c1,0.55*smoothstep(0.56,0.94,z));
  return vec4(inked(rgb,d*2.4),fillw(d,0.18));
}`,
});

export const shelf = defineShape({
  name: 'crust-shelf',
  about: 'Two faceted ice shelves meet along a broken seam and sprout tapered icicles.',
  params: { progress: 0, teeth: 14, depth: 1, thickness: 0.26, retreat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x*1.1;
  float y = uv.y*1.4-0.35;
  float ax = abs(x);
  float cell = (0.5*x+0.5)*p_teeth + PLAY;
  float id = floor(cell);
  float h = hash21(vec2(id,PLAY+0.6));
  float t = fract(cell);
  float peak = 0.32+0.36*h;
  float facet = min(t/peak,(1.0-t)/(1.0-peak));
  float lip = 0.045 - 0.06*ax*ax + 0.025*sin(x*8.0+PLAY*5.0);
  float rel = y-lip;
  float gap = 1.07 - 1.24*smoothstep(0.0,1.0,p_progress);
  float front = gap-ax+0.08*abs(rel)-0.038*facet;
  float age = smoothstep(-0.04,0.36,ax-gap);
  float top = p_thickness*(0.83+0.18*facet+0.16*h);
  float base = p_thickness*(0.4+0.23*facet);
  float fang = p_depth*(0.15+0.76*h*h)*age*facet*facet;
  float melt = 1.0-p_retreat;
  float d = max(max(ax-1.0+0.18*abs(rel),front),max(rel-top,-rel-base-fang));
  // Melt starts around the last join and fans out towards the banks.
  float erosion = melt*(0.1+0.37*(1.0-facet)+0.44*(1.0-ax)+0.31*h);
  d = max(d,abs(rel+0.19*fang) - 1.78*p_retreat + erosion);
  vec3 ice = mix(c1,c0,0.24+0.48*step(t,peak)+0.15*h);
  ice = mix(ice,c2,0.85*smoothstep(0.74,0.98,facet));
  float plane = rel/p_thickness;
  float fissure = abs(fract(cell+plane*(0.2+0.09*sin(id)))-0.5);
  vec3 cap = mix(c0,c2,0.34+0.32*step(0.53,h)+0.23*step(0.3+0.45*t,plane));
  cap = mix(cap,c1,0.55*(1.0-smoothstep(0.01,0.045,fissure)));
  ice = mix(ice,cap,smoothstep(0.04,0.105,plane+0.24*facet));
  ice = mix(ice,c2,1.0-smoothstep(0.04,0.14,abs(plane+0.24*facet-0.1)));
  ice = mix(ice,c2,0.95*smoothstep(-0.095,-0.025,front));
  return vec4(inked(ice,2.8*d),fillw(d,0.12));
}`,
});
