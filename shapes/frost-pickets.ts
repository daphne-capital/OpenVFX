import { defineShape } from '../core/index.ts';

// Each bay is a little higher and shorter as the fence recedes to the right.
export const frostPickets = defineShape({
  name: 'frost-pickets',
  about: 'Two rails behind chamfered pickets with a snowy cap and two inset pegs.',
  params: { thickness: 0.11, snow: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 2.5;
  float bay = clamp(floor(x + 0.5), -2.0, 2.0);
  float dx = (x - bay) * 0.4;
  float h = 0.77 - 0.047 * bay;
  float y = uv.y - bay * 0.042;
  float crest = h + 0.018 * cos(4.0 * bay) - 0.63 * abs(dx);
  float plank = max(abs(dx) - p_thickness, max(-h - y, y - crest));
  float railY = uv.y - 0.042 * x;
  float rail = max(abs(uv.x) - 0.966, abs(abs(railY) - 0.32 * (0.77 - 0.047 * x)) - 0.072);
  float cap = max(abs(dx) - p_thickness - 0.022, max(crest - p_snow - y + 0.014 * sin(dx * 43.0 + bay), y - crest - 0.04));
  float d = min(min(plank, rail), cap);
  vec3 paint = mix(c1, c2, 0.38 + 0.44 * step(0.0, railY));
  if (plank < 0.0) {
    float bevel = smoothstep(-p_thickness, -p_thickness + 0.04, dx);
    paint = mix(c0, c1, 0.22 + bevel * 0.59 + 0.1 * sin(49.0 * dx + 2.5 * y));
    float peg = length(vec2(dx, abs(y) - 0.32 * h)) - 0.028;
    paint = mix(paint, c2, fillw(peg, 0.03));
  }
  if (cap < 0.0) paint = c2;
  return vec4(inked(paint, d), fillw(d, 0.12));
}`,
});

// Wind-carried grains between the bands, clipped to a travelling wavefront.
export const snowVeil = defineShape({
  name: 'snow-veil',
  about: 'Uneven lines of windblown grains racing along the length of a gust.',
  params: { density: 0.5, size: 0.1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float across = (uv.x + 1.0) * 0.5;
  float front = smoothstep(0.0, 0.18, U * 1.92 - across);
  float rear = 1.0 - smoothstep(0.0, 0.2, U * 1.92 - 0.72 - across);
  vec2 pt = vec2(uv.x - p_phase, uv.y + 0.085 * sin(5.0 * uv.x - 2.0 * p_phase));
  vec2 grid = pt * vec2(9.0, 7.0);
  vec2 cell = floor(grid) + PLAY * 21.0;
  float r = hash21(cell);
  vec2 offset = vec2(hash21(cell + 9.2), hash21(cell - 3.7)) - 0.5;
  vec2 q = fract(grid) - 0.5 - offset * 0.46;
  float rad = p_size * (0.52 + 0.65 * r) * front * rear * smoothstep(0.0, 0.22, 1.0 - abs(uv.y));
  float d = length(q * vec2(0.79, 1.25)) - rad;
  float a = (r < p_density && rad > 0.01) ? fillw(d / 8.0, 0.02) : 0.0;
  return vec4(mix(c0, c1, r), a);
}`,
});
