// Bespoke WGSL-portable shapes for trail.glove-cutting-table:
// 1. glovePatternSheet: organic trimmed leather hide mat with a tailored glove paper pattern and registration notches.
// 2. tailorChalkWedge: angled triangular tailor's chalk wedge riding the gusset stroke with a bright contact tip.
import { defineShape } from '../core/define.ts';

const HELPERS = `
float gcBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float gcSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 gcOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const glovePatternSheet = defineShape({
  name: 'glove-pattern-sheet',
  about:
    'A trimmed leather hide swatch (c1) overlaid with a shaped glove-cutting paper pattern (c0) and tailor registration notches (c2).',
  params: {
    /** Opening and closing scale 0..1. */
    open: 1,
    /** Curved thumb-gusset arch depth 0.45..1.45 matching the chalk stroke. */
    arch: 0.92,
    /** 1 for flat themes (crisp inked pattern edges, no translucent haze), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float FIT = 1.26;
  float S = clamp(p_solid, 0.0, 1.0);
  float O = clamp(p_open, 0.0, 1.0);
  if (O <= 0.005) return vec4(0.0);

  vec2 p = (uv * FIT) / max(O, 0.05);
  vec4 col = vec4(0.0);

  // 1. Organic trimmed workbench leather hide swatch underneath in c1.
  float hideWave = 0.045 * sin(p.x * 4.5 + 0.6) + 0.03 * cos(p.y * 5.2);
  float dHide = (gcBox(p - vec2(0.0, -0.02), vec2(0.84, 0.58), 0.16) + hideWave) / FIT;
  float hideGrain = 0.5 + 0.5 * sin(p.x * 13.0 + p.y * 8.0);
  vec3 hideRgb = mix(c1, c0, 0.1 * hideGrain);
  float hideA = max(fill(dHide), (1.0 - S) * EDGE * 0.25 * halo(max(dHide, 0.0), 0.07));
  col = gcOver(vec4(inked(hideRgb, dHide), hideA * mix(0.88, 1.0, S)), col);

  // 2. Shaped glove-cutting paper pattern resting atop the hide in c0:
  // tapered wrist cuff on the left, flared palm, and rounded thumb-gusset lobe arching at the top.
  float cuffTaper = 0.06 * clamp(-p.x, 0.0, 0.8);
  float dPalm = gcBox(p - vec2(0.02, -0.05), vec2(0.68, 0.39 - cuffTaper), 0.07);
  float dGussetLobe = (length((p - vec2(0.02, 0.16)) / vec2(0.46, 0.30 + 0.10 * clamp(p_arch, 0.4, 1.5))) - 1.0) * 0.32;
  // Small triangular tailor's alignment notch cut into the left wrist edge.
  float dNotch = -(length(p - vec2(-0.68, -0.06)) - 0.075);
  float dPattern = max(min(dPalm, dGussetLobe), dNotch) / FIT;
  float paperBand = smoothstep(-0.42, 0.44, p.y);
  vec3 paperRgb = mix(c0, c2, 0.12 * paperBand);
  col = gcOver(vec4(inked(paperRgb, dPattern), fill(dPattern) * mix(0.92, 1.0, S)), col);

  // 3. Printed tailor's drafting cuff band, brass cutting ruler strip and thumb-gusset trim in c2 (accent).
  float dCuffBand = max(gcBox(p - vec2(0.02, -0.34), vec2(0.66, 0.095), 0.02) / FIT, dPattern + 0.015);
  float rulerTicks = 1.0 - 0.35 * step(0.65, fract(p.x * 10.0)) * step(-0.36, p.y);
  col = gcOver(vec4(c2 * rulerTicks, fillw(dCuffBand, 0.18) * mix(0.86, 1.0, S)), col);

  // Inner printed seam-allowance ribbon tracing the pattern perimeter in c2.
  float dSeam = abs(dPattern + 0.055) - 0.018;
  float seamDash = step(0.24, fract((p.x * 1.1 + p.y) * 5.5));
  col = gcOver(vec4(c2, fillw(dSeam, 0.16) * seamDash * mix(0.82, 0.96, S)), col);

  // Brass pattern weights anchoring the corners in c2.
  float dPin1 = (length(p - vec2(-0.52, -0.26)) - 0.052) / FIT;
  float dPin2 = (length(p - vec2(0.54, -0.26)) - 0.052) / FIT;
  float dPin3 = (length(p - vec2(0.52, 0.17)) - 0.048) / FIT;
  float dPin4 = (length(p - vec2(-0.48, 0.17)) - 0.048) / FIT;
  float dPins = min(min(dPin1, dPin2), min(dPin3, dPin4));
  float pinA = max(fillw(dPins, 0.18), (1.0 - S) * EDGE * 0.45 * halo(max(dPins, 0.0), 0.05));
  col = gcOver(vec4(inked(c2, dPins * 1.4), pinA), col);

  return col;
}`,
});

export const tailorChalkWedge = defineShape({
  name: 'tailor-chalk-wedge',
  about:
    'An angled flat tailor\'s chalk wedge (c0 tip and face, c1 bevel trim, c2 glowing contact nib) gliding along a pattern stroke.',
  params: {
    /** 0 = pressed on the paper (bright nib), 1 = lifted off the pattern. */
    lift: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float FIT = 1.34;
  float S = clamp(p_solid, 0.0, 1.0);
  float L = clamp(p_lift, 0.0, 1.0);
  // Shift chalk body up-right so its pointed writing tip sits cleanly at uv = (0, 0).
  vec2 p = rot2(-0.48) * (uv * FIT) - vec2(0.30, 0.26 + 0.18 * L);

  vec4 col = vec4(0.0);

  // Tapered triangular tailor's chalk tile (sharp corner tip at bottom-left, rounded grip at top-right).
  float dSideA = dot(p - vec2(-0.38, -0.30), normalize(vec2(-0.44, 0.90)));
  float dSideB = dot(p - vec2(-0.38, -0.30), normalize(vec2(0.90, -0.44)));
  float dBack = length(p - vec2(0.18, 0.18)) - 0.48;
  float dWedge = (max(max(dSideA, dSideB), dBack) - 0.04) / FIT;
  float bevel = smoothstep(-0.24, 0.26, p.x + p.y);
  vec3 chalkRgb = mix(c0, c1, 0.72 * bevel);
  float wedgeA = max(fill(dWedge), (1.0 - S) * EDGE * 0.45 * halo(max(dWedge, 0.0), 0.09));
  col = gcOver(vec4(inked(chalkRgb, dWedge), wedgeA), col);

  // Crisp accent grip stripe across the back of the chalk wedge in c1.
  float dRidge = (gcSeg(p, vec2(-0.08, 0.26), vec2(0.30, -0.06)) - 0.055) / FIT;
  col = gcOver(vec4(c1, fillw(dRidge, 0.18) * fill(dWedge)), col);

  // Bright glowing chalk nib right at the contact point (dims as the chalk lifts).
  float dNib = (length(uv * FIT) - (0.12 + 0.04 * (1.0 - L))) / FIT;
  float nibA = max(fillw(dNib, 0.2), (1.0 - S) * EDGE * 0.72 * halo(max(dNib, 0.0), 0.12)) * (1.0 - 0.75 * L);
  col = gcOver(vec4(c2, clamp(nibA, 0.0, 1.0)), col);

  return col;
}`,
});
