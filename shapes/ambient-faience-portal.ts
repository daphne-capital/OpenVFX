// A tiled gateway for architectural ambience: a tall portal with a pointed-arch niche and two slim towers, and a
// soft bar for shadows and pools of light.
import { defineShape } from '../core/define.ts';

/**
 * A tiled facade seen from the front: a tall block with a pointed-arch niche, flanked by two slim towers, all covered
 * in small glazed tiles. Everything below `lit` (a share of the block's height from its base) is in glaze colour and
 * everything above it is grey, so animating `lit` from 0 to 1 climbs the light up the facade.
 * Units are real: the quad is centred on the block and its half-height must be at least `h`.
 */
export const faiencePortal = defineShape({
  name: 'faience-portal',
  about:
    'A tiled gateway: tiles c0, trim and tower caps c1, bands and niche c2. Below the share `lit` of its height it is in ' +
    'colour, above it grey. w and h are half the block width and height in units, tower the tower offset from the block edge.',
  params: { w: 1.1, h: 2, tower: 0.55, lit: 1, tint: 1, tiles: 1, shine: 1 },
  glsl: `float sdBox(vec2 q, vec2 b) { vec2 d = abs(q) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
vec4 shape(vec2 uv) {
  vec2 u = uv * SIZE;
  float K = 1.0 / max(SIZE.x, SIZE.y);
  float h = p_h;
  float tw = 0.16 + 0.1 * p_w;
  float tx = p_w + p_tower + tw;
  float th = h * 0.86;
  // The block, the two slim towers (a little lower, with a cap), and the niche cut into the block.
  float body = sdBox(u, vec2(p_w, h));
  vec2 tp = vec2(abs(u.x) - tx, u.y);
  float tower = sdBox(tp + vec2(0.0, h - th), vec2(tw, th));
  float capD = sdBox(tp - vec2(0.0, 2.0 * th - h + 0.05 * h), vec2(tw * 1.4, 0.07 * h));
  float outer = min(min(body, tower), capD) * K;
  float aw = p_w * 0.52;
  float y0 = h * 0.12;
  float rad = aw * 1.7;
  float lens = max(length(u - vec2(aw - rad, y0)) - rad, length(u - vec2(rad - aw, y0)) - rad);
  float niche = min(sdBox(u - vec2(0.0, (y0 - h) * 0.5), vec2(aw, (y0 + h) * 0.5)), max(lens, y0 - u.y));
  // How lit this point is, by its height from the base: below the light's edge in colour, above it grey.
  float up = (u.y + h) / (2.0 * h);
  float lit = 1.0 - smoothstep(p_lit - 0.07, p_lit + 0.01, up);
  // Tiles: a grid of small squares, each a little different, with grout lines between.
  float n = 3.0 * p_tiles + 1.0;
  vec2 g = u * n;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float cell = hash21(id);
  float grout = 1.0 - fillw(sdBox(f, vec2(0.42)) * K / n * 3.0, 0.1);
  vec3 tile = mix(c0, mix(c0, c1, 0.5), step(0.86, cell));
  tile = mix(tile, c2, 0.28 * cell);
  tile *= 1.0 - 0.1 * p_shine + 0.1 * p_shine * sin(U * 6.2831853 * 2.0 + cell * 6.2831853);
  tile = mix(tile, c2, grout * 0.55);
  // Bands of deep colour across the block and the towers.
  float band = step(0.8, fract(up * 5.0 + 0.1));
  tile = mix(tile, c2, 0.5 * band);
  float inNiche = fillw(niche * K, 0.3);
  vec3 deep = mix(c2, c0, 0.16 + 0.12 * cell);
  deep = mix(deep, c2, grout * 0.5);
  vec3 col = mix(tile, deep, inNiche);
  // A gold line round the niche and a gold cap on each tower.
  col = mix(col, c1, stroke(niche * K, (0.04 + 0.02 * p_w) * K));
  col = mix(col, c1, fillw(capD * K, 0.1));
  // Unlit: the same tiles turned to grey. Lit: their colour, as strongly as tint says.
  float grey = col.r * 0.299 + col.g * 0.587 + col.b * 0.114;
  vec3 dull = col * 0.0 + (grey * 0.78 + 0.05);
  col = mix(dull, col, clamp(lit * p_tint, 0.0, 1.0));
  return vec4(inked(col, outer), fill(outer));
}`,
});

/** A soft-edged bar, for the long shadow of a tower or a pool of light on the ground. */
export const lightBar = defineShape({
  name: 'light-bar',
  about: 'A rounded bar of c0 that fills the quad, with the theme\'s edge. round is the corner radius as a share of the shorter half-side.',
  params: { round: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 u = uv * SIZE;
  vec2 hb = SIZE * 0.9;
  float r = clamp(p_round, 0.0, 1.0) * min(hb.x, hb.y);
  vec2 q = abs(u) - hb + vec2(r);
  float d = (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r) / sqrt(SIZE.x * SIZE.y);
  return vec4(c0, fill(d));
}`,
});

/**
 * Slanting rays of sunlight: `n` parallel stripes spread over `span` units, leaning by `lean` radians from straight
 * down, drawn c0 at their top and c1 at their foot. `reveal` grows them from the top down, 0 to 1.
 */
export const sunRays = defineShape({
  name: 'sun-rays',
  about: 'Parallel slanting stripes of light: c0 at the top, c1 at the foot. n of them over span units, leaning lean radians from vertical, each width units wide; reveal 0..1 grows them from the top.',
  params: { n: 3, span: 4, lean: 0.4, width: 0.2, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 u = uv * SIZE;
  float K = 1.0 / max(SIZE.x, SIZE.y);
  vec2 down = vec2(sin(p_lean), -cos(p_lean));
  vec2 across = vec2(cos(p_lean), sin(p_lean));
  float s = dot(u, across);
  float t = dot(u, down);
  float n = max(p_n, 1.0);
  float sp = p_span / n;
  float k = floor(s / sp + n * 0.5);
  float inside = step(0.5, p_n) * step(0.0, k) * step(k, n - 1.0);
  float local = s - (k + 0.5 - n * 0.5) * sp;
  float w = p_width * (1.0 + 0.4 * mod(k, 3.0));
  float d = abs(local) - w * 0.5;
  // Along the ray: top to foot, grown from the top as far as reveal says.
  float len = 2.0 * SIZE.y;
  float along = clamp(0.5 - t / len, 0.0, 1.0);
  float seen = 1.0 - smoothstep(p_reveal - 0.05, p_reveal, along);
  vec3 col = mix(c0, c1, along);
  // Soft ends and sides, so the stripes are never cut off by the edge of the quad.
  float ends = smoothstep(0.0, 0.1, along) * (1.0 - smoothstep(0.82, 1.0, along)) * (1.0 - smoothstep(0.78, 0.97, abs(uv.x)));
  return vec4(col, fillw(d * K, 0.2) * inside * seen * ends);
}`,
});
