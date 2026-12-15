// Shapes for the art deco sunburst unveil: a pleated cloth cut into blades, the gold emblem under it, a sweeping
// beam, and the rays that peel away with the blades. The cloth, the emblem and the rays share one polar layout: the
// circle is cut into `rays` wedges counted clockwise from the top, and a beam turning clockwise opens each wedge as it
// passes.
import { defineShape } from '../core/define.ts';

// Shared GLSL: the turn of a point round the centre as a share of a full turn (0 at the top, clockwise), and how far
// the blade in wedge k has peeled away (0 shut, 1 open) once the beam has turned `sweep` of a full turn. A wedge opens
// over `peel` of a turn after the beam reaches its leading edge, shifted by `stagger` (0 opens every wedge together).
const SHARED = `
float turnOf(vec2 uv) { float t = atan(uv.x, uv.y) / 6.2831853; return t < 0.0 ? t + 1.0 : t; }
float peelOf(float k, float n, float sweep, float peel, float stagger) {
  float kk = mod(k + n, n);
  return clamp((sweep - stagger * kk / n) / max(peel, 0.001), 0.0, 1.0);
}
float easeOut(float o) { return 1.0 - (1.0 - o) * (1.0 - o); }
`;

/**
 * The dark cloth: a disc cut into blades with a gold-piped edge, each peeling away from the centre outward and turning
 * clockwise as the beam reaches it, uncovering what lies beneath. c0 the piping, c1 the cloth (darkened here), c2 an
 * inner line of piping. Solid all the way, so flat themes never show a faint ghost.
 */
export const sunburstCloth = defineShape({
  name: 'sunburst-cloth',
  about: 'A pleated cloth disc cut into blades that peel away one after another, from the centre outward, as a sweep reaches them.',
  params: { radius: 0.55, rays: 12, sweep: 0, peel: 0.5, spin: 1, stagger: 1, trim: 0.03 },
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float n = p_rays;
  float tn = turnOf(uv) * n;
  float i = floor(tn);
  float d = 1000.0;
  float lw = 0.0;
  float seam = 0.012 * smoothstep(0.0, 0.1, r);
  for (int j = -2; j <= 0; j++) {
    float k = i + float(j);
    float o = peelOf(k, n, p_sweep, p_peel, p_stagger);
    float e = easeOut(o);
    float cen = k + 0.5 + p_spin * e;
    float w = tn - cen;
    float dAng = (abs(w) - 0.5) * 6.2831853 / n * r + seam;
    float dRad = max(e * p_radius - r, r - p_radius);
    float dk = max(dAng, dRad);
    if (dk < d) { d = dk; lw = w; }
  }
  float shade = 0.12 + 0.2 * (1.0 - 4.0 * lw * lw) * (0.55 + 0.45 * smoothstep(0.0, p_radius, r));
  vec3 col = c1 * shade;
  float tw = p_trim + 0.5 * PIXEL;
  float piping = 1.0 - smoothstep(tw - 0.004, tw + 0.004, -d);
  float line = 1.0 - smoothstep(tw + 0.012 + PIXEL - 0.004, tw + 0.012 + PIXEL + 0.004, -d);
  col = mix(col, c2, line * step(PIXEL, 0.0));
  col = mix(col, c0, piping);
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});

/**
 * The emblem: a gold disc with a fan of alternating sunray stripes between two ring lines, `bands` concentric
 * lines, and a jewel in the middle. c0 the gold field, c1 the dark stripes and jewel, c2 the border and lines.
 */
export const sunburstEmblem = defineShape({
  name: 'sunburst-emblem',
  about: 'A gold art deco medallion: border, a fan of sunray stripes, concentric stepped lines and a central jewel.',
  params: { radius: 0.55, rays: 12, bands: 3 },
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float R = p_radius;
  float r = length(uv);
  float x = turnOf(uv) * p_rays * 0.5;
  float f = abs(fract(x + 0.25) - 0.5);
  float dStripe = (f - 0.25) * 6.2831853 * r / max(p_rays * 0.5, 1.0);
  vec3 col = c0;
  col = mix(col, c1, fillw(max(dStripe, max(0.5 * R - r, r - 0.88 * R)), 0.1));
  col = mix(col, c2, fillw(max(0.92 * R - r, r - R), 0.1));
  col = mix(col, c2, fillw(max(0.45 * R - r, r - 0.5 * R), 0.06));
  for (int b = 0; b < 4; b++) {
    if (float(b) < p_bands) {
      float rb = R * mix(0.22, 0.38, (float(b) + 0.5) / p_bands);
      float lw = 0.012 + 0.006 * R;
      col = mix(col, mod(float(b), 2.0) < 0.5 ? c1 : c2, fillw(abs(r - rb) - lw, 0.05));
    }
  }
  col = mix(col, c1, fillw(r - 0.17 * R, 0.1));
  col = mix(col, c2, fillw(r - 0.1 * R, 0.1));
  float d = r - R;
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});

/**
 * One beam from the centre, turning clockwise from the top: a hot core line with a gold edge, and in soft themes a
 * fan of light trailing behind it. c0 the core of the beam, c1 its edge and the trail.
 */
export const sunburstBeam = defineShape({
  name: 'sunburst-beam',
  about: 'A single tapering beam from the centre at a turn from the top, with a fan of light behind it in soft styles.',
  params: { turn: 0, len: 0.6, width: 0.08, fan: 1 },
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float a = p_turn * 6.2831853;
  vec2 dir = vec2(sin(a), cos(a));
  float along = dot(uv, dir);
  float perp = dot(uv, vec2(dir.y, -dir.x));
  float u = clamp(along / p_len, 0.0, 1.0);
  float hw = max(p_width, 0.7 * PIXEL) * 0.5 * (1.0 - 0.6 * u);
  float d = max(abs(perp) - hw, max(-along, along - p_len));
  float body = fillw(d, 0.08);
  float bloom = EDGE * 0.6 * halo(max(d, 0.0), p_width * 2.0 + 0.04);
  float behind = p_turn - turnOf(uv);
  float r = length(uv);
  float fan = EDGE * step(0.2, EDGE) * p_fan * 0.3 * step(0.0, behind) * pow(clamp(1.0 - behind / 0.16, 0.0, 1.0), 2.0)
    * (1.0 - smoothstep(0.7 * p_len, p_len, r)) * step(0.001, p_turn);
  float aMain = max(body, bloom);
  vec3 col = mix(c0, c1, smoothstep(0.2, 1.0, abs(perp) / max(hw, 1e-4)));
  col = mix(col, c1, step(aMain, 0.01));
  float inkD = d * max(1.0, 0.4 / max(p_width, 1e-4));
  return vec4(inked(col, inkD), max(aMain, fan));
}`,
});

/**
 * Pointed rays that lengthen from the rim of the emblem, one for each blade of the cloth, opening and turning with its
 * blade. Every other ray is long; the rest are shorter by `short`. c0 the base of a long ray, c1 its tip, c2 the short
 * rays.
 */
export const sunburstRays = defineShape({
  name: 'ambient-art-deco-sunburst-rays',
  about: 'Tapering rays standing out from a circle, one per wedge, lengthening and turning as a sweep reaches each wedge.',
  params: { radius: 0.55, rays: 12, sweep: 0, peel: 0.5, spin: 1, stagger: 1, len: 0.3, width: 0.03, grow: 1, short: 0.55 },
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float n = p_rays;
  float tn = turnOf(uv) * n;
  float i = floor(tn);
  float d = 1000.0;
  float tip = 0.0;
  float isLong = 1.0;
  float hwMin = max(p_width, 0.6 * PIXEL);
  for (int j = -2; j <= 0; j++) {
    float k = i + float(j);
    float kk = mod(k + n, n);
    float o = peelOf(k, n, p_sweep, p_peel, p_stagger);
    float e = easeOut(o);
    float cen = k + 0.5 + p_spin * e;
    float lng = mod(kk, 2.0) < 0.5 ? 1.0 : p_short;
    float L = p_len * lng * e * p_grow;
    float u = clamp((r - p_radius) / max(L, 1e-4), 0.0, 1.0);
    float hw = hwMin * (1.0 - u);
    float da = abs(tn - cen) * 6.2831853 / n * r;
    float dk = max(da - hw, max(p_radius - r, r - p_radius - L));
    if (L < 1e-3) dk = 1000.0;
    if (dk < d) { d = dk; tip = u; isLong = lng; }
  }
  vec3 col = isLong > 0.99 ? mix(c0, c1, tip) : mix(c2, c1, tip * 0.4);
  float inkD = d * max(1.0, 0.1 / max(p_width, 1e-4));
  return vec4(inked(col, inkD), fillw(d, 0.08));
}`,
});
