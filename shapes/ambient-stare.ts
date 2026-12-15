// Shapes for the punch-in stare: a wide startled eye, a frozen grin of teeth, and a lens that pushes the picture in.
// Colours come only from c0, c1 and c2, the layer's colours, so a game's colours reach every part.
import { defineShape } from '../core/define.ts';

/** A round, wide-open eye: a pale white, an iris with a deep rim, a small pupil and a glint. */
export const stareEye = defineShape({
  name: 'stare-eye',
  about: 'A wide startled eye: c0 the white, c1 the iris, c2 its deep rim and pupil. iris and pupil are shares of the eye and of the iris.',
  params: { iris: 0.55, pupil: 0.3, look: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float R = 0.8;
  float d = length(uv) - R;
  vec2 g = uv - vec2(p_look * 0.25 * R, 0.0);
  float ri = length(g);
  float irisR = p_iris * R;
  vec3 col = c0;
  // A faint shading of the white toward its rim, so the eyeball is round and not a flat disc.
  col = mix(col, mix(c0, c1, 0.6), smoothstep(0.5, 1.0, length(uv) / R) * 0.8);
  float iris = fillw(ri - irisR, 0.5);
  vec3 ic = mix(c1, c2, smoothstep(0.45, 1.0, ri / max(irisR, 0.001)) * 0.8);
  col = mix(col, ic, iris);
  float pupil = fillw(ri - p_pupil * irisR, 0.3);
  col = mix(col, c2, pupil);
  // A glint of the white, up and to the left of the pupil.
  float glint = fillw(length(g - vec2(-0.28, 0.3) * irisR) - 0.2 * irisR, 0.15);
  col = mix(col, c0, glint);
  float a = max(fill(d), EDGE * 0.4 * halo(max(d, 0.0), 0.12));
  return vec4(inked(col, d), a);
}`,
});

/** A wide, frozen grin: a lens of teeth with a lip line and gaps between them. */
export const stareGrin = defineShape({
  name: 'stare-grin',
  about: 'A wide grin: c0 the teeth, c2 the gaps and the lip line. curve lifts the corners, open is how tall the mouth is, teeth is the count across.',
  params: { curve: 0.5, open: 0.3, teeth: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float w = 0.8;
  float x = uv.x / w;
  float ax = min(abs(x), 1.0);
  float mid = p_curve * 0.45 * (ax * ax - 0.5);
  float h = p_open * pow(max(1.0 - ax * ax, 0.0), 0.7) + 0.004;
  float d = max(abs(uv.y - mid) - h, abs(uv.x) - w) * 0.72;
  float s = (x * 0.5 + 0.5) * p_teeth;
  float gapD = min(fract(s), 1.0 - fract(s)) / p_teeth * 2.0 * w;
  float gap = fillw(gapD - 0.016, 0.05);
  float lip = fillw(abs(uv.y - mid) - 0.014, 0.05);
  vec3 teeth = mix(c0, c1, clamp((mid - uv.y) / max(h, 0.01) * 0.5 + 0.15, 0.0, 0.8));
  vec3 col = mix(teeth, c2, max(gap, lip));
  float a = max(fill(d), EDGE * 0.35 * halo(max(d, 0.0), 0.1));
  return vec4(inked(col, d), a);
}`,
});

/**
 * A lens that pushes the picture in toward the effect: everything within `radius` effect units is magnified, most at the
 * centre, and `flat` adds a plain zoom of the whole screen. amount is how far the picture is drawn in, 0 to about 0.6.
 */
export const punchLens = defineShape({
  name: 'punch-lens',
  about: 'Pushes the picture behind it in toward the effect, like a hard camera punch-in. amount is how far; radius how wide a lens; flat how much of it is a plain zoom of the whole screen.',
  params: { amount: 0.3, radius: 6, flat: 0.4 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float r = length(q) / max(p_radius, 0.01);
  float lens = max(0.0, 1.0 - r * r);
  float f = p_amount * (p_flat + (1.0 - p_flat) * lens * lens);
  return -q * f * UNIT * 0.5;
}`,
});
