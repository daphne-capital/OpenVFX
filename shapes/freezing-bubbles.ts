import { defineShape } from '../core/define.ts';

export const soapFilm = defineShape({
  name: 'freezing-soap-film',
  about: 'A tinted soap membrane with a broad crescent of reflected colour along the lower lip.',
  params: { lip: 0.1, flat: 0, highlight: 0.085, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.9;
  float lower = dot(uv, vec2(0.46, -0.89));
  float lip = p_lip * (1.0 + 0.7 * lower * lower);
  float band = fillw(-d - lip, 0.14);
  float shine = smoothstep(0.3, 0.86, lower) * smoothstep(0.89, 1.0, 1.62 - r);
  vec3 film = mix(c0, c1, 0.36 + 0.32 * uv.x + 0.23 * uv.y);
  film = mix(film, c0, band * 0.82);
  film = mix(film, c2, shine * 0.82 + 0.22 * band);
  float body = 0.19 + 0.43 * r * r + 0.15 * shine;
  float coverage = p_flat > 0.5 ? 1.0 : mix(body, 0.98, band);
  vec2 q = rot2(p_tilt) * vec2(uv.x * 0.8 + uv.y * 0.6, uv.y * 0.8 - uv.x * 0.6);
  float arc = max(abs(r - 0.685) - p_highlight, max(abs(q.x) - 0.22, -q.y));
  float bead = length(q - vec2(0.39, 0.55)) - p_highlight * 0.8;
  float glint = fillw(min(arc, bead), 0.1);
  return vec4(inked(mix(film, c2, glint), d), fillw(d, 0.2) * max(coverage, glint));
}`,
});

export const rimeFront = defineShape({
  name: 'bubble-rime-front',
  about: 'A serrated ice front leaves translucent prism faces and a six-armed fern of rime behind it.',
  params: { frost: 0, bearing: 0, vein: 0.04, flat: 0, lip: 0.1, crystal: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_bearing) * uv;
  float edge = q.y + 0.19 * abs(fract(q.x * 3.5 + 0.2) - 0.5) * 2.0
             + 0.1 * abs(fract(q.x * 8.0) - 0.5) - mix(-1.0, 1.24, p_frost);
  float cap = max(length(uv) - (0.9 - p_lip * 0.82), edge);
  // Fold into a single 60-degree sector and mirror the two barbs at each node.
  float sector = mod(atan(q.y, q.x + 0.00001) + 0.523599, 1.047198) - 0.523599;
  vec2 b = vec2(cos(sector), abs(sin(sector))) * length(q);
  float w = max(p_vein, PIXEL * 0.48);
  float stem = max(b.y - w, b.x - 0.73);
  float fork = max(abs(b.x - b.y - 0.32) * 0.707 - w * 0.8, b.y - 0.175);
  float tip = max(abs(b.x - b.y - 0.51) * 0.707 - w * 0.7, b.y - 0.115);
  float twig = min(stem, min(fork, tip));
  float fern = fillw(max(twig, length(q) - 0.77 * p_crystal), 0.075);
  float cuts = step(0.29, b.x - b.y) + step(0.53, b.x + b.y) + step(0.69, b.x);
  float facet = 0.12 + 0.14 * cuts + 0.16 * step(0.0, sector);
  vec3 ice = mix(c0, c1, facet);
  float gleam = max(fern, fillw(-edge - 0.055, 0.08));
  ice = mix(ice, c2, gleam);
  float a = p_flat > 0.5 ? 1.0 : mix(0.58, 1.0, gleam);
  return vec4(ice, a * fillw(cap, 0.1));
}`,
});
