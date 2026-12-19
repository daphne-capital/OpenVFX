import { defineShape } from '../core/define.ts';

// Each pass samples the same wood coordinates. A ridge can split around the knot,
// but the hot lip and the carbon left behind it cannot slide off that ridge.
export const barkChar = defineShape({
  name: 'bark-char',
  about: 'Split bark plates, the deepening carbon tracks and the fire moving up their edges.',
  params: { pass: 0, grain: 4, bend: 1, seed: 1, front: 0, depth: 0.19, heat: 0.5, reveal: 1, flicker: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 st = uv + vec2(p_seed, 0.7*p_seed);
  float rough = vnoise(st * vec2(26.0, 13.0));
  float relief = vnoise(st * vec2(9.0, 3.8));
  float rag = vnoise(st * vec2(17.0, 4.0));
  vec2 knot = (uv - vec2(0.31*sin(p_seed), 0.24*cos(p_seed))) * vec2(1.25,0.79);
  float radius = length(knot);
  float warp = 0.13*(relief-0.5) + 0.045*(rough-0.5) + 0.055*sin(5.2*uv.y + p_seed);
  float x = uv.x + p_bend*warp - knot.x*0.72*exp(-radius*radius*19.0);
  float fiber = x*p_grain + 0.35*rag + 0.23*p_seed;
  float split = abs(fract(fiber + 0.5)-0.5);
  float fine = abs(fract(fiber*2.0 + 0.24*relief + 0.5)-0.5);
  float fork = 0.5*fine + 0.26*smoothstep(0.25,0.69,relief);
  float line = min(split, fork);
  float knotLine = abs(radius - 0.113 - 0.018*rough)*p_grain;
  line = min(line, knotLine);
  float edge = max(abs(uv.x + 0.31*warp) - 0.82 + 0.16*uv.y*uv.y, abs(uv.y) - 0.81 + 0.16*uv.x*uv.x);
  edge += 0.16*(rag-0.5) + 0.075*(rough-0.5) + 0.07*split;
  float erosion = 0.79 - 1.55*p_reveal - 0.38*(rag-0.5) - 0.15*(rough-0.5);
  edge = max(edge, erosion - 0.57*uv.y);
  float mask = fillw(edge,0.06);
  float thickness = p_depth * (0.60 + 0.66*rag + 0.34*(rough-0.5));
  float groove = (line-thickness)/p_grain;
  float delay = 0.38*abs(x) + 0.23*(vnoise(vec2(x*6.0+p_seed,0.8*uv.y))-0.5);
  // Hold the delay almost constant down each vein, letting neighbours catch separately.
  delay += 0.48*(vnoise(vec2(fiber*1.64,p_seed))-0.5);
  float age = p_front - uv.y - delay;
  if (p_pass < 0.5) {
    float bevel = smoothstep(0.04,0.31,line);
    float rim = 1.0-smoothstep(0.025,0.081,abs(fract(fiber+0.5)-0.69));
    float rings = 1.0-smoothstep(0.0,0.09,abs(fract(3.0*fiber)-0.5));
    vec3 wood = mix(c0,c1,smoothstep(0.23,0.72,relief));
    wood = mix(wood,c2,0.48*rim + 0.13*rings);
    wood *= (0.16 + 0.35*bevel + 0.14*rag + 0.09*rough) * (1.0-0.55*uv.x*uv.x);
    return vec4(inked(wood,edge*2.0),mask);
  }
  if (p_pass > 2.5) {
    // Freshly exposed inner bark catches light on one side of each split.
    float side = fract(fiber + 0.5) - 0.5;
    float ridge = abs(side - thickness - 0.059) - 0.062;
    float peel = max(ridge/p_grain,0.18*(0.46-rag));
    float hot = 1.0-smoothstep(0.0,0.75,abs(age));
    vec3 cutWood = c0*(0.42 + 0.27*rough + 0.31*hot);
    return vec4(cutWood,mask*fillw(peel,0.03));
  }
  if (p_pass < 1.5) {
    float cut = max(groove, -age);
    float lip = smoothstep(0.5,1.0,line/max(0.01,thickness));
    vec3 ash = mix(c1,c0,lip);
    return vec4(ash*(0.035+0.09*rough+0.26*lip*rag),mask*fillw(cut,0.05));
  }
  float flick = p_flicker*0.12*(vnoise(st*vec2(16.0,5.0)-vec2(0.0,6.0*T))-0.5);
  float t = (age + flick)/p_heat;
  float fire = smoothstep(-0.38,0.16,t)*(1.0-smoothstep(0.23,1.1,t));
  float ember = 0.5*smoothstep(0.43,0.73,rough)*(1.0-smoothstep(0.65,1.9,t))*smoothstep(0.2,0.65,t);
  float burn = max(fire,ember);
  float dist = (line-thickness*1.24*burn)/p_grain;
  float center = 1.0-smoothstep(0.015,0.19,line);
  vec3 coal = mix(c1,c0,smoothstep(0.18,0.76,burn+0.15*center));
  coal = mix(coal,c2,center*smoothstep(0.65,1.0,burn));
  float body = fillw(dist,0.048)*smoothstep(0.01,0.16,burn);
  float spill = EDGE*0.52*burn*halo(max(dist,0.0),0.12);
  return vec4(coal,mask*max(body,spill));
}`,
});
