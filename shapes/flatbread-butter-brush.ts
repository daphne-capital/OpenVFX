import { defineShape } from '../core/define.ts';

export const griddleBread = defineShape({
  name: 'griddle-bread',
  about: 'Hand-stretched flatbread with a rolled crust and scattered toasted air pockets.',
  params: { grain: 1, toast: 1, depth: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.035) / p_depth);
  vec2 grain = vec2(p_grain, p_grain * 0.31);
  float edge = (vnoise(q * 4.3 + grain) - 0.5) * 0.093 + (vnoise(q * 12.0 + grain) - 0.5) * 0.032;
  float rim = length(q) - 0.895 + edge;
  float base = length(q + vec2(0.0, 0.115)) - 0.887 + edge;
  float d = min(rim, base);
  float flour = vnoise(q * 18.0 + grain);
  float crumb = vnoise(q * 53.0 + grain);
  vec2 grid = q * 4.1 + grain;
  vec2 cell = floor(grid);
  float seed = hash21(cell);
  vec2 local = fract(grid) - 0.5 + (vec2(hash21(cell + 1.7), hash21(cell + 3.8)) - 0.5) * 0.36;
  float bubble = length(local * vec2(0.93, 1.15)) - (0.07 + 0.22 * seed) + (flour - 0.5) * 0.11;
  float burn = (1.0 - smoothstep(-0.11, 0.045, bubble)) * smoothstep(0.13, 0.58, seed);
  float freckle = smoothstep(0.72, 0.94, crumb) * smoothstep(0.42, 0.8, flour);
  vec3 toast = c1 * 0.38;
  float shade = 0.18 + 0.56 * (1.0 - smoothstep(-0.64, 0.34, q.y + 0.13 * (flour - 0.5)));
  vec3 dough = mix(mix(c0, c1, shade), c2, 0.28 + 0.20 * flour + 0.19 * q.y) * (0.84 + crumb * 0.14);
  dough *= 0.91 + 0.09 * q.y + 0.12 * smoothstep(-0.24, -0.09, rim);
  dough = mix(dough, toast, 0.42 * smoothstep(-0.085, -0.012, rim));
  dough += c2 * (0.13 * (1.0 - smoothstep(0.02, 0.12, abs(bubble))) * seed);
  dough = mix(dough, toast, clamp((burn + freckle * 0.55) * p_toast, 0.0, 1.0));
  vec3 side = toast * (0.94 + 0.42 * flour + 0.12 * crumb);
  return vec4(inked(mix(side, dough, fillw(rim, 0.16)), d * 1.65), fillw(d, 0.18));
}`,
});

export const butterSwipe = defineShape({
  name: 'butter-swipe',
  about: 'A wet pass with broken comb tracks, a leading bead and a travelling reflection.',
  params: { progress: 0, span: 0.7, band: 0.15, bend: 0.04, dir: 1, stripes: 9, shine: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_dir / p_span;
  float y = (uv.y - p_bend * (1.0 - x*x)) / p_band;
  float lane = (y * 0.5 + 0.5) * p_stripes;
  float h = hash21(vec2(floor(lane), p_phase));
  float ridge = sin(6.28318 * lane + 0.42 * sin(5.0 * x + p_phase));
  float teeth = 0.20 * h + 0.032 * ridge;
  float endX = p_progress * 2.0 - 1.0;
  float ends = max(-x - 1.0 + teeth, x - endX + (1.0 - h) * 0.16) * p_span;
  float border = (abs(y) - 1.04 + 0.10 * sin(10.0 * x + p_phase) + 0.23 * x*x) * p_band;
  float d = max(border, ends + 0.054 * y*y);
  float wet = smoothstep(0.48, 0.94, ridge) * smoothstep(0.45, 0.8, vnoise(vec2(x * 5.0, lane + p_phase)));
  float bead = 1.0 - smoothstep(0.0, 0.05, abs(x - endX + 0.12));
  float sweep = 1.0 - smoothstep(0.0, 0.25, abs(x + y * 0.16 - fract(U * 1.7 + p_phase) * 2.8 + 1.4));
  vec3 oil = mix(c0, c1, 0.08 + 0.10 * h) * (0.95 + 0.055 * ridge);
  oil = mix(oil, c2, clamp((wet * 0.86 + sweep * (0.24 + 0.19 * ridge) + bead * 0.44) * p_shine, 0.0, 0.94));
  return vec4(oil, fillw(d, 0.062) * smoothstep(0.0, 0.07, p_progress));
}`,
});

export const pastryBrush = defineShape({
  name: 'pastry-brush',
  about: 'A rounded handle with a hanging hole, crimped ferrule and a fan of flexing bristles.',
  params: { flex: 0, tufts: 9 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + 0.39 - 0.46 * (x + 0.87) - p_flex * smoothstep(-0.88, -0.41, x);
  float handle = length(vec2(x - clamp(x, -0.12, 0.70), y)) - 0.192 - 0.063 * smoothstep(0.18, 0.68, x);
  float hole = length(vec2(x - 0.73, y)) - 0.072;
  handle = max(handle, -hole);
  float collar = max(abs(x + 0.23) - 0.177, abs(y) - 0.52 + 0.22 * (x + 0.40));
  float fan = 0.52 + 0.25 * clamp(-x - 0.4, 0.0, 0.5);
  float strand = (y / fan + 1.0) * 0.5 * p_tufts;
  float seam = abs(fract(strand) - 0.5);
  float tip = -0.87 + hash21(vec2(floor(strand), 2.0)) * 0.053 + 0.028 * seam;
  float hair = max(max(tip - x, x + 0.36), abs(y) - fan);
  hair = max(hair, min((seam - 0.44) * 0.14, -x - 0.52));
  float d = min(handle, min(collar, hair));
  vec3 wood = mix(c1 * 0.52, c1, smoothstep(-0.19, 0.1, y));
  wood = mix(wood, c2, 0.38 * (1.0 - smoothstep(0.01, 0.045, abs(y - 0.08))));
  vec3 metal = mix(c1 * 0.32, c2, 0.56 + 0.41 * cos(9.0 * y - 1.6));
  metal *= 1.0 - 0.46 * (1.0 - smoothstep(0.008, 0.026, abs(abs(x + 0.23) - 0.117)));
  vec3 bristle = mix(c0, c2, 0.25 + 0.4 * smoothstep(-0.72, -0.45, x)) * (1.0 - 0.72 * seam);
  bristle = mix(bristle, c0, 0.85 * (1.0 - smoothstep(-0.78, -0.68, x)));
  vec3 paint = mix(mix(wood, bristle, fillw(hair, 0.1)), metal, fillw(collar, 0.11));
  return vec4(inked(paint, d * 1.65), fillw(d, 0.085));
}`,
});
