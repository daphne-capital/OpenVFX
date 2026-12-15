// Letterpress shapes: a cast slab-serif letter "H" seen from above, the pit it bites into damp paper, and the thin
// film of squeezed-out ink that creeps round the pit. All three share one letter outline, measured in "letter
// units" (the letter is 1.28 units tall at size 1), so the slug, the bite and the halo always line up. `zoom` is the
// quad's half-size over the letter size: pass the same number as the layer's size over the type size.
import { defineShape } from '../core/define.ts';

// The letter: two stems, a crossbar and four slab serifs, with rounded cast corners. Distance in letter units.
const LETTER = `
float typeBox(vec2 p, vec2 c, vec2 h, float r) {
  vec2 q = abs(p - c) - h + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float typeLetter(vec2 g, float w) {
  float stem = typeBox(abs(g), vec2(0.3, 0.0), vec2(w, 0.6), 0.02);
  float bar = typeBox(g, vec2(0.0, 0.0), vec2(0.34, w * 0.75), 0.02);
  float serif = typeBox(abs(g), vec2(0.3, 0.6), vec2(0.22, 0.065), 0.02);
  return min(min(stem, bar), serif);
}`;

/** The pit a letter presses into the paper: a dark sunk letter inside a raised, wet ridge. */
export const typeBite = defineShape({
  name: 'type-bite',
  about:
    'A letter-shaped pit in paper seen from above: c0 the deep ink in the pit, c1 the raised ridge round it and the wet ' +
    'sheen on the pit walls, c2 a glint. zoom is the quad half-size over the letter size.',
  params: { zoom: 1.5, weight: 0.1, ridge: 0.05, depth: 1, sheen: 0.6 },
  thin: '',
  glsl: `${LETTER}
vec4 shape(vec2 uv) {
  vec2 g = uv * p_zoom;
  float dg = typeLetter(g, p_weight);
  float d = dg / p_zoom;
  float rim = p_ridge / p_zoom;
  float pitA = fill(d);
  float outerA = fill(d - rim);
  // How deep inside the stroke we are: 0 on the wall, 1 in the middle of it.
  float t = clamp(-dg / max(p_weight * 0.9, 0.02), 0.0, 1.0);
  // Light falls from the upper left, so the lower right wall of the pit catches it.
  float lit = clamp((typeLetter(g + vec2(0.035, -0.035), p_weight) - dg) / 0.05, 0.0, 1.0);
  // The pit is the ink colour darkened (a shade of the same hue, so a recolour still reaches it).
  vec3 deep = c0 * 0.28;
  vec3 floorCol = mix(c0 * 0.8, deep, clamp(p_depth * (0.55 + 0.45 * t), 0.0, 1.0));
  float wall = (1.0 - t) * (1.0 - t) * lit * p_sheen;
  vec3 pitCol = mix(floorCol, c2, clamp(wall, 0.0, 1.0) * pitA);
  // The ridge: raised paper pushed up round the bite, lighter where the light catches it.
  float ridgeT = clamp(dg / max(p_ridge, 0.001), 0.0, 1.0);
  vec3 ridgeCol = mix(c1, c2, (1.0 - ridgeT) * 0.25 * p_sheen);
  vec3 col = mix(ridgeCol, pitCol, pitA);
  return vec4(inked(col, d - rim), outerA);
}`,
});

/** The thin ring of ink that creeps out round the pit. */
export const typeHalo = defineShape({
  name: 'type-halo',
  about:
    'A thin film of ink following the outline of the letter at a distance: c0 the film, c1 its outer fringe. reach is the ' +
    'distance from the letter in letter units, width the film.',
  params: { zoom: 2.4, weight: 0.1, reach: 0.2, width: 0.05, bloom: 1 },
  thin: 'width',
  glsl: `${LETTER}
vec4 shape(vec2 uv) {
  vec2 g = uv * p_zoom;
  float dg = typeLetter(g, p_weight);
  float w = max(p_width, 0.002);
  float dd = (abs(dg - p_reach) - w * 0.5) / p_zoom;
  float inside = clamp((dg - p_reach) / w + 0.5, 0.0, 1.0);
  float a = max(fillw(dd, 0.08), EDGE * 0.4 * p_bloom * halo(max(dd, 0.0), w * 1.2 / p_zoom + 0.01));
  // Nothing under the letter itself: the pit is drawn by the bite.
  a *= step(0.0, dg - 0.001);
  vec3 col = mix(c0, c1, inside);
  return vec4(col, a);
}`,
});

/** The cast lead letter: a block with the letter standing on its face, inked. */
export const typeSlug = defineShape({
  name: 'type-slug',
  about:
    'A piece of cast type seen from the face: c0 the lead body, c1 its bright bevel, c2 the ink on the raised letter. ' +
    'zoom is the quad half-size over the letter size.',
  params: { zoom: 1.3, weight: 0.1, ink: 1 },
  thin: '',
  glsl: `${LETTER}
vec4 shape(vec2 uv) {
  vec2 g = uv * p_zoom;
  float db = typeBox(g, vec2(0.0), vec2(0.64, 0.8), 0.07);
  float dg = typeLetter(g, p_weight);
  float d = db / p_zoom;
  float bevel = clamp(1.0 + db / 0.06, 0.0, 1.0);
  float face = fillw(dg / p_zoom, 0.25);
  vec3 lead = mix(c0, vec3(dot(c0, vec3(0.34))), 0.6) * 0.8;
  vec3 body = mix(lead, c1, bevel * 0.85);
  vec3 type = mix(c1, c2, p_ink);
  vec3 edge = mix(type, c1, clamp(1.0 + dg / 0.035, 0.0, 1.0) * 0.8);
  vec3 col = mix(body, edge, face);
  return vec4(inked(col, d), fill(d));
}`,
});
