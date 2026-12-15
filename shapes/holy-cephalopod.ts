// Shapes for a cephalopod's mantle: the torpedo-shaped body, the band of pigment that runs down it, the lattice of
// chromatophores that open as the band passes, and the eye the band starts from. All of them lay the mantle along x:
// the head end at the left (uv.x = -1), the tail at the right (uv.x = 1), and read the quad's real size from SIZE so
// the spots stay round on a long, narrow quad.
import { defineShape } from '../core/define.ts';

/** The mantle's outline: 0 at both ends, 1 at its widest, a blunt head and a pointed tail. Shared by the three body shapes. */
const PROFILE = `float mantleProfile(float s) {
  s = clamp(s, 0.0, 1.0);
  return pow(max(sin(3.14159265 * pow(s, 0.7)), 0.0), 0.8);
}
// Signed distance, in uv units of the quad's width, to the mantle's outline (negative inside). girth is a share of the
// quad's half-height.
float mantleDist(vec2 uv, float girth) {
  float s = uv.x * 0.5 + 0.5;
  vec2 w = uv * SIZE;
  float hw = girth * mantleProfile(s) * SIZE.y;
  float e = 0.02;
  float slope = (mantleProfile(s + e) - mantleProfile(s - e)) / (2.0 * e) * 0.5 * girth * SIZE.y / SIZE.x;
  slope = clamp(slope, -6.0, 6.0);
  return (abs(w.y) - hw) / sqrt(1.0 + slope * slope) / SIZE.x;
}`;

/** The mantle itself: an outline, and a pale body inside it. */
export const mantle = defineShape({
  name: 'mantle',
  about: 'A squid or cuttlefish mantle along x: c0 outline, c1 skin. girth is a share of the half-height; body is how much of the skin shows; rim is the outline width in uv.',
  params: { girth: 0.92, body: 0.3, rim: 0.012 },
  thin: '',
  glsl: `${PROFILE}
vec4 shape(vec2 uv) {
  float d = mantleDist(uv, p_girth);
  float edge = fill(d);
  float line = stroke(d + p_rim, p_rim) * step(0.0005, p_girth);
  float skin = p_body * edge;
  float a = max(line, skin);
  return vec4(mix(c1, c0, line / max(a, 0.0001)), a);
}`,
});

/** The band of pigment: dark at its front, thinning to nothing behind. */
export const pigmentBand = defineShape({
  name: 'pigment-band',
  about: 'A band running down the mantle (see mantle): its dark front at p_front, thinning over p_band behind it, cut to the mantle. c0 the thin end, c1 the dark front. hard 1 draws it solid (flat themes).',
  params: { girth: 0.92, front: 0, band: 0.28, strength: 0.6, hard: 0 },
  glsl: `${PROFILE}
vec4 shape(vec2 uv) {
  float s = uv.x * 0.5 + 0.5;
  float d = mantleDist(uv, p_girth);
  float t = (p_front - s) / max(p_band, 0.01);
  float lead = smoothstep(0.0, 0.07, t);
  float body = lead * (1.0 - smoothstep(0.08, 1.0, t));
  float soft = p_strength * body;
  float solidBand = step(0.5, body) * lead;
  float cover = mix(soft, solidBand, p_hard) * fill(d + 0.01);
  return vec4(mix(c0, c1, clamp(body * 1.3, 0.0, 1.0)), cover);
}`,
});

/** The lattice of chromatophores. */
export const chromatophores = defineShape({
  name: 'chromatophores',
  about: 'Rows of pigment cells over the mantle (see mantle). Each is a small pale dot until the band at p_front reaches it, then opens into a dark flower of p_petals petals and closes behind the band, leaving a brief glint. c0 open pigment, c1 its rim and heart, c2 the pale closed dot and glint.',
  params: { girth: 0.92, front: 0, band: 0.28, depth: 1, cols: 11, petals: 5, glint: 0.8, shrink: 1 },
  glsl: `${PROFILE}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float cs = 2.0 * SIZE.x / max(p_cols, 2.0);
  float row = floor(w.y / cs + 0.5);
  float odd = mod(abs(row), 2.0);
  float col = floor((w.x + SIZE.x) / cs - 0.5 * odd + 0.5);
  vec2 id = vec2(col, row);
  float h = hash21(id + 7.0);
  float h2 = hash21(id + 31.0);
  vec2 c = vec2((col + 0.5 * odd) * cs - SIZE.x, row * cs) + (vec2(h, h2) - 0.5) * 0.06 * cs;
  float sc = clamp(c.x / SIZE.x * 0.5 + 0.5, 0.0, 1.0);
  float hw = p_girth * mantleProfile(sc) * SIZE.y;
  float inside = step(abs(c.y) + 0.3 * cs, hw) * step(0.0005, p_shrink);

  float t = (p_front - sc) / max(p_band, 0.01);
  float unfold = smoothstep(0.0, 0.14, t) * (1.0 - smoothstep(0.22, 1.0, t));
  float vary = 0.8 + 0.2 * h;
  float rClosed = 0.12 * cs * vary;
  float rOpen = 0.44 * cs * p_depth * vary;
  float r = mix(rClosed, rOpen, unfold) * p_shrink;

  vec2 q = w - c;
  float ang = atan(q.y, q.x) + h * 6.2831853 + unfold * 1.1;
  float petal = 1.0 - abs(cos(0.5 * p_petals * ang));
  float rr = r * (1.0 - 0.36 * unfold * petal);
  float dist = length(q) - rr;
  float dn = dist / SIZE.x;
  float cover = fillw(dn, 2.0 / max(p_cols, 2.0));

  float body = smoothstep(0.0, 0.45, unfold);
  vec3 col0 = mix(c2, c0, body);
  float rimShade = smoothstep(-0.3 * r, -0.06 * r, dist);
  float heart = (1.0 - smoothstep(0.2 * r, 0.34 * r, length(q))) * unfold;
  vec3 rgb = mix(col0, c1, max(rimShade * 0.85 * body, heart * 0.9));

  // A faint ring of light as each cell shuts behind the band.
  float g = smoothstep(0.95, 1.15, t) * (1.0 - smoothstep(1.15, 1.7, t));
  float gr = (0.2 + 0.14 * (t - 1.0)) * cs * p_shrink;
  float gd = (abs(length(q) - gr) - 0.035 * cs) / SIZE.x;
  float glintCover = fillw(gd, 2.0 / max(p_cols, 2.0)) * g * p_glint * step(0.0005, p_glint);
  float a = max(cover, glintCover) * inside;
  return vec4(mix(rgb, c2, glintCover * (1.0 - cover)), a);
}`,
});

/** The eye: a round ball with a horizontal slit pupil that widens. */
export const cephalopodEye = defineShape({
  name: 'cephalopod-eye',
  about: 'A cephalopod eye with a horizontal slit pupil. look opens the pupil (0 a thin slit, 1 wide); c0 iris, c1 rim, c2 highlight.',
  params: { look: 0.3, shrink: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 u = uv / max(p_shrink, 0.001);
  float outer = length(u) - 0.86;
  float iris = length(u) - 0.62;
  vec2 q = abs(u) - vec2(0.5, 0.07 + 0.2 * p_look);
  float slit = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.05;
  float spark = length(u - vec2(-0.26, 0.3)) - 0.1;
  vec3 rgb = c1;
  rgb = mix(rgb, c0, step(iris, 0.0));
  rgb = mix(rgb, INK, step(slit, 0.0));
  rgb = mix(rgb, c2, step(spark, 0.0));
  float a = fill(outer * p_shrink) * step(0.0005, p_shrink);
  return vec4(inked(rgb, outer * p_shrink), a);
}`,
});
