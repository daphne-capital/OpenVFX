import { defineShape } from '../core/define.ts';

/** The same footprint clips the cast shadow, receding meniscus and window reflection. */
export const shadowSheen = defineShape({
  name: 'shadow-sheen',
  about: 'Broken reflections in a film of water that retreats into the hollows of a shaded surface.',
  params: { layer: 0, wet: 1, span: 1, rough: 1, gloss: 1, travel: 0, plates: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y -= 0.11 * q.x;
  vec2 seed = vec2(p_grain, PLAY * 5.0);
  float pools = vnoise(q * vec2(3.7, 4.4) + seed);
  float grit = vnoise(q * vec2(9.0, 13.0) - seed);
  float ripple = (pools - 0.5) * 0.16 + (grit - 0.5) * 0.06;
  float contour = length(q * vec2(1.0,1.18)) + p_rough * ripple;
  contour += 0.055 * sin(q.x * 9.0 + p_grain) * q.y;
  float edge = contour - 0.81 * p_span;
  float bevel = edge;
  float bend = 0.0;
  if (p_plates > 0.0) {
    vec2 grid = q * vec2(3.0, 2.2);
    vec2 pitch = vec2(1.0, 1.73205);
    vec2 a = mod(grid + pitch * 0.5, pitch) - pitch * 0.5;
    vec2 b = mod(grid, pitch) - pitch * 0.5;
    vec2 cell = dot(a,a) < dot(b,b) ? a : b;
    vec2 h = abs(cell);
    float seam = max(h.x, dot(h, vec2(0.5,0.866025))) - 0.47;
    bevel = mix(edge, max(edge, seam * 0.36), p_plates);
    bend = (cell.x * 0.32 + dot(cell,cell) * 0.35) * p_plates;
  }
  if (p_layer < 0.5) {
    float shade = smoothstep(-0.68,0.38,q.y - q.x * 0.42 + ripple);
    vec3 body = mix(c0,c1,0.08 + 0.2 * shade) * (0.53 + p_plates * 0.35);
    body = mix(body, c2 * 0.65, p_plates * smoothstep(-0.064,0.0,bevel) * shade);
    return vec4(inked(body,bevel),fillw(bevel,0.32));
  }
  // Thin patches go matte first. The low spots retain a bright lip even after the reflection splits.
  float height = 0.36 * contour + 0.23 * q.x + 0.46 * pools + 0.21 * grit;
  float dry = height + 0.19 - p_wet * 1.42;
  float film = max(bevel + 0.028,dry * 0.42);
  float cover = fillw(film,0.095);
  float lip = smoothstep(-0.055,-0.006,film);
  float ray = q.x - 0.46 * q.y + 0.15 * q.y * q.y + ripple * 0.7 + bend - p_travel;
  if (p_layer < 1.5) {
    float sky = smoothstep(-0.55,0.54,q.y + ripple - q.x * 0.21);
    vec3 water = mix(c0,c1,smoothstep(0.2,0.65,sky + ripple));
    water = mix(water, c2, 0.72 * smoothstep(0.73,0.95,sky));
    water *= 0.47 + 0.29 * sky;
    water = mix(water,c2,lip * (0.46 + 0.38 * sky));
    return vec4(water,cover);
  }
  float width = p_gloss * (0.095 + 0.046 * pools);
  float band = min(abs(ray) - width, abs(ray - width * 1.68) - width * 0.23);
  float gleam = fillw(band,0.1);
  float rim = lip * smoothstep(0.31,0.63,grit + 0.25 * q.y);
  float stripe = max(gleam,rim);
  vec3 shine = mix(c0,c1,0.28 + 0.56 * smoothstep(-0.25,0.45,q.y + ripple));
  shine = mix(shine,c2,max(rim,smoothstep(0.4,0.95,gleam) * smoothstep(0.16,0.66,pools)));
  return vec4(shine,cover * stripe);
}`,
});

export const sheenBead = defineShape({
  name: 'sheen-bead',
  about: 'A lens of water with a reflected pin light and a curved caustic at the foot.',
  params: { tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(p_tilt,0.0);
  float d = length(uv) - 0.84;
  float arc = fillw(abs(length(q + vec2(0.0,0.08)) - 0.65) - 0.095,0.18) * smoothstep(0.1,0.55,-q.y);
  float dotLight = fillw(length(q - vec2(-0.27,0.32)) - 0.23,0.2);
  vec3 tint = mix(c0 * 0.5,c1,0.25 - uv.y * 0.23 + 0.45 * arc);
  return vec4(inked(mix(tint,c2,dotLight),d),fill(d));
}`,
});
