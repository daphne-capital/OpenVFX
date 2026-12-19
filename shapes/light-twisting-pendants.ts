import { defineShape } from '../core/define.ts';

export const pendantGlass = defineShape({
  name: 'pendant-glass',
  about: 'Fluted blown glass with a ribbed cap and a glowing hairpin filament.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = (uv.y + 0.13) / 0.78;
  float w = 0.78 - 0.19 * y - 0.08 * y * y;
  vec2 q = vec2(uv.x / w, y);
  float r = length(q);
  float glass = (r - 1.0) * 0.72;
  float cap = max(abs(uv.x) - 0.305 - 0.04 * cos(uv.y * 60.0), abs(uv.y - 0.755) - 0.173);
  float lip = max(abs(uv.x) - 0.41, abs(uv.y - 0.594) - 0.055);
  float metal = min(cap, lip);
  float d = min(glass, metal);
  float face = asin(clamp(q.x / sqrt(max(0.001, 1.0-y*y)), -1.0, 1.0));
  float flute = cos(6.0 * (face - p_turn) + 1.7 * y);
  float shine = 0.18 + 0.65 * (1.0-smoothstep(0.35,1.0,r)) + 0.15 * flute;
  if (EDGE < 0.2) shine = floor(shine * 4.0) * 0.25;
  vec3 col = mix(c1, c0, shine);
  col = mix(col, c2, 0.65 * (1.0 - smoothstep(0.1, 0.68, r)));
  vec2 pin = vec2(abs(q.x) - 0.19, q.y+0.08);
  float wire = abs(length(vec2(pin.x + 0.19, min(pin.y, 0.0))) - 0.19);
  float filament = max(wire - max(0.053, PIXEL * 0.68), pin.y - 0.77);
  col = mix(col, c2, fillw(filament, 0.07));
  float band = smoothstep(-0.34, -0.11, uv.x) * (1.0 - smoothstep(-0.11, 0.23, uv.x));
  vec3 brass = mix(c1, c0, band * (0.56 + 0.37 * cos(uv.y * 60.0)));
  if (lip < 0.0) brass = mix(c0,c2,band);
  col = mix(col, brass, fillw(metal, 0.17));
  return vec4(inked(col, d), fillw(d, 0.48));
}`,
});

export const pendantAura = defineShape({
  name: 'pendant-aura',
  about: 'A soft light pool or a crown of short rays around the bulb.',
  params: { angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float beam = pow(0.5 + 0.5 * cos(8.0 * atan(uv.y,uv.x + 0.0001) + p_angle), 2.5);
  float ray = max(0.56-r, r-0.48-0.41*beam);
  float a = EDGE < 0.2 ? fillw(ray,0.08) : 0.53*halo(r,0.53) + 0.2*beam*halo(r,0.42);
  return vec4(mix(c0,c1,smoothstep(0.1,0.7,r)),a);
}`,
});
