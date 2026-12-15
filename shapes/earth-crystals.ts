// A cracking nodule: one rough half of a stone shell, and the seam of light between two halves. Both are drawn
// from the layer's own parameters only, so the effect decides every motion; nothing here reads T or SEED.
import { defineShape } from '../core/define.ts';

/**
 * One half of a rough stone nodule, flat side toward the cut. The cut edge is lined with a row of crystal teeth.
 * The ellipse's centre sits on the cut line, `cy` above or below the quad's centre so the half fills its quad.
 */
export const geodeHalf = defineShape({
  name: 'geode-half',
  about:
    'One half of a rough stone shell, cut flat: c0 the stone, c1 its lit top and the bright edge of the cut, c2 the crystal ' +
    'teeth that line the cut. rx and ry are the half-width and height as fractions of the quad half-size; cy is the ' +
    'height of the cut line from the quad centre; side is 1 for the upper half, -1 for the lower.',
  params: {
    rx: 0.8,
    ry: 0.5,
    cy: -0.25,
    side: 1,
    /** Lumpiness of the outline, 0 is a smooth dome. */
    rough: 1,
    /** Depth of the crystal teeth along the cut, 0 for none. */
    lip: 1,
    /** Strength of the speckle on the stone. */
    grain: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_cy);
  float side = p_side < 0.0 ? -1.0 : 1.0;
  float lump = (fbm(q * 3.2 + PLAY * 11.0 + side * 4.7) - 0.5) * 0.15 * p_rough;
  float dEll = (length(q / vec2(p_rx, p_ry)) - 1.0) * min(p_rx, p_ry) * 0.9;
  float d = max(dEll + lump, -side * q.y);
  // The stone: speckled, pitted, lit from the upper left, the lower half a little darker.
  float g = fbm(q * 9.0 + PLAY * 5.0);
  vec3 col = c0 * (0.8 + 0.4 * g * p_grain) * (side > 0.0 ? 1.0 : 0.82);
  float pit = smoothstep(0.7, 0.78, fbm(q * 6.0 + 3.1 + PLAY * 3.0));
  col *= 1.0 - 0.3 * pit * p_grain;
  float lit = dot(normalize(q + vec2(1e-4)), vec2(-0.5, 0.85));
  col = mix(col, c1, (side > 0.0 ? 0.42 : 0.16) * smoothstep(0.15, 1.0, lit));
  // Crystal teeth along the cut, and a bright thin edge on the cut itself.
  float t = side * q.y;
  float tooth = 0.05 * p_lip * (0.5 + 0.5 * abs(sin(q.x * 44.0 + 3.0 * vnoise(vec2(q.x * 7.0, PLAY * 5.0)))));
  float teeth = (1.0 - smoothstep(tooth - 0.012, tooth, t)) * step(0.001, p_lip);
  col = mix(col, c2, teeth);
  col = mix(col, c1, (1.0 - smoothstep(0.004, 0.016, t)) * 0.7);
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * The seam of light: a hairline that runs out from the middle along the cut, then a wedge that opens from the
 * hinge end as the halves swing apart. c0 the glow round it, c1 its hot middle.
 */
export const geodeSeam = defineShape({
  name: 'geode-seam',
  about:
    'A glowing crack along the middle of the quad that opens into a wedge: c0 the light round it, c1 its hot middle. ' +
    'half is the nodule half-width as a fraction of the quad half-size; len how far the crack has run (0..1 of it).',
  params: {
    half: 0.66,
    /** How far the crack has run along the cut, 0..1 of the nodule's width. */
    len: 1,
    /** Half-thickness of the hairline, in quad half-size units. */
    hair: 0.012,
    /** Tangent of the half-angle the wedge opens by, from the left end. */
    open: 0,
    /** Half the gap the two halves already stand apart at the hinge, in quad half-size units. */
    gap: 0,
    /** Strength of the glow round it in soft styles. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float tx = uv.x + p_half;
  float hair = max(p_hair, 0.75 * PIXEL);
  // The gap widens from the hinge and closes again toward the far end, so the light spills as a lens, not a wall.
  float far = 1.0 - smoothstep(0.65, 1.0, tx / (2.0 * p_half));
  float h = hair + (p_gap + p_open * max(tx, 0.0)) * far;
  float dx = abs(uv.x) - p_len * p_half;
  float dy = abs(uv.y) - h;
  float a = stroke(uv.y, h) * fill(dx);
  float soft = EDGE * p_bloom * halo(max(dy, 0.0), 0.05 + 0.9 * h) * fill(dx + 0.05);
  float core = stroke(uv.y, h * 0.45) * fill(dx + 0.01);
  // Hot in the middle of the light, the second colour toward its edges.
  vec3 col = mix(c0, c1, max(core, (1.0 - pow(clamp(abs(uv.y) / max(h, 1e-3), 0.0, 1.0), 0.6)) * clamp(h / 0.04, 0.0, 1.0)));
  float d = max(dy, dx);
  return vec4(inked(col, d * max(1.0, 0.08 / max(h, 1e-3))), max(a, soft));
}`,
});
