import { defineShape } from '../core/define.ts';

// Use the same bedding planes and faults for the rock, its shadow and the exposed lips.
export const cliffBeds = defineShape({
  name: 'cliff-beds',
  about: 'A faulted escarpment with widening shadow bands and broken mineral lips.',
  params: { layer: 0, fault: 1, count: 5, slope: 0.12, rough: 0.6, span: 0.4, lip: 0.09, light: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float f = p_fault;
  float tooth = vnoise(uv * vec2(23.0, 14.0) + f) - 0.5;
  float cut = x + 0.11*y + 0.11*abs(y+0.1) + tooth*0.048*p_rough;
  float column = cut*3.65 + f + 0.26*sin(8.0*cut + f) + 0.12*abs(4.0*y + x) * p_rough;
  float block = floor(column);
  float facet = fract(column);
  float face = hash21(vec2(block, f));
  // Sample the crest at a fixed height so a leaning fault cannot leave floating rock tips.
  float crest = x + 0.2;
  float shelf = crest*3.65 + f + 0.26*sin(8.0*crest + f) + 0.12*abs(3.0+x)*p_rough;
  float peak = 0.81 - 0.13*x - 0.34*max(0.0,x-0.16) - 0.11*abs(x+0.25);
  peak += p_rough*((hash21(vec2(floor(shelf),f))-0.5)*0.26 - 0.17*abs(fract(shelf)-0.5) + 0.065*(vnoise(vec2(x*27.0,f))-0.5));
  float base = -0.82 + 0.08*abs(x) + 0.05*x + p_rough*(0.045*tooth - 0.09*face);
  float side = 0.83 - 0.13*y - 0.055*abs(y-0.18) + p_rough*(0.075*tooth + 0.025*floor(3.0*y));
  float rim = max(max(y-peak,base-y),abs(x)-side);
  float edge = fillw(rim,0.12);
  float bend = 0.11*abs(x+0.21) - 0.075*abs(x-0.28);
  float bedding = y - p_slope*x + p_rough*(bend + 0.075*(face-0.5) + 0.054*tooth);
  float freq = p_count/1.64;
  float bed = bedding*freq + 0.5 + 0.15*fract(f);
  float band = fract(bed)-0.5;
  float grain = hash21(vec2(floor(bed), f));
  float wide = p_span * (0.44 + 0.12*grain) + 0.024*tooth;
  float plane = 0.38 + 0.37*face + 0.15*step(facet,0.31) - 0.22*step(0.87,facet);
  if (p_layer < 0.5) {
    vec3 rock = mix(c1,c0,0.12 + 0.76*step(0.34,facet));
    rock = mix(rock,c2,0.13 + 0.24*grain + 0.18*step(0.73,facet));
    float top = 1.0 - smoothstep(0.0,0.06,peak-y);
    float shade = plane + 0.09*tooth + 0.10*y + 0.13*band;
    vec3 col = mix(rock*max(0.13,shade),c0,0.55*top);
    return vec4(inked(col*p_light,2.0*rim),edge);
  }
  if (p_layer < 1.5) {
    float d = (abs(band)-wide)/freq;
    float bevel = smoothstep(-0.055,0.0,d);
    vec3 shadow = mix(c0,c1,0.05 + 0.13*face + 0.16*bevel);
    shadow = mix(shadow,c2,0.06 + 0.1*grain);
    return vec4(shadow*(0.07 + 0.15*plane + 0.11*bevel)*p_light,edge*fillw(d,0.09));
  }
  float flake = vnoise(vec2(x*8.0 + f, floor(bed)*7.1));
  float thickness = p_lip * (0.55 + 0.7*flake);
  float seam = max(wide-band,band-wide-thickness)/freq;
  float chip = (0.3-flake)*0.26;
  vec3 lip = mix(c2,c0,0.72+0.24*face);
  lip = mix(lip,c1,0.3*step(0.7,facet));
  return vec4(lip*(0.58+0.4*flake)*p_light,edge*fillw(max(seam,chip),0.05));
}`,
});
