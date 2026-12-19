import { defineShape } from '../core/define.ts';

export const inkBlot = defineShape({
  name: 'grit-ink-blot',
  about: 'An uneven pool of dye with satellite drops, a rolled meniscus and broken reflections.',
  params: { seed: 1, bleed: 0.16, wet: 1, palette: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.12*uv.x);
  vec2 st = q*3.8 + p_seed;
  float n = vnoise(st) - 0.5;
  float tooth = vnoise(st*3.1) - 0.5;
  float d = length(q) - 0.72 + p_bleed*(n + 0.32*tooth);
  d = min(d, length(q-vec2(-0.68,0.25))-0.164);
  d = min(d, length(q-vec2(0.64,-0.27))-0.144);
  d = min(d, length(q-vec2(-0.87,-0.17))-0.063);
  d = min(d, length(q-vec2(-0.76,-0.36))-0.033);
  d = min(d, length(q-vec2(0.82,0.3))-0.083);
  d = min(d, length(q-vec2(0.71,0.49))-0.042);
  d = min(d, length(q-vec2(0.25,-0.8))-0.054);
  float lip = smoothstep(-0.15,-0.04,d) * (1.0-smoothstep(-0.04,0.0,d));
  float wash = smoothstep(-0.45,0.44,n+tooth*0.25+0.2*uv.y);
  vec3 dye = mix(c0,c1,0.06+wash*0.24+lip*0.35);
  dye *= 0.19 + wash*0.17 + lip*0.42;
  // With a supplied palette, preserve its values across the deep fluid, wash and rim.
  vec3 pigment = mix(c0,c1,smoothstep(0.4,0.66,wash));
  pigment = mix(pigment,c2,smoothstep(-0.17,-0.095,d));
  dye = mix(dye,pigment,p_palette);
  float gloss = smoothstep(0.27,0.56,q.y-0.36*q.x+0.19*tooth);
  float shine = fillw(abs(d+0.078)-0.019,0.026)*gloss;
  shine = max(shine,fillw(length((q-vec2(-0.34,0.4))*vec2(0.29,1.0))-0.041,0.046));
  shine = max(shine,fillw(length((q-vec2(-0.13,0.43))*vec2(0.55,1.0))-0.02,0.025));
  return vec4(inked(mix(dye,c2,p_wet*shine),d),fillw(d,0.14));
}`,
});

export const inkSediment = defineShape({
  name: 'grit-ink-sediment',
  about: 'Individually shaded grains caught along the winding path of a pour.',
  params: { seed: 1, front: 0, spread: 0.35, grain: 1, load: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = uv*vec2(21.0,11.76)/p_grain;
  float offset = hash21(vec2(floor(grid.y),p_seed))*4.0;
  grid.x += offset;
  vec2 cell = floor(grid);
  vec2 key = cell + p_seed;
  float luck = hash21(key);
  vec2 center = vec2(0.19)+0.62*vec2(hash21(key+5.8),hash21(key-3.1));
  vec2 q = (cell+center-vec2(offset,0.0))*p_grain/vec2(21.0,11.76);
  float lane = q.y+0.23*q.x-0.08*sin(7.0*q.x+p_seed);
  float reach = min(q.x+0.51,0.51-q.x);
  float bank = length(vec2(min(reach,0.0)*1.8,lane))/p_spread;
  float weight = (1.0-smoothstep(0.08,1.12,bank))*p_load;
  float arrival = q.x + bank*0.16 + luck*0.12;
  float show = smoothstep(arrival,arrival+0.16,p_front);
  float radius = (0.23+0.21*hash21(key+1.3))*show;
  vec2 f = fract(grid)-center;
  float d = length(f)-radius;
  vec3 grain = mix(c0,c1,hash21(key-1.7)*0.74);
  grain = mix(grain,c2,0.6*smoothstep(-0.05,0.24,f.y-f.x));
  grain *= 0.65+0.35*smoothstep(-0.22,0.06,f.y);
  float a = fillw(d*0.04,0.012)*step(luck,weight)*step(0.01,radius);
  return vec4(grain,a);
}`,
});
