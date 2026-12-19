import { defineShape } from '../core/define.ts';

/** A curved flight feather. The sloping cuts follow the grain of the vane. */
export const flightQuill = defineShape({
  name: 'flight-quill',
  about: 'Split flight feather with a bare quill and a travelling highlight.',
  params: { bend: 0.24, grain: 0, flash: 0, crest: 0, root: 1.28, padding: 1.16 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y*p_padding*(p_root+1.0) - p_root;
  float t = clamp((y + 0.94) / 1.88, 0.0, 1.0);
  float x = uv.x*p_padding - p_bend * (4.0*t*(1.0-t) - 0.42);
  float v = clamp((t - 0.12) / 0.88, 0.0, 1.0);
  float breadth = 0.68 * pow(max(0.0,4.0*v*(1.0-v)),0.64) * (1.20 - 0.47*v);
  float side = step(0.0,x);
  float a = abs(x) * mix(0.94,1.24,side);
  float line = t - 0.17*a - 0.055*a*a + 0.04*side;
  float split = abs(fract(4.7*line + p_grain + 0.3*side) - 0.5);
  float notch = (1.0-smoothstep(0.0,0.145,split)) * smoothstep(0.09,0.49,a);
  float vane = max(a - breadth + 0.58*notch, 1.88*(0.12-t));
  float stem = abs(x) - mix(0.097,0.023,t);
  float d = max(min(vane,stem),abs(y)-0.94);
  float ribs = smoothstep(0.62,0.98,fract(19.0*line+p_grain));
  float wave = 1.0-smoothstep(0.015,0.18,abs(t-p_crest));
  vec3 paint = mix(c0,c1,clamp(0.16+0.54*side+0.21*ribs+0.2*t,0.0,1.0));
  paint = mix(paint,c2,0.24*p_flash + 0.58*wave);
  paint = mix(paint,c2,max(fillw(stem,0.06),0.73*smoothstep(0.83,0.92,line)));
  return vec4(inked(paint,d*1.8),fillw(d,0.34));
}`,
});

/** Planes break along a fault that opens into a luminous lozenge. */
export const faultStone = defineShape({
  name: 'fault-stone',
  about: 'Chipped stone with an asymmetric crown and a branching seam of light.',
  params: { heat: 0.5, fissure: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float crown = max(y - 0.77 - 0.24*x, y - 0.86 + 0.19*x);
  float side = max(x + 0.20*y - 0.78, -x - 0.17*y - 0.81);
  float foot = max(-y - 0.75 - 0.19*x, -y - 0.78 + 0.11*x);
  float cut = max(abs(x+0.08*y)+0.71*y-1.01,abs(x-0.07*y)-0.88*y-1.08);
  float d = max(max(crown,foot),max(side,cut));
  float bevel = max(max(crown+0.24,side+0.19),max(foot+0.27,cut+0.24));
  float face = 0.13 + 0.18*step(x,0.12-0.46*y) + 0.12*step(0.18,y+0.31*x);
  float rim = 0.12+0.59*step(side,crown)+0.23*step(0.0,y-x);
  float light = mix(face,rim,step(0.0,bevel)) + 0.08*vnoise(uv*13.0+PLAY);
  float path = 0.12 - 0.46*y + 1.39*max(y-0.30,0.0) - 1.24*max(-y-0.19,0.0);
  float crack = abs(x-path);
  float branch = abs(y+0.03-0.31*x+0.85*max(x-0.40,0.0)-0.87*max(-x-0.34,0.0));
  float jewel = abs(x-0.08)*1.42 + abs(y) - 0.17 - 0.13*p_heat;
  float seam = min(jewel,min(crack,branch*1.31)-p_fissure*(0.35+0.8*p_heat));
  vec3 rock = mix(c0,c1,clamp(light,0.0,1.0));
  rock *= 0.58 + 0.31*p_heat + 0.12*step(foot,crown);
  float lip = smoothstep(-0.085,-0.035,d);
  rock = mix(rock,c1,p_heat*0.54*halo(max(seam,0.0),0.21));
  rock = mix(rock,c2,fillw(seam,0.08)*(0.48+0.52*p_heat));
  rock = mix(rock,0.34*c0,lip*0.84);
  return vec4(inked(rock,d),fillw(d,0.35));
}`,
});

export const stoneRadiance = defineShape({
  name: 'stone-radiance',
  about: 'A soft pool of light or a scalloped sunburst in flat art.',
  params: { heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y,uv.x+0.0001);
  float ray = pow(abs(cos(7.0*a)),6.0);
  float edge = r - (0.48+0.22*ray)*(0.80+0.47*p_heat);
  vec3 col = mix(c0,c1,smoothstep(0.22,0.84,r));
  float mask = EDGE > 0.2 ? halo(r,0.42+0.14*p_heat)*(1.0-smoothstep(0.82,0.99,r)) : fill(edge);
  return vec4(inked(col,edge),mask);
}`,
});
