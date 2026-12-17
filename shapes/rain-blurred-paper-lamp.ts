import { defineShape } from '../core/index.ts';

// A bead on the pane has a fixed centre. Its footprint swells and recedes as
// water collects. The shade and the caustic use the same lens coordinates.
const pane = `
vec3 lens(vec2 uv) {
  vec2 pos = uv * p_grid;
  vec2 cell = floor(pos);
  float key = hash21(cell + vec2(13.0, 7.0) * PLAY);
  float phase = 6.2831853 * (key + U * (1.0 + floor(2.0 * key)));
  float wet = 0.72 + p_motion * 0.28 * sin(phase);
  vec2 centre = vec2(key, hash21(cell + vec2(2.3, 5.4) + PLAY)) * 0.44 + 0.28;
  vec2 q = (fract(pos) - centre) / (p_bead * wet * (0.48 + 0.52 * key));
  q.x *= 1.28 + 0.38 * clamp(q.y, -1.0, 1.0);
  return vec3(q, key);
}
`;

export const paperLantern = defineShape({
  name: 'wet-paper-lantern',
  about: 'Ribbed paper shade, binding caps and hanging tassel seen through wet glass.',
  params: { grid: 4, bead: 0.19, motion: 1, blur: 0.06, ribs: 9, breadth: 0.46 },
  glsl: pane + `
float boxDist(vec2 v, vec2 b) {
  vec2 d = abs(v) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec3 bead = lens(uv);
  float wet = 1.0 - smoothstep(0.15, 2.15, length(bead.xy));
  vec2 v = uv - p_blur * wet * bead.xy;
  float y = v.y + 0.015;
  vec2 a = vec2(v.x / p_breadth, y / 0.56);
  float curve = y + 0.055 * (1.0 - a.x * a.x) * (1.0 - y);
  float rib = abs(fract(curve * p_ribs + 0.5) - 0.5);
  float skin = (length(a * a) - 1.0) * 0.21 - 0.008 * sin(3.14159 * rib);
  skin = max(skin, abs(y) - 0.501);
  float cap = boxDist(vec2(v.x, abs(y) - 0.519), vec2(p_breadth * 0.68, 0.042)) - 0.008;
  float cord = boxDist(vec2(v.x, v.y - 0.686), vec2(0.012, 0.155));
  float knot = length(vec2(v.x, y + 0.622)) - 0.048;
  float fringe = boxDist(vec2(v.x, y + 0.736), vec2(0.048 - 0.23 * (y + 0.736), 0.088));
  float trim = min(min(cap, cord), min(knot, fringe));
  float d = min(trim, skin);
  float haze = p_blur * (0.24 + 1.3 * wet);
  float hot = length(a * vec2(1.18, 0.86));
  vec3 lit = mix(c2, c0, smoothstep(0.05, 0.88, hot));
  lit = mix(lit, c1, 0.73 * smoothstep(0.66, 1.19, hot));
  float seam = 1.0 - smoothstep(0.025, 0.095 + 1.7 * haze, rib);
  lit = mix(lit, c1 * 0.54, seam * (0.56 - 0.34 * wet));
  vec3 band = mix(c1 * 0.31, c0, 0.55 * (1.0 - smoothstep(0.002, 0.012, abs(abs(y) - 0.5))));
  if (y < -0.57) band = mix(c1, c0, 0.5 + 0.38 * sin(v.x * 158.0));
  vec3 paint = mix(lit, band, 1.0 - smoothstep(-0.006, 0.006 + haze, trim));
  float opacity = EDGE > 0.2 ? 1.0 - smoothstep(-haze, haze + 0.006, d) : fillw(d, 0.35);
  return vec4(inked(paint, d), opacity);
}`,
});

export const rainyBloom = defineShape({
  name: 'rainy-bloom',
  about: 'Light scattered into a soft pool and defocused discs by the wet pane.',
  params: { spread: 0.78, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv * vec2(1.04, 0.92));
  float pool = max(0.0, 1.0 - r / p_spread);
  vec2 p = uv * 3.2;
  float h = hash21(floor(p) + PLAY);
  float d = length(fract(p) - 0.5 - 0.22 * vec2(sin(36.0*h), cos(22.0*h))) - 0.08 - 0.19*h;
  float disc = 1.0 - smoothstep(-0.06, 0.12, d);
  float breath = 0.86 + 0.14 * p_motion * sin(6.2831853 * (U + h));
  vec3 color = mix(c0, c1, disc * 0.76);
  if (EDGE < 0.2) return vec4(color, fillw(d / 3.2, 0.08) * step(r, p_spread * breath));
  return vec4(color, pool * (1.12 + 1.35 * disc) * breath);
}`,
});

export const rainOnGlass = defineShape({
  name: 'rain-on-lamp-glass',
  about: 'Fine impacts spread into little wet rings on the pane in front of the light.',
  params: { rate: 7, radius: 0.25, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pos = uv * p_rate;
  vec2 id = floor(pos);
  float seed = hash21(id + PLAY * 17.0);
  vec2 centre = 0.26 + 0.48 * vec2(seed, hash21(id + PLAY + 3.4));
  vec2 q = (fract(pos) - centre) * vec2(1.25, 0.83);
  float age = fract(U * 2.0 + seed);
  float reach = mix(0.53, 1.0 - (1.0 - age) * (1.0 - age), p_motion);
  float d = abs(length(q) - p_radius * reach) - 0.069 * (1.0 - reach);
  float edge = smoothstep(0.62, 0.91, length(uv));
  float ripple = fillw(d / p_rate, 0.016);
  float bead = fillw((length(q) - 0.095 * (1.0 - reach)) / p_rate, 0.014);
  float mask = (1.0 - edge) * (1.0 - smoothstep(0.65, 1.0, reach));
  vec3 color = mix(c0, c1, smoothstep(-0.1, 0.1, q.y));
  return vec4(color, max(ripple, bead) * (EDGE < 0.2 ? step(0.41, mask) : mask));
}`,
});

export const lampBeads = defineShape({
  name: 'lamp-beads',
  about: 'Pear-shaped lenses catch a bright inverted crescent and a pin of lamplight.',
  params: { grid: 4, bead: 0.19, motion: 1, flare: 0.5 },
  glsl: pane + `vec4 shape(vec2 uv) {
  vec3 bead = lens(uv);
  vec2 q = bead.xy;
  float r = length(q);
  float edge = length(uv);
  float shine = pow(0.5 + 0.5 * cos(6.2831853 * (bead.z + U * 2.0)), 4.0) * p_motion;
  float span = p_bead / p_grid;
  float face = fillw((r - 1.0) * span, span);
  float lip = smoothstep(0.24, 0.76, r) * smoothstep(-0.28, 0.44, -q.y + 0.3*q.x);
  vec2 glint = q - vec2(-0.31, 0.39);
  float dotLight = fillw((length(glint) - 0.32) * span, span * 0.32);
  vec2 star = abs(glint) * vec2(0.84, 0.51);
  float rays = max(0.0, 1.0 - 6.0 * star.x * star.y - length(star) / (0.33 + p_flare * shine));
  float light = max(dotLight, rays * shine);
  vec3 color = mix(c0 * 0.64, c1, lip);
  color = mix(color, c2, max(light, lip * 0.31));
  float alpha = EDGE < 0.2 ? face : face * (0.4 + 0.51 * smoothstep(0.36, 0.94, r));
  return vec4(color, max(alpha, light) * (1.0 - smoothstep(0.79, 0.96, edge)));
}`,
});
