// A tall standing stone seen from one corner, with thin bands of light that climb its two faces in notches and a
// crown ring near the top that can flicker. The quad is any size; the stone stands on the bottom edge of it, and
// its shape is worked out in units (SIZE) so it keeps its proportions in a tall quad.
//
// Every animated term reads U (layer time 0..1) and repeats a whole number of times per layer period, never T or
// SEED, so a looping layer shows no jump at the seam.
import { defineShape } from '../core/define.ts';

export const techObelisk = defineShape({
  name: 'tech-obelisk',
  about:
    'A standing stone with climbing bands of light: c0 the edges, c1 the bands and the crown ring, ' +
    'c2 the body of the stone. It stands on the bottom of its quad and rises to the top.',
  params: {
    /** Half-width of the base, as a fraction of the quad's half-width. */
    wide: 0.62,
    /** Width of the top of the shaft over the base. */
    taper: 0.66,
    /** Bands of light up the shaft. Rounded to a whole number. */
    bands: 7,
    /** Band spacings the bands climb per period. Rounded to a whole number. */
    lift: 1,
    /** Notches the climb takes per period, one per pitch. Rounded to a whole number. */
    notches: 3,
    /** Thickness of lines in uv units. */
    line: 0.012,
    /** How much the bands slope down toward the edges, so the two faces read as a corner. */
    tilt: 0.07,
    /** Strength of the flicker of the crown ring, 0 to 1. */
    flicker: 1,
    /** Strength of the body of the stone, 0 to 1. */
    body: 1,
    /** 1 draws with no see-through paint (themes with fx.look.solid > 0); 0 is the soft one. */
    solid: 0,
  },
  glsl: `
float obEdge(vec2 a, vec2 b, vec2 q) {
  vec2 e = b - a;
  vec2 n = normalize(vec2(e.y, -e.x));
  return dot(q - a, n);
}
vec4 obOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 sz = SIZE;
  vec2 q = vec2(uv.x * sz.x, (uv.y + 1.0) * sz.y);          // units, y up from the bottom of the quad
  float Ht = 2.0 * sz.y;
  float Bw = p_wide * sz.x;
  float Tw = Bw * p_taper;
  float y0 = 0.03 * Ht;
  float yc = 0.82 * Ht;
  float yt = 0.97 * Ht;
  vec2 P0 = vec2(-Bw, y0);
  vec2 P1 = vec2(Bw, y0);
  vec2 P2 = vec2(Tw, yc);
  vec2 P3 = vec2(0.0, yt);
  vec2 P4 = vec2(-Tw, yc);
  float d = max(max(max(obEdge(P0, P1, q), obEdge(P1, P2, q)), max(obEdge(P2, P3, q), obEdge(P3, P4, q))), obEdge(P4, P0, q)) / sz.y;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // Never thinner than about a pixel; in pixel themes exactly one art pixel, since the stone is only a few art pixels wide.
  float w = max(p_line, max(0.6 * px, 0.5 * PIXEL));
  float pixK = PIXEL > 0.0 ? 1.0 : 1.6;
  float inside = 1.0 - smoothstep(-0.004, 0.0, d);          // 1 inside the stone

  // Body: a see-through tint on soft themes, a solid darkened slab on flat ones. The right face is lighter.
  float face = q.x > 0.0 ? 1.0 : 0.72;
  vec4 col = vec4(0.0);
  vec3 slab = mix(c2, vec3(0.0), 0.45);
  float bodyA = fill(d) * mix(0.3, 1.0, S) * p_body * mix(0.7 + 0.3 * face, 1.0, S);
  col = vec4(mix(c2, slab, S * (face > 0.9 ? 0.55 : 1.0)), bodyA);

  // The climbing bands: chevrons across the two faces, lifted a notch at a time, a whole number of spacings a period.
  float f = (q.y - y0) / (yc - y0);
  float N = max(2.0, floor(p_bands + 0.5));
  float steps = max(1.0, floor(p_notches + 0.5));
  float a = U * steps;
  float notch = (floor(a) + smoothstep(0.0, 0.55, fract(a))) / steps;
  float g = f - p_tilt * abs(q.x) / max(Bw, 1e-4);
  float bc = g * N - notch * max(1.0, floor(p_lift + 0.5));
  float bf = abs(fract(bc) - 0.5);                          // 0.5 on a band's centre line
  float bandD = (0.5 - bf) / N * (yc - y0) / sz.y;          // distance to the band's centre, uv units
  float inShaft = inside * step(0.0, f) * (1.0 - smoothstep(0.9, 1.0, f)) * smoothstep(0.0, 0.05, f);
  float bandCore = stroke(bandD, w * pixK) * inShaft;
  float bandHalo = EDGE * 0.6 * halo(bandD, w * 6.0) * inShaft;
  col = obOver(vec4(c1, clamp(max(bandCore, bandHalo * (1.0 - S)), 0.0, 1.0)), col);

  // Edges and the ridge where the two faces meet.
  float edgeA = stroke(d + w, w * (PIXEL > 0.0 ? 1.0 : 1.5));
  float ridgeA = stroke(q.x / sz.y, w) * inside * step(y0, q.y) * step(q.y, yt) * 0.7 * (PIXEL > 0.0 ? 0.0 : 1.0);
  col = obOver(vec4(c0, clamp(max(edgeA, ridgeA), 0.0, 1.0)), col);

  // The crown ring where the shaft meets its cap: it flickers in whole steps, bright and hot.
  float stepN = 12.0;
  float fl = hash21(vec2(floor(U * stepN), 4.3));
  float flick = mix(1.0, 0.25 + 0.75 * fl, clamp(p_flicker, 0.0, 1.0));
  float crownD = abs(q.y - yc) / sz.y;
  float crown = stroke(crownD, w * (PIXEL > 0.0 ? 1.0 : 2.2)) * inside;
  float crownHalo = EDGE * halo(crownD, w * 8.0) * inside * (1.0 - S);
  float crownOn = mix(flick, step(0.45, flick), S);
  col = obOver(vec4(c1, clamp(max(crown, crownHalo * 0.8) * crownOn, 0.0, 1.0)), col);
  return col;
}`,
});
