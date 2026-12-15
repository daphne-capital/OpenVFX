// Custom shapes for tech.retry-backoff-steps: a firm heliograph landing knock, beveled stairwell treads and chamfered timer pips.
import { defineShape } from '../core/define.ts';

/**
 * A round, firm landing knock of light: a crisp primary medallion with a hot inner core, an accent collar ring
 * and four cardinal landing ticks. Soft themes add a bounded radial bloom; flat themes stay solid with balanced ink.
 */
export const heliographKnock = defineShape({
  name: 'heliograph-knock',
  about: 'A round heliograph knock medallion with a bright core, accent collar ring and four cardinal ticks.',
  params: { radius: 0.72, collar: 0.14, coreFrac: 0.42, bloom: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float bodyR = p_radius * 0.76;
  float coreR = p_radius * p_coreFrac;
  float collarR = p_radius * 0.91;
  float collarHalf = max(p_collar * 0.5, 0.75 * PIXEL);

  float dBody = r - bodyR;
  float dCore = r - coreR;
  float dCollar = abs(r - collarR) - collarHalf;

  // Four crisp cardinal landing ticks seated on the outer collar.
  vec2 a = abs(uv);
  float tickHalf = max(p_collar * 0.36, 0.65 * PIXEL);
  float dTickH = max(abs(r - collarR) - p_collar * 0.9, a.y - tickHalf);
  float dTickV = max(abs(r - collarR) - p_collar * 0.9, a.x - tickHalf);
  float dTicks = min(dTickH, dTickV);
  float dRing = min(dCollar, dTicks);

  float bodyCov = fill(dBody);
  float ringCov = fillw(dRing, max(p_collar * 2.2, 0.12));
  float solidCov = max(bodyCov, ringCov);

  // Soft bloom tapers cleanly to zero before the quad edge so it never clips into a box.
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, r);
  float bloomCov = EDGE * 0.52 * p_bloom * halo(max(min(dBody, dCollar), 0.0), 0.24) * edgeFade;
  float cover = max(solidCov, bloomCov) * step(1.1 * px, p_radius);

  // Colour composition: c0 primary disc, c1 hot core centre, c2 accent collar and ticks.
  float coreMix = fillw(dCore, max(coreR * 1.4, 0.1));
  vec3 discRgb = mix(c0, c1, coreMix);
  float ringPick = clamp(ringCov * (1.0 - bodyCov * 0.85), 0.0, 1.0);
  vec3 solidRgb = mix(discRgb, c2, ringPick);

  float dAll = min(dBody, dRing);
  float inkScale = max(1.0, 0.08 / max(collarHalf, 1e-4));
  float inkD = dAll * mix(1.0, inkScale, ringPick);
  vec3 inkedRgb = inked(solidRgb, inkD);
  vec3 finalRgb = mix(mix(c0, c2, 0.35), inkedRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * An architectural limestone stairwell step: a bold top landing tread (c0), a distinct lower riser face (c1)
 * with subtle masonry chamfer, and a sweeping accent landing-edge pulse strip (c2) that lights up when a retry fires.
 */
export const stairTread = defineShape({
  name: 'tech-retry-backoff-steps-stair-tread',
  about: 'A beveled stairwell step with a top landing lip (c0), deeper riser face (c1) and pulsing accent strip (c2).',
  params: { fillX: 0.88, fillY: 0.62, lip: 0.44, slant: 0.18, pulse: 0.6, bloom: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hx = max(p_fillX, 0.001);
  float hy = max(p_fillY, 0.001);

  // Architectural stepped perspective: top tread shifts slightly left, riser drops straight underneath.
  float splitY = hy * (1.0 - 2.0 * p_lip);
  float skew = max(uv.y - splitY, 0.0) * p_slant * 1.6;
  vec2 q = vec2(uv.x + skew - hy * p_slant * 0.4, uv.y);

  float rad = min(hy * 0.2, 0.1);
  vec2 inner = max(vec2(hx - rad, hy - rad), vec2(0.005));
  vec2 b = abs(q) - inner;
  float dSlab = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - rad;

  float solidCov = fillw(dSlab, max(hy * 1.8, 0.16));
  float boxR = max(abs(uv.x), abs(uv.y));
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, boxR);
  float bloomCov = EDGE * (0.35 + 0.3 * p_pulse) * p_bloom * halo(max(dSlab, 0.0), 0.22) * edgeFade;
  float visible = step(1.2 * px, hx) * step(1.1 * px, hy);
  float cover = max(solidCov, bloomCov) * visible;

  // Top landing lip (c0) over deeper stone riser face (c1).
  float lipMask = smoothstep(-0.04, 0.04, q.y - splitY);
  // Crisp step-nose bevel line right where top tread meets riser.
  float noseLine = 1.0 - smoothstep(0.0, max(hy * 0.2, 1.3 * px), abs(q.y - splitY));
  // Illuminated landing strip along the upper lip, brightest during the step's initial pulse.
  float dBar = max(abs(q.x + hx * 0.16) - hx * (0.62 + 0.16 * p_pulse), abs(q.y - (splitY + hy) * 0.5) - hy * p_lip * 0.4);
  float barMask = fillw(dBar, max(hy * 0.9, 0.08)) * lipMask;
  // Leading-edge landing notch on the left side of the riser for strong stepped silhouette in flat styles.
  float dAnchor = max(abs(q.x + hx * 0.7) - hx * 0.14, abs(q.y - (splitY - hy) * 0.5) - hy * 0.26);
  float anchorMask = fillw(dAnchor, max(hy * 0.9, 0.08)) * (1.0 - lipMask);

  vec3 faceRgb = mix(c1, c0, lipMask);
  float accentAmt = clamp(max(barMask * (0.48 + 0.5 * p_pulse), max(noseLine * 0.58, anchorMask * 0.78)), 0.0, 1.0);
  faceRgb = mix(faceRgb, c2, accentAmt);

  float inkD = dSlab * max(1.0, 0.11 / max(hy, 1e-4));
  vec3 inkedRgb = inked(faceRgb, inkD);
  vec3 finalRgb = mix(mix(c0, c1, 0.45), inkedRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * A chamfered backoff timer pip: a crisp octagonal signal dot with a recessed secondary bezel (c1),
 * vivid accent jewel (c0) and hot centre glint (c2).
 */
export const timerPip = defineShape({
  name: 'timer-pip',
  about: 'A chamfered timer counter dot with a secondary bezel (c1), accent body (c0) and hot centre (c2).',
  params: { radius: 0.74, inner: 0.54, lit: 1, bloom: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 a = abs(uv);
  float oct = max(max(a.x, a.y), (a.x + a.y) * 0.70710678);
  float dOuter = oct - p_radius;
  float dInner = oct - p_radius * p_inner;

  float solidCov = fillw(dOuter, max(p_radius * 1.8, 0.14));
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloomCov = EDGE * 0.52 * p_bloom * p_lit * halo(max(dOuter, 0.0), 0.24) * edgeFade;
  float cover = max(solidCov, bloomCov) * step(1.1 * px, p_radius);

  float innerMask = fillw(dInner, max(p_radius * 1.1, 0.1));
  vec3 jewelRgb = mix(c0, c2, p_lit * 0.55);
  vec3 bodyRgb = mix(c1, jewelRgb, innerMask);
  float inkD = dOuter * max(1.0, 0.1 / max(p_radius, 1e-4));
  vec3 inkedRgb = inked(bodyRgb, inkD);
  vec3 finalRgb = mix(c0, inkedRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
