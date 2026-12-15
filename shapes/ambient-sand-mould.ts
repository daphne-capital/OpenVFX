// Shapes for a casting mould in damp sand, in side view: the sand bed with its cavity, the wooden pattern that
// lifts out of it, and the crisp rim the cavity leaves. Each lays itself out from `hw`, `hh` and `cy` (the quad's
// half-size and centre in effect units) and not from the quad's own size, so a layer that shrinks to close shrinks
// the whole picture. The cavity is a trapezoid: `pw` half-width at the top, `depth`, and walls that lean in by
// `taper` for every unit of depth.
import { defineShape } from '../core/define.ts';

const HELPERS = `
float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 over(vec4 t, vec4 b) {
  float a = t.a + b.a * (1.0 - t.a);
  return vec4((t.rgb * t.a + b.rgb * b.a * (1.0 - t.a)) / max(a, 1e-4), a);
}
float softness() { return clamp((EDGE - 0.2) * 1.5, 0.0, 1.0); }
float fl(float d) { return fillw(d, 0.16); }
vec2 world(vec2 uv) { return uv * vec2(p_hw, p_hh) + vec2(0.0, p_cy); }
// Distance to a trapezoid open at y = 0: walls lean in by taper to the floor at y = -depth.
float trap(vec2 p, float pw, float depth, float taper) {
  float side = (abs(p.x) - (pw + taper * clamp(p.y, -depth, 0.0))) * inversesqrt(1.0 + taper * taper);
  return max(side, max(-p.y - depth, p.y - 0.0));
}
`;

const LAYOUT = { hw: 2, hh: 0.55, cy: -0.4, pw: 0.75, depth: 0.55, taper: 0.12 };

/**
 * The bed of damp sand with a cavity cut in its top: speckled grains, a darker damp band along the bottom, and the
 * hollow's inside shaded darker toward its floor. c0 sand, c1 the hollow and the grains, c2 the damp band.
 */
export const sandBed = defineShape({
  name: 'sand-bed',
  about: 'A slab of damp sand in side view with a trapezoid hollow cut into its top, shaded inside.',
  params: { ...LAYOUT, slab: 1.7, slabH: 0.75, grit: 0.5 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 w = world(uv);
  float k = 1.0 / p_hh;
  float soft = softness();
  float dSlab = sdBox(w - vec2(0.0, -0.5 * p_slabH), vec2(p_slab, 0.5 * p_slabH), 0.05) * k;
  float dCav = trap(w, p_pw, p_depth, p_taper) * k;
  float dSand = max(dSlab, -dCav);
  // Grains: small specks of the darker colour, a share of them by grit, in whole art pixels where the theme has them.
  float cell = 14.0;
  vec2 g = floor(w * cell);
  float speck = step(1.0 - 0.16 * p_grit, hash21(g)) * step(0.0, -dSand - 0.02 * k);
  float damp = smoothstep(-p_slabH * 0.55, -p_slabH, w.y);
  vec3 sand = mix(c0, c2, damp * 0.7);
  sand = mix(sand, c1, speck * 0.8);
  vec4 col = vec4(inked(sand, dSand), fl(dSand));
  // The hollow: darker toward its floor, so it reads as a cavity and not as a missing piece.
  float inHollow = fl(dCav) * step(dSlab, 0.0);
  float depthShade = clamp(-w.y / p_depth, 0.0, 1.0);
  vec3 hollow = soft > 0.5 ? mix(mix(c1, INK, 0.35), INK, depthShade * 0.45) : mix(mix(c1, INK, 0.4), INK, step(0.6, depthShade) * 0.35);
  col = over(vec4(hollow, inHollow), col);
  return col;
}`,
});

/** The wooden pattern: a tapered body that fits the cavity, a stem and a cap to lift it by, with grain. c0 wood, c1 grain and shade, c2 highlight. */
export const mouldPattern = defineShape({
  name: 'mould-pattern',
  about: 'A wooden casting pattern in side view: a tapered body, a stem and a cap, with wood grain; seated in the cavity at the origin.',
  params: { ...LAYOUT, grain: 1, tilt: 0 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = world(uv);
  float c = cos(p_tilt), s = sin(p_tilt);
  p = vec2(c * p.x + s * (p.y + 0.3), -s * p.x + c * (p.y + 0.3) - 0.3);
  float k = 1.0 / p_hh;
  float soft = softness();
  float m = 0.025;
  float dBody = trap(p, p_pw - m, p_depth - m, p_taper);
  float dStem = sdBox(p - vec2(0.0, 0.3), vec2(0.075, 0.3), 0.03);
  float dCap = sdBox(p - vec2(0.0, 0.64), vec2(0.3, 0.07), 0.05);
  float d = min(dBody, min(dStem, dCap)) * k;
  float lines = sin((p.y + 0.15 * sin(p.x * 5.0)) * 34.0 * p_grain);
  float grain = soft > 0.5 ? smoothstep(0.55, 0.95, lines) * 0.5 : step(0.8, lines) * 0.6 * step(p.y, 0.05);
  vec3 wood = mix(c0, c1, grain);
  vec4 col = vec4(inked(wood, d), fl(d));
  float shine = fl(sdBox(p - vec2(-p_pw * 0.55, -0.5 * p_depth), vec2(0.03, 0.4 * p_depth), 0.03) * k) * step(d, -0.02 * k);
  col = over(vec4(c2, shine * mix(0.8, 0.45, soft)), col);
  return col;
}`,
});

/** The crisp edge the hollow leaves: a bright line down both walls and along the floor, fading in as the cavity is cleared. c0 the line, c1 its soft glow. */
export const cavityRim = defineShape({
  name: 'cavity-rim',
  about: 'A bright line tracing the walls and floor of the cavity, with a thin glow outside it in soft styles.',
  params: { ...LAYOUT, line: 1, reveal: 1 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 w = world(uv);
  float k = 1.0 / p_hh;
  float soft = softness();
  float d = trap(w, p_pw, p_depth, p_taper) * k;
  // Only the edge of the hollow below the sand's top, so the open top has no line across it.
  float inside = step(w.y, 0.01);
  float lw = 0.022 * p_line * k;
  float a = stroke(d, lw) * inside * step(-p_depth - 0.05, w.y);
  float halo1 = soft * 0.4 * halo(abs(d), 0.07) * inside;
  return vec4(mix(c1, c0, step(halo1, a)), max(a, halo1) * clamp(p_reveal, 0.0, 1.0));
}`,
});
