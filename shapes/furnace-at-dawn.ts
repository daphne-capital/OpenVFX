import { defineShape } from '../core/define.ts';

export const kilnArch = defineShape({
  name: 'kiln-arch',
  about: 'A vaulted firebox with wedge bricks, an inset door and a stepped hearth.',
  params: { mouth: 0.4, heat: 1, morning: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, max(uv.y, 0.0));
  float r = length(q);
  float inner = max(r - p_mouth, -uv.y - 0.29);
  float outer = max(r - p_mouth - 0.2, -uv.y - 0.34);
  float sill = max(abs(uv.x) - p_mouth - 0.265, abs(uv.y + 0.385) - 0.057);
  float d = min(outer, sill);
  float course = uv.y > 0.0 ? atan(q.y, q.x) * 2.86479 : uv.y * 6.0;
  float face = fract(course);
  float joint = smoothstep(0.015, 0.09, min(face, 1.0-face));
  float facet = hash21(vec2(floor(course), PLAY));
  float bevel = smoothstep(-0.045, -0.012, outer);
  float sun = p_morning * smoothstep(-0.15, 0.7, uv.x + uv.y) * bevel;
  float rim = 1.0 - smoothstep(0.012, 0.095, inner);
  vec3 brick = c0 * (0.42 + 0.24*facet + 0.14*face) * (0.38 + 0.62*joint);
  brick = mix(brick, c1, sun * 0.92);
  brick = mix(brick, c2, rim * p_heat * (0.36 + 0.5*joint));
  vec3 pit = c0 * 0.105 + c2 * (0.12 * p_heat);
  vec3 col = mix(brick, pit, fillw(inner, 0.17));
  float lip = smoothstep(-0.42, -0.33, uv.y);
  col = mix(col, mix(c0 * 0.28, c1, 0.58*lip), fillw(sill, 0.12));
  return vec4(inked(col, d*2.0), fillw(d, 0.23));
}`,
});

export const settlingCoals = defineShape({
  name: 'settling-coals',
  about: 'Firelit coal facets cooling from the top down behind a low grate.',
  params: { mouth: 0.4, heat: 1, phase: 0, bars: 5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / p_mouth;
  float y = uv.y + 0.29;
  float arch = length(vec2(uv.x, max(uv.y, 0.0))) - p_mouth;
  float n = vnoise(vec2(4.0*x + p_phase, 7.0*y - T*1.7));
  float fire = (0.31 + p_mouth * (0.25 + 0.83*n - 0.32*x*x)) * p_heat;
  float d = max(max(arch, -y), y - fire);
  vec2 coal = vec2(x*3.5, y*8.5);
  coal += vec2(p_phase + 0.42*coal.y, 0.38*vnoise(vec2(x*8.0,p_phase)));
  vec2 cell = fract(coal) - 0.5;
  float lump = hash21(floor(coal));
  cell += vec2(0.21, -0.18) * (lump-0.5);
  float crust = 1.0 - smoothstep(0.24+0.18*lump, 0.54, max(abs(cell.y),abs(cell.x)*0.8) + 0.31*abs(cell.x+cell.y));
  float base = 1.0 - smoothstep(0.12, 0.25, y + 0.08*lump);
  float temp = clamp(1.18 - y/max(fire,0.001) - 0.31*x*x + 0.3*n, 0.0, 1.0);
  vec3 flame = mix(c0, c1, smoothstep(0.08, 0.7, temp));
  flame = mix(flame, c2, smoothstep(0.65, 1.0, temp));
  flame *= 1.0 - base * crust * (0.45 + 0.53*lump);
  float slat = abs(fract(0.5*x*p_bars + 0.5) - 0.5);
  float metal = (1.0-smoothstep(0.046, 0.085, slat)) * (1.0-smoothstep(0.14,0.16,y));
  flame *= (1.0 - 0.88*metal) * (0.48 + 0.52*p_heat);
  float a = max(fillw(d, 0.14), 0.58 * EDGE * halo(max(0.0,d), 0.32*p_heat+0.001));
  flame = mix(flame, c0, smoothstep(0.0, 0.05, d));
  return vec4(flame, a);
}`,
});

export const daybreak = defineShape({
  name: 'kiln-daybreak',
  about: 'A sun climbing through horizontal strips of dawn haze.',
  params: { radius: 0.21, rise: 0.2, light: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.51, 0.12 + p_rise);
  float r = length(q);
  float d = max(r - p_radius, 0.12 - uv.y);
  float band = abs(fract((uv.y - 0.12)*11.0) - 0.5);
  float cuts = 0.36 - uv.y;
  d = max(d, (cuts*0.86 - band)*0.09);
  float line = max(abs(uv.y - 0.123) - 0.012, abs(uv.x - 0.79) - 0.16*p_light);
  float farLine = max(abs(uv.y - 0.208) - 0.008, abs(uv.x - 0.72) - 0.16*p_light);
  float edge = min(d, min(line, farLine));
  vec3 col = mix(c0, c1, smoothstep(0.12, 0.44, uv.y));
  float air = halo(max(r - p_radius, 0.0), 0.16) * smoothstep(0.07,0.2,uv.y);
  return vec4(mix(c2,col,fillw(edge,0.07)), max(fillw(edge,0.07), 0.42*EDGE*p_light*air));
}`,
});
