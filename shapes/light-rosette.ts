// A cut-paper rosette, drawn as two shapes that share one pattern: `rosettePaper` is the sheet (a folded wedge that
// opens into a round sheet with the cuts through it) and `rosetteLight` is the light that comes through the cuts
// (the same star-shaped openings, lit). Give both layers the same fold count, depth, cut and unfold so the light sits
// exactly in the openings.
//
// The pattern is made in folded coordinates, the way the paper is: the angle is folded about the petal line (straight
// up) and the fold lines half a sector away, so every cut is mirrored and repeated all the way round. The openings are
// an oval on the petal line, a round hole and a V notch on the fold line, and a lobed star at the centre.
import { defineShape } from '../core/define.ts';

/** Parameters both shapes read. */
const PATTERN = {
  /** Paper radius as a fraction of the quad half-size; leave room outside for the light's soft edge. */
  radius: 0.86,
  /** Folds of the sheet: petals round the rosette. Rounded to a whole number. */
  folds: 8,
  /** How deep the cuts bite, 0.1 shallow to 0.7 deep: the V notches reach in from the rim and the petals lengthen. */
  depth: 0.35,
  /** How far the blade has cut, 0 none to 1 all of it. The cuts exist from the rim inward as far as this. */
  cut: 1,
  /** How far the folded wedge has opened, 0 folded to 1 a whole round sheet. */
  unfold: 1,
  /** Size of the openings as a share of the usual size. */
  gape: 1,
};

// Shared GLSL: the signed distance to the openings (negative inside one) and the wedge the sheet is open to.
const PATTERN_GLSL = `
float holeDist(vec2 uv) {
  float R = p_radius;
  float n = max(3.0, floor(p_folds + 0.5));
  float sector = 6.2831853 / n;
  float hs = 0.5 * sector;
  float t = atan(uv.x, uv.y);
  float f = abs(t - sector * floor(t / sector + 0.5));
  float r = length(uv);
  vec2 q = r * vec2(sin(f), cos(f));
  // V notch in the rim, on the fold line between two petals. Its tip is at r0.
  float r0 = R * (1.0 - 0.85 * p_depth);
  float g = (hs - f) * r;
  float wn = 0.42 * hs * R * clamp((r - r0) / max(R - r0, 0.001), 0.0, 1.0);
  float dNotch = max((g - wn) * 0.8, (r0 - r) * 0.8);
  // The oval petal on the petal line.
  float ay = (0.07 + 0.22 * p_depth) * R * p_gape;
  float cy = 0.58 * R;
  float ax = min(0.10 * R * p_gape, 0.45 * cy * sin(hs));
  vec2 e = (q - vec2(0.0, cy)) / vec2(ax, ay);
  float dOval = (length(e) - 1.0) * min(ax, ay);
  // A round hole on the fold line, nearer the centre.
  vec2 fl = vec2(sin(hs), cos(hs));
  float dDot = length(q - 0.30 * R * fl) - 0.032 * R * p_gape;
  // A scallop in the rim on the petal line.
  float dScal = length(q - vec2(0.0, R)) - 0.055 * R * p_gape;
  // The lobed star at the centre, pointing at the petals.
  float dStar = (r - 0.12 * R * p_gape * (1.0 + 0.4 * cos(n * t))) * 0.8;
  float d = min(min(dNotch, dOval), min(dDot, min(dScal, dStar)));
  // Only as much as the blade has cut so far, from the rim inwards.
  return max(d, (1.0 - p_cut) * R - r);
}
float wedgeDist(vec2 uv) {
  float n = max(3.0, floor(p_folds + 0.5));
  float sector = 6.2831853 / n;
  float w = mix(sector, 7.0, clamp(p_unfold, 0.0, 1.0));
  return (abs(atan(uv.x, uv.y)) - 0.5 * w) * max(length(uv), 0.05);
}`;

export const rosettePaper = defineShape({
  name: 'rosette-paper',
  about:
    'A round sheet of cut paper: c0 the paper, c1 its deeper edge where it is cut and creased. It starts as a folded ' +
    'wedge, is cut from the rim inward and opens into a whole rosette. thin is not set: it shrinks as it fades.',
  params: PATTERN,
  glsl: `${PATTERN_GLSL}
vec4 shape(vec2 uv) {
  float R = p_radius;
  float r = length(uv);
  float dHole = holeDist(uv);
  float dWedge = wedgeDist(uv);
  float d = max(max(r - R, -dHole), dWedge);
  vec3 col = mix(c0, c1, smoothstep(0.5, 1.0, r / R) * 0.5);
  // The cut edge shows the paper's thickness: deeper colour right beside every opening.
  col = mix(col, c1, (1.0 - smoothstep(0.0, 0.03, dHole)) * 0.7);
  // While it is folded the creases on both sides of the wedge are darker.
  float crease = (1.0 - smoothstep(0.0, 0.1, -dWedge)) * (1.0 - smoothstep(0.65, 1.0, p_unfold));
  col = mix(col, c1, crease * 0.7);
  return vec4(inked(col, d), fillw(d, 0.2));
}`,
});

export const rosetteLight = defineShape({
  name: 'rosette-light',
  about:
    'The light that comes through a rosette: the same star-shaped openings, lit with c0 at the edge and c1 deep inside, ' +
    'and a soft penumbra in soft themes. Lay it on the table beside the sheet with the same pattern parameters.',
  params: { ...PATTERN, blur: 0.08 },
  glsl: `${PATTERN_GLSL}
vec4 shape(vec2 uv) {
  float R = p_radius;
  float r = length(uv);
  float dHole = holeDist(uv);
  float dWedge = wedgeDist(uv);
  float d = max(max(r - R, dHole), dWedge);
  float a = max(fillw(d, 0.2), EDGE * 0.35 * halo(max(d, 0.0), p_blur * 0.5 + 0.01));
  float dim = mix(1.0, 1.0 - 0.4 * clamp(r / R, 0.0, 1.0), EDGE);
  vec3 col = mix(c0, c1, smoothstep(0.0, 0.07, -d) * 0.9);
  return vec4(col, a * dim);
}`,
});
