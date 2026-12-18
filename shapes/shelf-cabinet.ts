import { defineShape } from '../core/index.ts';

export const shelfFrame = defineShape({
  name: 'shelf-frame',
  about: 'Open cabinet rails with bevelled trim and two short feet.',
  params: { rows: 3, rail: 0.085 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float pitch = 1.54 / p_rows;
  float ledge = abs(fract((uv.y + 0.77) / pitch + 0.5) - 0.5) * pitch;
  float jamb = max(abs(a.x - (0.8 + 0.5 * p_rail)) - max(0.5 * p_rail, 0.56 * PIXEL), a.y - 0.81);
  float lip = max(max(a.x - 0.8 - p_rail, a.y - 0.81), ledge - max(p_rail * 0.43, 0.54 * PIXEL));
  float cap = max(a.x - 0.845 - p_rail, abs(a.y - 0.805) - p_rail * 0.64);
  float foot = max(abs(a.x - 0.74) - 0.10, abs(uv.y + 0.887) - 0.059);
  float frame = min(min(jamb, lip), min(cap, foot));
  float trim = min(abs(a.y - 0.805 - 0.22 * p_rail), abs(a.x - 0.8 - p_rail * 0.72));
  vec3 wood = mix(c0 * (0.76 + 0.13 * uv.x), c1, 0.64 * fillw(trim - 0.12 * p_rail, 0.028));
  return vec4(inked(wood, frame * 3.0), fillw(frame, 0.09));
}`,
});

// Share blink timing between the downlight and the delayed return from the shelf.
const clock = `
  float pitch = 1.54 / p_rows;
  float bay = (0.77 - uv.y) / pitch;
  float row = floor(bay);
  float h = fract(bay);
  float x = abs(uv.x);
  float cyc = fract(U - row * p_phase + p_offset);
  float wave = 1.0 - smoothstep(p_duty * 0.5 - 0.09, p_duty * 0.5 + 0.09, abs(cyc - 0.5));
  float lit = mix(wave, 0.77 + 0.08 * (1.0 - 4.0 * abs(cyc - 0.5)), p_calm);
  float level = lit * p_power;
`;
const timing = { rows: 3, span: 0.64, phase: 0.32, power: 1, duty: 0.51, calm: 0, offset: 0.18 };

export const shelfLight = defineShape({
  name: 'shelf-light',
  about: 'Segmented light strips that throw a widening wash into each shelf bay.',
  params: { ...timing, rail: 0.085, depth: 0.86, bulbs: 6 },
  glsl: `vec4 shape(vec2 uv) {
  if (abs(uv.y) > 0.77 || abs(uv.x) > 0.8) return vec4(0.0);
  ${clock}
  float top = max(0.115, (0.43 * p_rail + 0.036) / pitch);
  float t = clamp((h - top) / p_depth, 0.0, 1.0);
  float beam = mix(p_span, 0.82, t);
  float dist = abs(fract((uv.x / p_span * 0.5 + 0.5) * p_bulbs) - 0.5) * 2.0;
  float stripY = abs(h - top) * pitch;
  float r = max(0.017, PIXEL * 0.56) + 0.017 * level;
  float strip = max(x - p_span, stripY - r);
  float chip = max((dist - 0.58) * p_span / p_bulbs, stripY - r * 0.61);
  vec3 bar = mix(c1 * 0.59, c0, min(1.0, level));
  bar = mix(bar, c2, fillw(chip, 0.024) * (0.16 + 0.84 * lit));
  float lamp = fillw(strip, 0.038);
  float wash;
  vec3 tint;
  if (EDGE < 0.2) {
    float cut = max(x - beam, max(top - h, h - top - p_depth * (0.12 + 0.51 * level)) * pitch);
    tint = mix(c1 * 0.6, c0, 0.35 + 0.52 * step(t, 0.34 * level));
    wash = fillw(cut, 0.12);
  } else {
    float spread = 0.07 + t * 0.22;
    float side = 1.0 - smoothstep(beam - spread, beam + spread, x);
    wash = side * (1.0 - t) * (1.0 - t) * (0.28 + 0.72 * level) * smoothstep(0.025, top, h);
    wash = max(wash, halo(max(strip, 0.0), 0.105) * level * 0.56);
    tint = mix(c0, c1, t);
  }
  return vec4(mix(tint, bar, lamp), max(lamp, wash));
}`,
});

export const shelfReflection = defineShape({
  name: 'shelf-reflection',
  about: 'A reflected pool and thin specular rim along each ledge.',
  params: timing,
  glsl: `vec4 shape(vec2 uv) {
  if (abs(uv.y) > 0.77 || abs(uv.x) > 0.8) return vec4(0.0);
  ${clock}
  if (h < 0.5) return vec4(0.0);
  float width = p_span * (0.47 + 0.63 * level);
  float shelf = abs((h - 0.886) * pitch);
  float pool = length(vec2(x / width, shelf / (0.026 + 0.028 * level)));
  float shine = max(x - 0.94 * width, abs((h - 0.94) * pitch) - max(0.009, PIXEL * 0.48));
  float cover = EDGE < 0.2 ? fillw((pool - 1.0) * 0.042, 0.04) : halo(pool * 0.07, 0.09) * (0.27 + 0.58 * level);
  float line = fillw(shine, 0.021);
  return vec4(mix(c0, c1, 0.61 * line), max(cover, line));
}`,
});
