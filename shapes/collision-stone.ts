import { defineShape } from '../core/define.ts';

export const collisionStone = defineShape({
  name: 'collision-stone',
  about: 'Chipped rock with sloping facets, three impact pits and an incandescent fracture edge.',
  params: { ore: 0, heat: 0, chip: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * (1.22 + 0.62*p_chip) * vec2(1.0, 1.0 + 0.36 * p_chip);
  vec2 offset = vec2(p_ore, 2.1 + p_ore);
  float grain = vnoise(9.0*p + offset);
  float ridge = vnoise(3.6*p + offset);
  float a = max(abs(p.x + 0.17*p.y) - 0.70, abs(p.y - 0.08*p.x) - 0.68);
  float b = max(abs(dot(p,vec2(0.80,0.60)) - 0.07) - 0.71, abs(dot(p,vec2(-0.52,0.85)) + 0.05) - 0.70);
  float d = max(a,b) + (ridge-0.5)*0.24 + (grain-0.5)*0.11 + p_chip*0.22*p.x;
  float key = dot(p,vec2(-0.45,0.76)) + 0.42*(ridge-0.5);
  float face = 0.12 + 0.32*step(-0.15,key) + 0.26*step(0.2,key) + 0.26*step(0.48,key);
  vec3 rock = mix(c0,c1,face) * (0.54 + 0.34*grain);
  vec2 pit = p + vec2(0.21, -0.14);
  float bowl = min(length(pit*vec2(1.0,1.19))-0.23, min(length(p-vec2(0.32,-0.19))-0.145,length(p-vec2(0.23,0.37))-0.09));
  bowl += (grain-0.5)*0.053;
  rock *= 1.0 - 0.53*fillw(bowl,0.15)*(1.0-p_chip);
  float lip = fillw(abs(bowl-0.02)-0.024,0.06) * (1.0-p_chip);
  rock = mix(rock,c1,0.72*lip);
  float edge = smoothstep(-0.17,0.0,d);
  float vein = fillw(abs(ridge-0.48)-0.045,0.10);
  float melt = p_heat * max(vein, max(0.55*p_chip, smoothstep(-0.42,0.0,d)));
  vec3 stone = mix(rock,c2,clamp(0.4*edge + melt,0.0,1.0));
  return vec4(inked(stone,d*1.6),fillw(d,0.48));
}`,
});
