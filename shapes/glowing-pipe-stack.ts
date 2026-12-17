import { defineShape } from '../core/define.ts';

export const pipeGlass = defineShape({
  name: 'stack-pipe-glass',
  about: 'A shaded tube with a reflective upper surface and a deep inner bore.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float d = max((abs(uv.x) - .903) * ASPECT, abs(y) - .52);
  float rim = smoothstep(.27, .45, y);
  vec3 rgb = mix(c0 * (.65 - .46*y), c1 * (.58 + .46*y), rim);
  float seam = abs(uv.x + .3 + y * .16);
  float sheen = fillw(abs(y - .398) - .046, .06);
  float glint = max(fillw(seam - .072,.08), fillw(abs(seam-.12)-.016,.04));
  rgb = mix(rgb, c2, max(sheen * .94, glint * .46 * smoothstep(.05,.3,y)));
  return vec4(inked(rgb, d), fillw(d,.18));
}`,
});

export const pipeCurrent = defineShape({
  name: 'stack-pipe-current',
  about: 'Rounded surges with trailing light inside the bore and a spill around the glass.',
  params: { phase: 0, cycles: 3, waves: 2, breadth: .28, wake: .5, spill: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float tick = p_phase + U * p_cycles;
  float s = fract(tick - (x * .56 + .5) * p_waves + .22) - .22;
  float y = uv.y - .038 * sin(6.283185 * (tick - x * 1.7));
  float along = s / (s < 0. ? .094 : p_wake);
  float bulb = max(0., 1. - along * along);
  float r = p_breadth * (.26 + .74 * bulb);
  float d = max((abs(x) - .89) * ASPECT, abs(y) - r);
  float hot = fillw(length(vec2(along, y/p_breadth)) - .56, .5);
  vec3 rgb = mix(c0, c1, bulb);
  rgb = mix(rgb, c2, hot);
  if (p_spill > .5) {
    float a = halo(max(d, 0.), .41) * (.12 + .4 * bulb) * p_power;
    return vec4(c1, a);
  }
  return vec4(rgb, fillw(d,.15));
}`,
});

export const pipeCoupling = defineShape({
  name: 'stack-pipe-coupling',
  about: 'Paired end fittings with bevels, compression rings and a lit groove.',
  params: { span: .16 },
  glsl: `vec4 shape(vec2 uv) {
  float x = (abs(uv.x) - .938) / p_span + 1.;
  float y = uv.y;
  float belt = max(fillw(abs(x - .18) - .14,.08), fillw(abs(x - .88) - .1,.08));
  float edge = min(x, 1.-x) * p_span * ASPECT;
  float h = .585 + belt * .102;
  float d = max(max(-edge, abs(y)-h), (abs(y)-h-edge+.074)*.707);
  float shade = .63 + .38*y + .24*belt;
  vec3 rgb = mix(c0, c1, .84*belt) * shade;
  rgb = mix(rgb, c2, .73 * fillw(abs(y - .34) - .07, .1));
  rgb = mix(rgb, c0 * .18, fillw(abs(x - .55) - .155,.08));
  rgb = mix(rgb, c1, fillw(abs(x - .55) - .094,.05));
  return vec4(inked(rgb, d), fillw(d,.13));
}`,
});
