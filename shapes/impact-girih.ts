// A girih drafting sheet: a compass swings round a fixed centre, a regular tile is traced from its arc, and pencil
// strapwork lines grow from the midpoint of every edge until they meet their neighbours.
//
// One shape draws four separate things, picked by `mode`, so the effect can name them as separate parts and a game
// can recolour or switch off each: 0 the compass (arm, pivot and the arc it scribes), 1 the tile outline, 2 the
// strapwork lines, 3 the tile's lit face. Every term is a pure function of the quad position and the parameters.
import { defineShape } from '../core/define.ts';

export const girihDraft = defineShape({
  name: 'girih-draft',
  about:
    'A drafted regular tile. c0 the pencil line, c1 the bright pencil tip and pivot, c2 the node at each edge midpoint. ' +
    'mode picks what is drawn: 0 compass and arc, 1 tile outline, 2 strapwork, 3 the lit face. The tile is inscribed in ' +
    'a circle of `radius`, a fraction of the quad half-size; one vertex lies on +x.',
  params: {
    /** 0 compass, 1 tile outline, 2 strapwork, 3 tile face. */
    mode: 0,
    /** Number of sides of the tile; 10 is the decagon. Rounded. */
    sides: 10,
    /** Radius of the circle the tile is inscribed in, as a fraction of the quad half-size. */
    radius: 0.77,
    /** Full width of a pencil line, in quad half-size units. */
    width: 0.04,
    /** How far round the compass has swung, 0..1 of a turn. */
    sweep: 0,
    /** How much of the tile outline is traced, 0..1; the edges are drawn one after another. */
    tile: 0,
    /** How far the strapwork has grown, 0..1; the midpoints start one after another round the tile. */
    strap: 0,
    /** How present the compass arm is, 0 (folded away) to 1. */
    arm: 1,
    /** Thickness of the scribed circle as a share of a pencil line, 0..1. 0 hides it. */
    guide: 1,
    /** Angle of a strapwork line from the inward normal, as a multiple of half the tile's corner step. */
    pitch: 1,
    /** How much of the way to its meeting point each strapwork line runs, 0..1. */
    reach: 1,
  },
  thin: 'width',
  glsl: `
vec4 girihOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
// A pencil line or dot: coverage from the distance to its centre, with the ink outline kept to a sliver of the line.
vec4 girihLine(vec3 rgb, float dist, float w) {
  float hw = max(w * 0.5, 1e-4);
  float inkD = (dist - hw) * max(1.0, 0.1 / (2.0 * hw));
  return vec4(inked(rgb, inkD), stroke(dist, hw));
}
vec4 girihDot(vec3 rgb, float dist, float r) {
  float inkD = (dist - r) * max(1.0, 0.1 / (2.0 * r));
  return vec4(inked(rgb, inkD), fill(dist - r));
}
float girihSeg(vec2 q, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(q - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  return length(q - a - ab * t);
}
vec4 shape(vec2 uv) {
  const float PI = 3.14159265;
  const float TAU = 6.2831853;
  float n = clamp(floor(p_sides + 0.5), 5.0, 14.0);
  float step1 = TAU / n;
  float h = 0.5 * step1;
  float R = p_radius;
  float w = p_width;
  float mode = floor(p_mode + 0.5);
  float r = length(uv);
  float ang = mod(atan(uv.y, uv.x) + TAU, TAU);
  float sector = min(floor(ang / step1), n - 1.0);
  float phi = ang - (sector + 0.5) * step1;
  vec2 q = r * vec2(cos(phi), sin(phi));            // this point, with its nearest edge midpoint on +x
  float rm = R * cos(h);                            // the tile's apothem: centre to the middle of an edge
  float hh = R * sin(h);                            // half an edge

  if (mode < 0.5) {
    // The compass: the circle it scribes, the arm, the pivot and the pencil point.
    float sw = clamp(p_sweep, 0.0, 1.0);
    float end = sw * TAU;
    vec2 tip = R * vec2(cos(end), sin(end));
    vec4 acc = vec4(0.0);
    float gw = w * 0.7 * clamp(p_guide, 0.0, 1.0);
    if (gw > 1e-4 && sw > 0.0) {
      float dArc = ang <= end ? abs(r - R) : length(uv - tip);
      acc = girihOver(girihLine(c0, dArc, gw), acc);
    }
    float arm = clamp(p_arm, 0.0, 1.0);
    if (arm > 0.01 && sw > 0.0) {
      acc = girihOver(girihLine(c2, girihSeg(uv, vec2(0.0), tip), w * 0.8 * arm), acc);
      acc = girihOver(girihDot(c0, length(uv), w * 1.5 + 0.012 * arm), acc);
      acc = girihOver(girihDot(c1, length(uv - tip), w * 1.1 * arm), acc);
    }
    return acc;
  }

  if (mode < 1.5) {
    // The tile outline, one edge after another, counter-clockwise; the pencil tip is where the line ends.
    float tp = clamp(p_tile, 0.0, 1.0);
    float ei = clamp(tp * n - sector, 0.0, 1.0);
    vec4 acc = vec4(0.0);
    if (ei > 0.0) {
      float y0 = -hh;
      float y1 = -hh + 2.0 * hh * ei;
      float d = length(vec2(q.x - rm, q.y - clamp(q.y, y0, y1)));
      acc = girihLine(c0, d, w);
    }
    if (tp > 0.0 && tp < 1.0) {
      float k = floor(tp * n);
      float f = tp * n - k;
      vec2 va = R * vec2(cos(k * step1), sin(k * step1));
      vec2 vb = R * vec2(cos((k + 1.0) * step1), sin((k + 1.0) * step1));
      acc = girihOver(girihDot(c1, length(uv - mix(va, vb, f)), w * 1.1), acc);
    }
    return acc;
  }

  if (mode < 2.5) {
    // The strapwork: from the midpoint of every edge two lines run inward at the same angle off the normal, and each
    // ends where it meets the line from the next midpoint, on the bisector of the corner between them.
    float p = clamp(p_pitch, 0.1, 1.8) * h;
    vec2 M = vec2(rm, 0.0);
    vec2 dir = vec2(-cos(p), sin(p));
    float meet = rm / (cos(p) + sin(p) * cos(h) / sin(h));
    float len = meet * clamp(p_reach, 0.05, 1.0);
    float g = clamp(p_strap, 0.0, 1.0) * 1.6 - 0.6 * sector / n;
    float sp = clamp(g, 0.0, 1.0);
    vec4 acc = vec4(0.0);
    if (sp > 0.0) {
      vec2 qs = vec2(q.x, abs(q.y));
      vec2 E = M + dir * (len * sp);
      acc = girihLine(c0, girihSeg(qs, M, E), w);
      acc = girihOver(girihDot(c2, length(q - M), w * 1.35), acc);
      if (sp < 1.0) acc = girihOver(girihDot(c1, length(qs - E), w * 0.95), acc);
    }
    return acc;
  }

  // The lit face of the tile, brightest in the middle.
  float d = q.x - rm;
  float lit = 1.0 - smoothstep(0.0, R, r);
  return vec4(inked(mix(c0, c1, lit * lit), d), max(fill(d), 0.0));
}`,
});
