// Shape for a gleaming round achievement medal: bevelled outer rim, recessed burnished inner field, embossed star or
// eight-point crest emblem, and a crisp double-band diagonal metallic shine sweeping across its face.
// Every colour comes from c0 (gold), c1 (core highlight) and c2 (secondary accent tint); no fixed colours in GLSL.
import { defineShape } from '../core/define.ts';

export const achievementMedal = defineShape({
  name: 'achievement-medal',
  about:
    'A gleaming round achievement medal: c0 gold face, c1 specular highlight and diagonal shine sweep, c2 rim shadow ' +
    'tint. radius is the disc as a fraction of quad half-size; leave room outside for glow.',
  params: {
    /** Outer medal radius in uv units; leave room outside for soft halo. */
    radius: 0.78,
    /** Use the selected highlight and shadow even when their luminance order is reversed. */
    tinted: 0,
    /** Diagonal shine sweep centre along (x + y) / sqrt(2), in medal-radius units (-1.7 to +1.7). */
    shine: -1.7,
    /** Width multiplier of the diagonal shine band (0.4..2). */
    shineWidth: 1,
    /** Face emblem: 0 clean bevelled medallion, 1 five-point star, 2 eight-point crest. */
    emblem: 1,
    /** Subtle metallic glint pulse over the hold, 0..1. */
    glint: 0,
    /** 1 for flat themes (cel-shaded bevels and crisp opaque shine band). */
    solid: 0,
    /** Soft glow halo strength on glowing themes. */
    bloom: 1,
  },
  glsl: `
// Exact signed distance to a regular n-pointed star pointing straight up (+y), negative inside.
float medalStar(vec2 p, float rOut, float pts, float inner) {
  float a = atan(p.x, p.y);
  float sector = 6.2831853 / pts;
  float halfSec = sector * 0.5;
  float localA = abs(mod(a + halfSec, sector) - halfSec);
  float r = length(p);
  vec2 q = vec2(sin(localA), cos(localA)) * r;
  vec2 tip = vec2(0.0, rOut);
  vec2 valley = vec2(sin(halfSec), cos(halfSec)) * (rOut * inner);
  vec2 e = valley - tip;
  vec2 w = q - tip;
  float t = clamp(dot(w, e) / max(dot(e, e), 1e-6), 0.0, 1.0);
  vec2 proj = w - e * t;
  float sgn = -sign(w.x * e.y - w.y * e.x);
  return length(proj) * (abs(sgn) < 0.5 ? 1.0 : sgn);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.05);
  float r = length(uv);
  float d = r - R;
  vec2 n = uv / R;

  // Derive warm metallic shadow and bright specular highlight from c0/c1/c2 so default gold stays metallic gold
  // and light backdrops keep a bright specular gleam while still following every recolour.
  float lum0 = 0.2126 * c0.r + 0.7152 * c0.g + 0.0722 * c0.b;
  float lum1 = 0.2126 * c1.r + 0.7152 * c1.g + 0.0722 * c1.b;
  vec3 hi = lum1 >= lum0 ? c1 : clamp(c0 * 1.35 + 0.32, 0.0, 1.0);
  hi = mix(hi, c1, p_tinted);
  vec3 shade = mix(c0 * 0.5, c2 * 0.85, mix(0.22, 0.92, p_tinted));
  vec3 grooveCol = mix(c0 * 0.34, c2 * 0.65, mix(0.2, 0.78, p_tinted));

  // Clean outer disc coverage + warm golden halo on soft themes (tapered inside the quad border).
  float body = fill(d);
  float haloA = (1.0 - S) * EDGE * p_bloom * 0.52 * halo(max(d, 0.0), 0.18) * (1.0 - smoothstep(0.88, 0.99, r));
  float alpha = max(body, haloA);

  // Recessed inner medallion field: slightly deeper burnished gold so the bright embossed star and rim pop cleanly
  // in pixel, toon and neon alike.
  float lightDir = clamp(dot(n, normalize(vec2(-0.65, 0.76))) * 0.5 + 0.5, 0.0, 1.0);
  vec3 fieldDark = mix(shade, c0, 0.42);
  vec3 fieldLit = mix(c0, hi, 0.12);
  vec3 face = mix(fieldDark, fieldLit, mix(lightDir, step(0.45, lightDir) * 0.65 + 0.2, S));

  // Bevelled outer coin rim (0.79..1.00 R): brighter polished gold than the recessed inner field.
  float inRim = smoothstep(0.79, 0.83, r / R);
  float rimBright = mix(0.25, 0.92, clamp(dot(n, normalize(vec2(-0.55, 0.83))) * 0.5 + 0.5, 0.0, 1.0));
  vec3 rimCol = mix(shade, mix(c0, hi, 0.55), rimBright);
  face = mix(face, rimCol, inRim);

  // Recessed inner groove ring separating the bevelled rim from the medallion face (cleanly cut off when tiny).
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float grooveW = max(0.026 * R, 0.75 * PIXEL * S);
  float dGroove = abs(r - R * 0.78) - grooveW;
  float groove = fillw(dGroove, 0.08) * step(mix(1e-4, 0.55 * px, S), 0.026 * R);
  face = mix(face, grooveCol, groove * 0.9);

  // Decorative pearl beads tucked inside the outer rim for the 8-point crest tier.
  float emb = floor(p_emblem + 0.5);
  if (emb >= 1.5) {
    float ang = atan(n.y, n.x);
    float beadCell = 6.2831853 / 16.0;
    float ba = abs(mod(ang + beadCell * 0.5, beadCell) - beadCell * 0.5);
    vec2 bp = vec2(cos(ba), sin(ba)) * r - vec2(R * 0.89, 0.0);
    float dBead = length(bp) - max(0.026 * R, 0.68 * PIXEL * S);
    face = mix(face, mix(c0, hi, 0.72), fillw(dBead, 0.06) * 0.9);
  }

  // Embossed central emblem (0: clean polished inner medallion ring, 1: five-point star, 2: eight-point crest).
  if (emb < 0.5) {
    float dMedRing = abs(r - R * 0.44) - max(0.038 * R, 0.8 * PIXEL * S);
    face = mix(face, grooveCol, fillw(dMedRing + 0.025 * R, 0.1) * 0.52);
    face = mix(face, mix(c0, hi, 0.65), fillw(dMedRing, 0.09) * 0.88);
  } else {
    float pts = emb < 1.5 ? 5.0 : 8.0;
    float inner = emb < 1.5 ? 0.44 : 0.48;
    float starR = R * (emb < 1.5 ? 0.58 : 0.6);
    float dStar = medalStar(uv, starR, pts, inner);
    float dShadow = medalStar(uv - vec2(0.042, -0.052) * R, starR, pts, inner);
    // Crisp dark emboss shadow beneath the raised star so the star reads sharply in pixel art too.
    face = mix(face, grooveCol, fillw(dShadow, 0.12) * 0.78);
    float starA = fillw(dStar, 0.09);
    float facetSplit = smoothstep(-0.04, 0.04, dot(n, normalize(vec2(-0.7, 0.7))));
    vec3 starCol = mix(mix(c0, hi, 0.22), mix(c0, hi, 0.76), facetSplit);
    float starRim = (1.0 - smoothstep(0.0, 0.06 * R, abs(dStar))) * step(dStar, 0.01);
    starCol = mix(starCol, hi, starRim * 0.75);
    face = mix(face, starCol, starA);
  }

  // Gentle metallic breathing glint during the hold.
  float holdGlint = 0.09 * p_glint * (1.0 - smoothstep(0.0, 0.75, length(n - vec2(-0.28, 0.3))));
  face = mix(face, hi, holdGlint);

  // Diagonal metallic shine sweep: one broad luminous reflection band + one crisp parallel glint streak.
  float along = dot(n, vec2(0.7071068, 0.7071068));
  float sw = max(0.14 * p_shineWidth, 0.05);
  float dist1 = abs(along - p_shine);
  float dist2 = abs(along - (p_shine - sw * 1.45));
  float band1 = mix(1.0 - smoothstep(sw * 0.25, sw, dist1), step(dist1, sw * 0.72), S);
  float band2 = mix(1.0 - smoothstep(sw * 0.08, sw * 0.36, dist2), step(dist2, sw * 0.24), S);
  float shine = clamp(band1 * 0.94 + band2 * 0.74, 0.0, 1.0) * step(d, 0.0);
  face = mix(face, hi, shine);

  // Crisp ink outline on toon/outlined themes, golden halo glow outside on soft themes.
  vec3 outRgb = mix(c0, inked(face, d), clamp(body / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(outRgb, clamp(alpha, 0.0, 1.0));
}`,
});
