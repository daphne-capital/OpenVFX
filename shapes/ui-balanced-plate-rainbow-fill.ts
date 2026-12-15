// Shapes for Balanced Plate Rainbow Fill:
// 1. plateOutlineStroke: round plate outline swept in one bright stroke with inner ceramic lip.
// 2. plateQuarterCross: crisp perpendicular cross splitting the plate into four equal quarters.
// 3. plateQuartersFill: four balanced quarter wedges lighting up in turn with curved rim highlights.
// 4. plateRimGlow: soft curved outer rim glow arcs left behind as each quarter lights up.
import { defineShape } from '../core/define.ts';

/** Round plate outline drawn in one clockwise stroke from the top, with a bright leading tip. */
export const plateOutlineStroke = defineShape({
  name: 'plate-outline-stroke',
  about: 'A round plate outline drawn progressively in one bright clockwise stroke with an inner ceramic rim.',
  params: {
    radius: 0.66,
    width: 0.044,
    sweep: 1,
    fade: 1,
    solid: 0,
  },
  thin: 'width',
  glsl: `
vec4 bprfOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TAU_F = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float fd = clamp(p_fade, 0.0, 1.0);
  float sw = clamp(p_sweep, 0.0, 1.0);
  if (sw < 0.005 || fd < 0.005) return vec4(c0, 0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  // Clockwise angle starting from 12 o'clock (0..1 around the rim).
  float cw = fract(0.25 - atan(uv.y, uv.x) / TAU_F);
  float R = p_radius;
  float w = p_width * mix(1.0, fd, S);
  float wDraw = max(w, 0.95 * PIXEL * S);
  float on = step(mix(1e-4, max(0.022, 0.85 * px), S), w);

  // Arc mask with rounded endcaps at start (0) and leading head (sw).
  float arcDist = 0.0;
  if (sw < 0.999) {
    float headAng = 1.5707963 - sw * TAU_F;
    vec2 pStart = vec2(0.0, R);
    vec2 pHead = vec2(cos(headAng), sin(headAng)) * R;
    float inArc = step(cw, sw);
    float dRing = abs(r - R);
    float dEnds = min(length(uv - pStart), length(uv - pHead));
    arcDist = mix(dEnds, dRing, inArc);
  } else {
    arcDist = abs(r - R);
  }

  float dRim = arcDist - wDraw * 0.5;
  float rimA = max(fillw(dRim, 0.24), (1.0 - S) * EDGE * 0.55 * halo(max(dRim, 0.0), w * 1.45 + 0.02)) * on;

  // Inner concentric ceramic plate lip groove (subtly trails just behind the main stroke).
  float innerR = R - wDraw * 0.85;
  float innerW = max(wDraw * 0.2, 0.75 * PIXEL * S);
  float dInner = abs(r - innerR) - innerW;
  float innerMask = sw < 0.999 ? step(cw, max(0.0, sw - 0.04)) : 1.0;
  float innerA = fillw(dInner, 0.18) * innerMask * mix(0.55, 0.85, S) * step(0.32, fd) * on;

  // Colour along the rim: outer shaded bevel c2 -> main plate rim c0 -> inner bright edge c1.
  float radialT = clamp((r - (R - wDraw * 0.5)) / max(wDraw, 1e-4), 0.0, 1.0);
  vec3 rimC = mix(mix(c1, c0, 0.55), mix(c0, c2, 0.35), radialT);
  // Bright travelling head highlight while the stroke is actively drawing.
  float headGlow = 0.0;
  if (sw < 0.995) {
    float headAng = 1.5707963 - sw * TAU_F;
    vec2 pHead = vec2(cos(headAng), sin(headAng)) * R;
    float dh = length(uv - pHead);
    headGlow = max(fillw(dh - wDraw * 0.72, 0.18), (1.0 - S) * EDGE * 0.8 * halo(dh, wDraw * 1.8));
  }
  rimC = mix(rimC, c1, clamp(headGlow * 0.85, 0.0, 1.0));

  // Keep toon ink outline to a crisp thin edge rather than choking the coloured rim.
  float inkD = dRim * max(1.0, 0.24 / max(wDraw, 1e-4));
  vec4 col = vec4(inked(rimC, inkD), clamp(rimA * mix(fd, 1.0, S), 0.0, 1.0));
  col = bprfOver(vec4(mix(c0, c2, 0.38), clamp(innerA * mix(fd, 1.0, S), 0.0, 1.0)), col);
  if (headGlow > 0.01) {
    col = bprfOver(vec4(c1, clamp(headGlow * mix(fd, 1.0, S), 0.0, 1.0)), col);
  }
  return col;
}`,
});

/** Thin dividing cross lines splitting the round plate into four equal quarters. */
export const plateQuarterCross = defineShape({
  name: 'plate-quarter-cross',
  about: 'Horizontal and vertical dividing lines that split the round plate cleanly into four quarters.',
  params: {
    radius: 0.64,
    width: 0.022,
    grow: 1,
    fade: 1,
    solid: 0,
  },
  thin: 'width',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float g = clamp(p_grow, 0.0, 1.0);
  float fd = clamp(p_fade, 0.0, 1.0);
  if (g < 0.01 || fd < 0.005) return vec4(c0, 0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float reach = p_radius * g;
  float w = p_width * mix(1.0, fd, S);
  float wDraw = max(w, 0.95 * PIXEL * S);
  float on = step(mix(1e-4, max(0.01, 0.35 * px), S), w);

  // Horizontal line and vertical line growing smoothly from the centre out to the plate rim.
  float dHor = max(abs(uv.y) - wDraw * 0.5, abs(uv.x) - reach);
  float dVer = max(abs(uv.x) - wDraw * 0.5, abs(uv.y) - reach);
  // Crisp centre hub medallion where the two dividing lines meet.
  float hubR = max(wDraw * 1.25, 0.036 * g) * mix(1.0, fd, S);
  float dHub = length(uv) - hubR;
  float d = min(min(dHor, dVer), dHub);

  // Clip strictly inside the circular plate interior.
  float dClip = max(d, length(uv) - p_radius);
  float a = max(fillw(dClip, 0.2), (1.0 - S) * EDGE * 0.62 * halo(max(dClip, 0.0), w * 1.7 + 0.02)) * on;

  // Bright centre spine (c0) transitioning toward c2 at the outer quarter ticks.
  float rNorm = clamp(length(uv) / max(p_radius, 1e-4), 0.0, 1.0);
  vec3 col = mix(c0, c2, smoothstep(0.2, 0.95, rNorm) * 0.48);
  float hubFill = fillw(dHub + wDraw * 0.3, 0.14);
  col = mix(col, c0, hubFill * 0.85);

  float inkD = dClip * max(1.0, 0.26 / max(wDraw, 1e-4));
  return vec4(inked(col, inkD), clamp(a * mix(fd, 1.0, S), 0.0, 1.0));
}`,
});

/** Four equal plate quarters that light up in clockwise sequence (Q0..Q3), each with a glowing curved rim. */
export const plateQuartersFill = defineShape({
  name: 'plate-quarters-fill',
  about: 'Four equal quarters of the round plate lighting up in turn in c0, c1, c2 and a harmonious blend.',
  params: {
    radius: 0.61,
    gap: 0.042,
    fill: 1,
    q0: 0,
    q1: 0,
    q2: 0,
    q3: 0,
    fade: 1,
    solid: 0,
  },
  glsl: `
// Signed distance to a quarter wedge in the positive (+x, +y) quadrant, inset from the cross axes by gap.
float bprfQuarterD(vec2 q, float rOuter, float rInner, float gap) {
  float r = length(q);
  float dArc = max(r - rOuter, rInner - r);
  float dAxes = max(gap - q.x, gap - q.y);
  return max(dArc, dAxes);
}

vec4 bprfMixQ(vec2 q, float lit, float rOuter, float rInner, float gap, vec3 baseC, vec3 rimC, float bandMode, float fillAmt, float fd, float S, float px) {
  if (lit < 0.01 || fd < 0.01) return vec4(baseC, 0.0);
  // Radial bloom as the quarter lights up, and clean shrink on flat exit.
  float openR = mix(rInner + 0.02, rOuter, smoothstep(0.0, 0.75, lit));
  float shrink = mix(1.0, smoothstep(0.0, 0.95, fd), S);
  float curOuter = mix(rInner, openR, shrink);
  float curInner = rInner;
  float span = curOuter - curInner;
  if (span < max(0.015, 0.9 * px * S)) return vec4(baseC, 0.0);

  float d = bprfQuarterD(q, curOuter, curInner, gap);
  float fillCov = fillw(d, 0.28);
  float glowCov = (1.0 - S) * EDGE * 0.38 * halo(max(d, 0.0), 0.048);

  // Radial brightness builds toward the curved outer rim so each quarter leaves a glowing curved lip.
  float r = length(q);
  float rT = clamp((r - curInner) / max(curOuter - curInner, 1e-4), 0.0, 1.0);
  float curvedRim = smoothstep(0.58, 0.96, rT);
  float flash = smoothstep(0.0, 0.32, lit) * (1.0 - smoothstep(0.32, 0.92, lit));

  // Cheerful curved highlight arc (or crisp concentric rainbow band for Q3 so it never averages into mud).
  float arcBand = bandMode > 0.5
    ? smoothstep(0.46, 0.58, rT)
    : (1.0 - smoothstep(0.0, 0.14, abs(rT - 0.76))) * 0.25;
  float tintMix = bandMode > 0.5
    ? clamp(0.16 + 0.84 * arcBand, 0.0, 1.0)
    : clamp(0.08 + 0.28 * curvedRim + 0.18 * flash + arcBand, 0.0, 0.62);
  vec3 col = mix(baseC, rimC, tintMix);

  float bodyA = mix(
    clamp((0.40 + 0.42 * rT + 0.28 * flash) * clamp(fillAmt, 0.4, 1.5), 0.0, 0.95),
    1.0,
    S
  );
  float a = max(fillCov * bodyA, glowCov * (0.5 + 0.5 * flash)) * clamp(lit * 1.4, 0.0, 1.0) * mix(fd, 1.0, S);
  float inkD = d * max(1.0, 0.16 / max(span, 1e-4));
  return vec4(inked(col, inkD), clamp(a, 0.0, 1.0));
}

vec4 bprfQOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rOuter = p_radius;
  // quarterFill controls how deeply inward toward the centre the illuminated wedge fills.
  float rInner = clamp(p_radius * (0.42 - 0.22 * clamp(p_fill, 0.35, 1.6)), 0.05, p_radius * 0.46);
  float gap = max(p_gap, 0.75 * PIXEL * S);

  // Q0: top-right (+x, +y) in c0 (primary)
  vec4 col = bprfMixQ(vec2(uv.x, uv.y), p_q0, rOuter, rInner, gap, c0, c2, 0.0, p_fill, p_fade, S, px);
  // Q1: bottom-right (+x, -y) in c1 (secondary)
  col = bprfQOver(bprfMixQ(vec2(uv.x, -uv.y), p_q1, rOuter, rInner, gap, c1, c0, 0.0, p_fill, p_fade, S, px), col);
  // Q2: bottom-left (-x, -y) in c2 (accent)
  col = bprfQOver(bprfMixQ(vec2(-uv.x, -uv.y), p_q2, rOuter, rInner, gap, c2, c0, 0.0, p_fill, p_fade, S, px), col);
  // Q3: top-left (-x, +y) crisp concentric two-tone rainbow quarter (c1 inner -> c2 outer) — never muddy!
  col = bprfQOver(bprfMixQ(vec2(-uv.x, uv.y), p_q3, rOuter, rInner, gap, c1, c2, 1.0, p_fill, p_fade, S, px), col);
  return col;
}`,
});

/** Soft curved rim glow crescents left along each quarter's outer arc as it illuminates. */
export const plateRimGlow = defineShape({
  name: 'plate-rim-glow',
  about: 'Four curved rim glow arcs hugging each quarter of the plate as it lights up in turn.',
  params: {
    radius: 0.70,
    width: 0.055,
    q0: 0,
    q1: 0,
    q2: 0,
    q3: 0,
    fade: 1,
    solid: 0,
  },
  thin: 'width',
  glsl: `
vec4 bprfArc(vec2 q, float lit, float R, float halfW, vec3 arcC, vec3 hotC, float fd, float S, float px) {
  if (lit < 0.01 || fd < 0.01) return vec4(arcC, 0.0);
  // Curved rim crescent only in the (+x, +y) quadrant, tapered smoothly near the quarter axes.
  if (q.x < -0.06 || q.y < -0.06) return vec4(arcC, 0.0);
  float ang = atan(max(q.y, 0.0), max(q.x, 0.0));
  float mid = abs(ang - 0.78539816) / 0.78539816; // 0 at quarter centre, 1 at cross axes
  float taper = clamp(1.0 - smoothstep(0.68, 0.98, mid), 0.0, 1.0);
  if (taper < 0.02) return vec4(arcC, 0.0);

  float w = halfW * taper * clamp(lit, 0.0, 1.0) * mix(1.0, fd, S);
  float wDraw = max(w, 0.8 * PIXEL * S);
  float on = step(mix(1e-4, 0.65 * px, S), w);

  float dRing = abs(length(q) - R) - wDraw * 0.5;
  float edgeCut = max(0.05 - q.x, 0.05 - q.y);
  float d = max(dRing, edgeCut);

  float softA = (1.0 - S) * EDGE * 0.75 * halo(max(d, 0.0), min(halfW * 2.2 + 0.03, 0.14));
  float coreA = fillw(d, 0.22);
  float a = max(coreA * mix(0.85, 1.0, S), softA) * taper * clamp(lit * 1.25, 0.0, 1.0) * mix(fd, 1.0, S) * on;

  vec3 rgb = mix(arcC, hotC, clamp(coreA * 0.68 + (1.0 - mid) * 0.28, 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}

vec4 bprfROver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float R = p_radius;
  float w = p_width;

  vec4 col = bprfArc(vec2(uv.x, uv.y), p_q0, R, w, c2, c1, p_fade, S, px);
  col = bprfROver(bprfArc(vec2(uv.x, -uv.y), p_q1, R, w, c0, c1, p_fade, S, px), col);
  col = bprfROver(bprfArc(vec2(-uv.x, -uv.y), p_q2, R, w, c0, c1, p_fade, S, px), col);
  col = bprfROver(bprfArc(vec2(-uv.x, uv.y), p_q3, R, w, c2, c1, p_fade, S, px), col);
  return col;
}`,
});
