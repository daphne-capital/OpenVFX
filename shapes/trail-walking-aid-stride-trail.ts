// Shapes for trail.walking-aid-stride-trail:
// 1. caneTripodBase: ground-plane three-footed (tripod) cane ferrule with rubber foot pads tapping in rhythm.
// 2. caneStem: lower shaft and ferrule collar rising cleanly above the tripod hub, bobbing down onto the floor on each tap.
// 3. caneTapRing: soft blooming ring of light around the rubber tips on each floor contact, fading cleanly to wait.
// 4. caneFootRipples: three synchronized contact ripples beneath the three rubber feet linked by a subtle triad arc.
// 5. caneStrideDots: receding dotted cadence marks along the walker's path (-x) that echo softly with each step.
import { defineShape } from '../core/define.ts';

const SHARED = `
vec4 waOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float waSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
`;

export const caneTripodBase = defineShape({
  name: 'cane-tripod-base',
  about:
    'A three-footed tripod cane base on the floor: central ferrule hub, three angled legs and three rubber tips ' +
    '(c0 tripod legs and hub, c1 bright tap contact core, c2 rubber foot tips and ferrule collar).',
  params: {
    /** Radial spread of the three rubber feet in uv units. */
    spread: 0.48,
    /** Tap contact pulse 0..1: 1 right as the rubber tips touch the floor, 0 while waiting between taps. */
    tap: 0,
    /** Tap brightness multiplier 0.45..1.65. */
    bright: 1,
    /** Base rotation angle in radians. */
    angle: 0.25,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sp = max(p_spread, 0.08);
  float tap = clamp(p_tap, 0.0, 1.0);
  float br = clamp(p_bright, 0.3, 2.0);
  vec2 p = rot2(p_angle) * uv;

  // Three rubber feet spaced 120 degrees apart.
  vec2 f0 = vec2(1.0, 0.0) * sp;
  vec2 f1 = vec2(-0.5, 0.8660254) * sp;
  vec2 f2 = vec2(-0.5, -0.8660254) * sp;

  float strutW = max(sp * 0.14, 0.75 * PIXEL);
  float dStruts = min(waSegment(p, vec2(0.0), f0), min(waSegment(p, vec2(0.0), f1), waSegment(p, vec2(0.0), f2))) - strutW;

  // Rubber foot pads swell slightly on contact pressure as the cane touches down.
  float footR = sp * (0.28 + 0.06 * tap * min(br, 1.4));
  float dFeet = min(length(p - f0), min(length(p - f1), length(p - f2))) - footR;

  // Central ferrule hub.
  float hubR = sp * 0.28;
  float dHub = length(p) - hubR;

  float dBody = min(min(dStruts, dFeet), dHub);
  float bodyA = max(fillw(dBody, 0.32), (1.0 - S) * EDGE * 0.35 * halo(max(dBody, 0.0), sp * 0.25));

  // Rubber foot pads in c2 (accent/primary) for unmistakable three-tip contrast even during calm wait frames.
  float feetA = fillw(dFeet, 0.28);

  // Subtle floor contact glow halo hugging the three tips during tap contact (soft themes).
  float tipHalo = (1.0 - S) * EDGE * 0.55 * tap * min(br, 1.4) * halo(max(dFeet, 0.0), footR * 1.4);

  // Bright core contact dots inside each rubber foot when tapped down (c1).
  float padCoreR = footR * mix(0.36, 0.64, tap) * clamp(0.78 + 0.22 * br, 0.65, 1.25);
  float dPadCore = min(length(p - f0), min(length(p - f1), length(p - f2))) - padCoreR;
  float padCoreA = fillw(dPadCore, 0.24) * (0.4 + 0.6 * tap);

  // Ferrule collar ring around hub (c2).
  float collarD = abs(length(p) - hubR * 0.74) - max(sp * 0.075, 0.75 * PIXEL);
  float collarA = fillw(collarD, 0.24);

  vec4 col = vec4(c0, bodyA * mix(0.88 + 0.12 * tap, 1.0, S));
  col = waOver(vec4(c2, clamp(max(feetA, collarA) * mix(0.92, 1.0, S), 0.0, 1.0)), col);
  col = waOver(vec4(c1, clamp(max(padCoreA, tipHalo), 0.0, 1.0)), col);

  float inkD = dBody * max(1.0, 0.11 / max(footR, 1e-4));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});

export const caneStem = defineShape({
  name: 'cane-stem',
  about:
    'Lower cane shaft and ferrule collar rising upright from the tripod hub, bobbing gently down on each tap: ' +
    'c0 cane shaft, c1 bright metallic ferrule ring and specular gleam, c2 warm handle taper accent.',
  params: {
    /** Vertical lift offset in uv units (0 when planted on the floor, rises slightly while waiting). */
    lift: 0,
    /** Tap contact pulse 0..1. */
    tap: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float lift = clamp(p_lift, 0.0, 0.35);
  float tap = clamp(p_tap, 0.0, 1.0);

  // Slightly tilted lower cane shaft rising cleanly from the centre ferrule (0, lift) upward and slightly right.
  vec2 bot = vec2(0.0, lift);
  vec2 top = vec2(0.16, 0.78 + lift);
  vec2 pa = uv - bot, ba = top - bot;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  float w = max(mix(0.085, 0.068, h), 0.85 * PIXEL);
  float dShaft = length(pa - ba * h) - w;

  // Smooth upper fade so the cane shaft implies continuation cleanly without a harsh chopped edge.
  float topFade = S > 0.5 ? step(h, 0.96) : 1.0 - smoothstep(0.68, 1.0, h);
  float shaftA = max(fillw(dShaft, 0.25), (1.0 - S) * EDGE * 0.35 * halo(max(dShaft, 0.0), 0.08)) * topFade;

  // Metallic brass/bright ferrule collar near the bottom of the shaft (c1 & c2).
  float collarBand = 1.0 - smoothstep(0.10, 0.22, abs(h - 0.18));
  float dCollar = length(pa - ba * clamp(h, 0.10, 0.26)) - max(w * 1.24, 0.9 * PIXEL);
  float collarA = fillw(dCollar, 0.22);

  // Thin vertical specular highlight running along the left side of the shaft (c1).
  vec2 perp = normalize(vec2(-ba.y, ba.x));
  float side = dot(pa - ba * h, perp);
  float dSpec = max(abs(side - w * 0.36) - max(w * 0.22, 0.65 * PIXEL), abs(h - 0.45) - 0.36);
  float specA = fillw(dSpec, 0.18) * topFade * mix(0.55 + 0.4 * tap, 1.0, S);

  // Subtle decorative inlay band near the upper stem to reinforce the crafted walking-cane silhouette.
  float bandMask = 1.0 - smoothstep(0.04, 0.08, abs(h - 0.68));
  float dBand = length(pa - ba * clamp(h, 0.63, 0.73)) - max(w * 1.12, 0.85 * PIXEL);
  float bandA = fillw(dBand, 0.2) * topFade;

  vec4 col = vec4(mix(c0, c2, collarBand * 0.5), shaftA * mix(0.92, 1.0, S));
  col = waOver(vec4(c2, bandA * mix(0.75, 1.0, S) * bandMask), col);
  col = waOver(vec4(mix(c2, c1, 0.45 + 0.45 * tap), collarA), col);
  col = waOver(vec4(c1, specA), col);

  float dAll = min(dShaft, dCollar);
  float inkD = dAll * max(1.0, 0.09 / max(w, 1e-4));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});

export const caneTapRing = defineShape({
  name: 'cane-tap-ring',
  about:
    'Soft metronome ring of light blooming outward around a cane tip on each floor tap, then fading to wait: ' +
    'c0 main light ring, c1 hot inner tap lip and floor flash, c2 outer halo corona.',
  params: {
    /** Current ring radius in uv units (grows outward during each tap). */
    radius: 0.65,
    /** Ring half-width in uv units (thins cleanly to 0 in flat themes). */
    width: 0.08,
    /** Tap envelope 0..1: 1 at contact peak, 0 while waiting between taps. */
    pulse: 1,
    /** Brightness multiplier 0.45..1.65. */
    bright: 1,
    /** 1 for flat themes (opaque thinning ring, zero grey smudge or checkerboard). */
    solid: 0,
  },
  thin: 'width',
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float pulse = clamp(p_pulse, 0.0, 1.0);
  if (pulse <= 0.005) return vec4(c0, 0.0);

  float R = max(p_radius, 0.01);
  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (step(mix(1e-4, 0.55 * px, S), w) < 0.5) return vec4(c0, 0.0);

  float br = clamp(p_bright, 0.35, 2.0);
  float len = length(uv);
  float wSafe = max(w, 0.85 * PIXEL);
  float dSafe = abs(len - R) - wSafe;

  float coreA = fill(dSafe);
  float haloR = wSafe * (3.0 + 1.25 * br) + 0.055;
  float softGlow = (1.0 - S) * EDGE * 0.92 * min(br, 1.55) * halo(max(dSafe, 0.0), haloR);

  // Soft warm floor pool inside the ring right as the tap hits (soft themes only).
  float poolA = (1.0 - S) * EDGE * 0.40 * min(br, 1.45) * pulse * halo(max(len - R * 0.34, 0.0), max(R * 0.90, 0.08));

  float innerLip = stroke(len - (R - wSafe * 0.32), max(wSafe * 0.38, 0.7 * PIXEL));
  float outerEdge = stroke(len - (R + wSafe * 0.48), max(wSafe * 0.32, 0.7 * PIXEL));

  vec3 ringRgb = mix(c0, c2, clamp(outerEdge * 0.72 + (1.0 - coreA) * 0.5, 0.0, 1.0));
  ringRgb = mix(ringRgb, c1, clamp(innerLip * (0.5 + 0.45 * min(br, 1.35)) + 0.3 * pulse, 0.0, 1.0));

  float a = clamp(max(max(coreA, softGlow), poolA) * mix(clamp(pulse * (0.72 + 0.38 * br), 0.0, 1.0), 1.0, S), 0.0, 1.0);
  float inkD = dSafe * max(1.0, 0.085 / max(wSafe, 1e-4));
  return vec4(inked(ringRgb, inkD), a);
}`,
});

export const caneFootRipples = defineShape({
  name: 'cane-foot-ripples',
  about:
    'Three small synchronized contact ripples blooming beneath the three rubber feet of a tripod cane plus a connecting triad arc: ' +
    'c0 triple foot ripples, c1 bright contact crest, c2 linking triad arc.',
  params: {
    /** Radial offset of the three rubber feet in uv units. */
    spread: 0.34,
    /** Current ripple radius around each foot in uv units. */
    radius: 0.22,
    /** Ripple ring half-width in uv units. */
    width: 0.04,
    /** Tap envelope 0..1. */
    pulse: 1,
    /** Rotation matching caneTripodBase. */
    angle: 0.25,
    /** 1 for flat themes. */
    solid: 0,
  },
  thin: 'width',
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float pulse = clamp(p_pulse, 0.0, 1.0);
  if (pulse <= 0.005) return vec4(c0, 0.0);

  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (step(mix(1e-4, 0.55 * px, S), w) < 0.5) return vec4(c0, 0.0);

  vec2 p = rot2(p_angle) * uv;
  float sp = max(p_spread, 0.06);
  float rr = max(p_radius, 0.02);
  float wSafe = max(w, 0.85 * PIXEL);

  vec2 f0 = vec2(1.0, 0.0) * sp;
  vec2 f1 = vec2(-0.5, 0.8660254) * sp;
  vec2 f2 = vec2(-0.5, -0.8660254) * sp;

  float d0 = abs(length(p - f0) - rr) - wSafe;
  float d1 = abs(length(p - f1) - rr) - wSafe;
  float d2 = abs(length(p - f2) - rr) - wSafe;
  float dRipples = min(d0, min(d1, d2));

  float triW = max(wSafe * 0.58, 0.75 * PIXEL);
  float dTri = min(waSegment(p, f0, f1), min(waSegment(p, f1, f2), waSegment(p, f2, f0))) - triW;

  float ripA = max(fillw(dRipples, 0.22), (1.0 - S) * EDGE * 0.65 * halo(max(dRipples, 0.0), wSafe * 2.5 + 0.025));
  float triA = max(fillw(dTri, 0.2), (1.0 - S) * EDGE * 0.45 * halo(max(dTri, 0.0), triW * 2.2 + 0.02)) * mix(0.65, 1.0, S);

  vec4 col = vec4(c2, triA);
  vec3 ripRgb = mix(c0, c1, clamp(0.3 + 0.5 * pulse, 0.0, 1.0));
  col = waOver(vec4(ripRgb, ripA), col);

  float a = clamp(col.a * mix(pulse, 1.0, S), 0.0, 1.0);
  float dAll = min(dRipples, dTri);
  float inkD = dAll * max(1.0, 0.08 / max(wSafe, 1e-4));
  return vec4(inked(col.rgb, inkD), a);
}`,
});

export const caneStrideDots = defineShape({
  name: 'cane-stride-dots',
  about:
    'Receding dotted cadence marks left along the floor behind the tripod cane (-x), brightening in step with each tap: ' +
    'c0 main dot body, c1 dot rim ring, c2 bright tap-echo centre.',
  params: {
    /** Number of stride trail dots behind the cane (1..4). */
    count: 3,
    /** Tap echo brightness 0..1. */
    pulse: 0.5,
    /** Size multiplier for the dots. */
    dotScale: 1,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float n = floor(p_count + 0.5);
  if (n < 0.5) return vec4(c0, 0.0);

  float pulse = clamp(p_pulse, 0.0, 1.0);
  float sc = clamp(p_dotScale, 0.4, 1.8);
  vec4 col = vec4(c0, 0.0);
  float dMin = 10.0;

  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    if (fi < n) {
      float x = -0.34 - fi * 0.20;
      float y = (mod(fi, 2.0) < 0.5 ? -0.055 : 0.055) * (0.7 + 0.2 * fi);
      float decay = 1.0 - fi * 0.17;
      float r = (0.075 * decay * sc) * (0.86 + 0.24 * pulse);
      float d = length(uv - vec2(x, y)) - max(r, 0.9 * PIXEL);
      dMin = min(dMin, d);

      float fillA = max(fillw(d, 0.25), (1.0 - S) * EDGE * 0.55 * halo(max(d, 0.0), r * 1.4 + 0.02));
      float rimD = abs(length(uv - vec2(x, y)) - r * 0.85) - max(r * 0.22, 0.7 * PIXEL);
      float rimA = fillw(rimD, 0.2);
      float coreD = length(uv - vec2(x, y)) - r * 0.38;
      float coreA = fillw(coreD, 0.2) * (0.45 + 0.55 * pulse);

      vec3 dotRgb = mix(c0, c1, clamp(rimA * 0.75, 0.0, 1.0));
      dotRgb = mix(dotRgb, c2, clamp(coreA, 0.0, 1.0));
      float dotA = clamp(fillA * mix(decay * (0.55 + 0.45 * pulse), 1.0, S), 0.0, 1.0);
      col = waOver(vec4(dotRgb, dotA), col);
    }
  }

  float inkD = dMin * max(1.0, 0.08 / max(0.06 * sc, 1e-4));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});
