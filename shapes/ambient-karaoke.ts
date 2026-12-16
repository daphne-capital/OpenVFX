// A karaoke lyric line: a row of syllables drawn as stylised letters, hollow until a wipe fills them one syllable
// at a time. Each syllable has its own start and length inside the timeline `t` (0..1), so the fill steps from
// syllable to syllable the way a singer does. The effect's brush, sparks and glow use the same timing (the
// formulas below are mirrored in effects/ambient/karaoke.ts: change them together).
import { defineShape } from '../core/define.ts';

/**
 * A lyric line. `syl` syllables, each one or more rounded letters; `t` is the wipe's progress through the whole
 * line, `soft` how wide the wipe's edge is (a share of a syllable), `heat` how long a finished syllable stays
 * hot (a share of the timeline), `erode` how far the fill has drained back to its outline (units). c0 fills the
 * letters, c1 draws the hollow outline, c2 is the heat of a syllable that has just locked in. `height` is in units
 * (half the tallest letter); the line spans `span` of the quad's width.
 */
export const lyricLine = defineShape({
  name: 'karaoke-lyric',
  about: 'A row of lyric letters, hollow outlines filled one syllable at a time by a wipe: c0 fill, c1 outline, c2 the heat of a freshly filled syllable.',
  params: { syl: 5, span: 0.96, height: 0.5, fat: 0.78, line: 0.05, gap: 0.2, soft: 0.35, t: 0, erode: 0, heat: 0.08, dim: 0.6, tempo: 0.6 },
  glsl: `float fr(float x) { return x - floor(x); }
float boxD(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float n = max(p_syl, 1.0);
  vec2 P = uv * SIZE;
  float lineW = SIZE.x * p_span;
  float x01 = P.x / (2.0 * lineW) + 0.5;
  if (x01 < 0.0 || x01 >= 1.0) return vec4(0.0);
  float i = floor(x01 * n);
  float cw = 2.0 * lineW / n;
  float g = p_gap * 0.5;
  float lxl = (x01 * n - i - g) / (1.0 - 2.0 * g);

  // Letters of this syllable: two or three, side by side, each its own height and roundness.
  float ng = 2.0 + floor(hash21(vec2(i, 3.1 + PLAY)) * 1.999);
  float k = clamp(floor(clamp(lxl, 0.0, 0.9999) * ng), 0.0, ng - 1.0);
  float slotW = (1.0 - 2.0 * g) * cw / ng;
  float px = (lxl * ng - k - 0.5) * slotW;
  float h1 = hash21(vec2(i * 1.7 + k, 5.3 + PLAY));
  float h2 = hash21(vec2(k * 2.3 + i, 9.1 + PLAY));
  float h3 = hash21(vec2(i + k * 0.5, 1.3 + PLAY));
  float gh = p_height * (0.48 + 0.52 * h1);
  float gw = slotW * 0.5 * p_fat;
  // Baseline-aligned letters with tall ascenders and occasional subtle descenders so the row reads as words.
  float desc = h2 < 0.22 ? -0.22 * p_height : 0.0;
  float cy = gh - p_height * 0.82 + desc;
  float rad = min(gw, gh) * (0.28 + 0.65 * h3);
  float d = boxD(vec2(px, P.y - cy), vec2(gw, gh), rad);

  float ds = 1.0 / SIZE.y;
  float s = clamp(p_height * ds, 0.05, 1.0);
  float du = d * ds;

  // This syllable's own slice of the timeline, and how far its wipe has got (eased).
  float start = (i + 0.15 * p_tempo * fr(i * 0.618 + 0.2)) / n;
  float len = (0.8 - 0.25 * p_tempo * fr(i * 0.7548 + 0.4)) / n;
  float x = clamp((p_t - start) / len, 0.0, 1.0);
  float f = x * x * (3.0 - 2.0 * x);
  float sw = max(p_soft * (0.3 + 0.7 * EDGE), 0.001);
  float edge = clamp((f * (1.0 + sw) - lxl) / sw, 0.0, 1.0);
  // Flat styles have no see-through paint: their wipe edge is a clean step.
  float cut = EDGE > 0.2 ? edge : step(0.5, edge);

  float inner = fillw((d + p_erode) * ds, s);
  float body = inner * cut;
  float outl = stroke(du, max(p_line * 0.5 * ds, 0.0)) * mix(1.0, p_dim, EDGE);
  float softHalo = EDGE > 0.2 ? halo(max(d + p_erode, 0.0) * ds, 0.14) * 0.32 * EDGE * cut : 0.0;

  // A syllable that has just locked in glows hot, then cools to the fill colour.
  float done = start + len;
  float heatV = p_heat > 0.0 ? step(done, p_t) * (1.0 - clamp((p_t - done) / p_heat, 0.0, 1.0)) : 0.0;
  vec3 fillCol = mix(c0, c2, heatV * heatV * 0.9);
  float solidCov = max(body, outl);
  float cover = max(solidCov, softHalo);
  vec3 bodyRgb = inked(fillCol, (d + p_erode) * ds);
  vec3 solidRgb = mix(c1, bodyRgb, clamp(body / max(solidCov, 0.0001), 0.0, 1.0));
  vec3 rgb = mix(fillCol, solidRgb, clamp(solidCov / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
