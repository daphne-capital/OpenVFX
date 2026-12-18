import { defineShape } from '../core/index.ts';

// Compress the spacing at the sides as the splints wrap around the shade.
export const caneShade = defineShape({
  name: 'cane-shade',
  about: 'Interlaced cane with alternating overpasses and two cord-bound lips.',
  params: { rows: 5, reed: 0.23, bend: 0.2, phase: 0, heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y + 0.065 * (1.0 - uv.x * uv.x);
  float side = 0.84 - p_bend * y * y;
  float x = uv.x / side;
  float edge = max(abs(uv.x) - side, abs(y) - 0.71);
  float arc = x * (0.82 + 0.18 * x*x);
  vec2 grid = vec2(arc, y * 1.28) * p_rows;
  grid += 0.036 * sin(grid.yx * 2.3 + p_phase);
  vec2 cell = floor(grid + 0.5);
  vec2 q = grid - cell;
  float over = mod(cell.x + cell.y, 2.0);
  vec2 dist = (abs(q) - vec2(p_reed * 0.79, p_reed)) / (p_rows * 1.25);
  float cane = min(dist.x, dist.y);
  float upright = mix(step(dist.x, 0.0), step(0.0, dist.y), over);
  float fiber = mix(q.y, q.x, upright);
  float across = mix(q.x, q.y, upright);
  float ridge = 0.5 + 0.5 * cos(13.0 * fiber - 0.6);
  float under = mix(1.0 - over, over, upright) * exp(-16.0 * across * across);
  float cord = abs(abs(y) - 0.664) - 0.046;
  float binding = 0.5 + 0.5 * cos(arc * 87.0 - y * 29.0);
  float d = max(edge, min(cord, min(cane, side - abs(uv.x) - 0.045)));
  float rim = 1.0 - smoothstep(-0.008, 0.008, cord);
  float relief = mix(0.26 + 0.6 * ridge - 0.27 * under, 0.47 + 0.37 * binding, rim);
  vec3 straw = mix(c1, c0, clamp(relief, 0.0, 1.0));
  float backlight = p_heat * exp(-2.4 * dot(uv,uv));
  vec3 col = straw * (0.32 + 0.39 * relief + 0.12 * x);
  col = mix(col, c2, backlight * (0.18 + 0.42 * ridge));
  return vec4(inked(col, d * 5.0), fillw(d, 0.055));
}`,
});

export const wickerMist = defineShape({
  name: 'wicker-mist',
  about: 'A breathing pool of light feathered by slowly circulating banks of mist.',
  params: { phase: 0, heat: 0.6, curl: 0.2, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 turn = vec2(cos(p_phase), sin(p_phase));
  vec2 v = uv * vec2(1.0, 1.13);
  float cloud = fbm(uv * 3.8 + p_seed + turn * 0.67);
  float eddy = vnoise(uv * 8.0 - turn + cloud * 2.0);
  float r = length(v) + p_curl * (0.61 - cloud - 0.28 * eddy);
  float d = r - (0.39 + 0.26 * p_heat);
  vec3 tint = mix(c1, c0, smoothstep(0.0, 0.46, r));
  tint = mix(tint, c2, smoothstep(0.47, 0.94, r));
  float a = halo(max(0.0, d + 0.21), 0.4) * (1.0 - smoothstep(0.8, 0.97, length(uv)));
  if (EDGE < 0.2) {
    a = fill(d);
    tint = mix(tint, c1, 0.32 * fill(d + 0.16));
  }
  return vec4(tint, a);
}`,
});
