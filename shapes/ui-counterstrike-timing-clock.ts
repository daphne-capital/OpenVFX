// Shapes for the Counter Timing Clock (`ui.counterstrike-timing-clock`): a round brass dial with engraved tick marks
// and a 12-o'clock crown lug, a glowing narrow timing-window arc with boundary stops on the rim, and a tapered
// horological pointer needle with counterweight tail and pivot pin.
import { defineShape } from '../core/define.ts';

/** Round brass dial face: recessed inner plate (c1), beveled outer bezel and engraved ticks (c0), ridge highlights (c2). */
export const timingDialFace = defineShape({
  name: 'timing-dial-face',
  about: 'A round mechanical dial with a recessed face, beveled outer bezel, 12-o-clock crown lug, engraved tick marks and center socket.',
  params: {
    /** Outer bezel centreline radius as a share of the quad half-size. */
    radius: 0.77,
    /** Bezel band thickness in quad half-size units. */
    bezel: 0.115,
    /** Number of radial tick marks around the dial rim (rounded to whole). */
    ticks: 12,
    /** 1 shows the top stopwatch crown lug; 0 hides it. */
    crown: 1,
    /** Soft outer halo multiplier for glowing themes. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float halfB = max(p_bezel * 0.5, PIXEL * 0.85);
  float outerR = p_radius + halfB;
  float innerR = max(p_radius - halfB, 0.16);

  // Top stopwatch crown neck and cap at 12 o'clock (+y).
  vec2 qNeck = abs(uv - vec2(0.0, outerR + halfB * 0.28)) - vec2(halfB * 0.72, halfB * 0.55);
  float dNeck = length(max(qNeck, 0.0)) + min(max(qNeck.x, qNeck.y), 0.0);
  vec2 qCap = abs(uv - vec2(0.0, outerR + halfB * 0.88)) - vec2(halfB * 1.55, halfB * 0.56);
  float dCap = length(max(qCap, 0.0)) + min(max(qCap.x, qCap.y), 0.0) - halfB * 0.16;
  float dCrown = p_crown > 0.5 ? min(dNeck, dCap) : 1.0;

  float dBody = r - outerR;
  float dAll = min(dBody, dCrown);
  float bodyA = fillw(dAll, 0.32);

  // Outer brass bezel band with crisp bevel ridge and directional metallic sheen.
  float dBezel = abs(r - p_radius) - halfB;
  float bezelMask = fillw(dBezel, 0.16);
  float ridge = 1.0 - clamp(abs(r - p_radius) / max(halfB, 0.001), 0.0, 1.0);
  float topSheen = clamp(0.5 + 0.5 * (uv.y - uv.x * 0.4) / max(outerR, 0.01), 0.0, 1.0);
  vec3 bezelCol = mix(c0, c2, (0.18 + 0.36 * topSheen) * ridge);

  // Recessed inner dial plate in c1: deeper shade so ticks, needle and sweep pop cleanly.
  float rn = clamp(r / max(innerR, 0.001), 0.0, 1.0);
  float recess = mix(0.84, 0.52, step(0.2, EDGE));
  float faceShade = recess * (0.76 + 0.24 * (1.0 - rn * rn * 0.7) + 0.12 * topSheen);
  vec3 faceCol = c1 * faceShade;

  // Inner groove shadow just inside the brass bezel, chapter ring, and centre pivot socket.
  float grooveA = stroke(r - innerR, max(p_bezel * 0.18, PIXEL * 0.6));
  float chapterW = max(p_bezel * 0.14, PIXEL * 0.58);
  float chapterA = stroke(r - innerR * 0.70, chapterW);
  float socketA = stroke(r - 0.115, max(p_bezel * 0.20, PIXEL * 0.6));

  // Engraved radial tick marks inside the bezel; every 4th (or cardinal) tick is longer and brighter.
  float nTicks = max(4.0, floor(p_ticks + 0.5));
  float stepA = 6.2831853 / nTicks;
  float ang = atan(uv.x, uv.y);
  float idx = floor(ang / stepA + 0.5);
  float localA = ang - idx * stepA;
  float majorStep = max(1.0, floor(nTicks / 4.0 + 0.5));
  float rem = abs(mod(idx + nTicks * 4.0, majorStep));
  float isMajor = clamp(step(rem, 0.25) + step(majorStep - 0.25, rem), 0.0, 1.0);

  float tickLen = mix(innerR * 0.16, innerR * 0.28, isMajor);
  float tickOuter = innerR - max(p_bezel * 0.06, PIXEL * 0.4);
  float tickInner = max(tickOuter - tickLen, 0.17);
  float tickW = max(mix(0.022, 0.036, isMajor), PIXEL * 0.75);
  float perp = abs(sin(localA)) * r;
  float radialD = max(tickInner - r, r - tickOuter);
  float dTick = max(perp - tickW * 0.5, radialD);
  float tickA = fillw(dTick, 0.12) * fillw(r - innerR, 0.12);

  // Compose recessed face -> chapter/socket -> engraved ticks -> groove -> bezel -> crown.
  vec3 col = faceCol;
  col = mix(col, c0, clamp(chapterA * 0.62 + socketA * 0.9, 0.0, 1.0));
  vec3 tickCol = mix(c0, c2, 0.30 + 0.50 * isMajor);
  col = mix(col, tickCol, tickA);
  col = mix(col, col * 0.42, grooveA * 0.75);
  col = mix(col, bezelCol, bezelMask);
  float crownMask = p_crown > 0.5 ? fillw(dCrown, 0.18) * (1.0 - fillw(dBody, 0.18)) : 0.0;
  col = mix(col, mix(c0, c2, 0.24), crownMask);

  // Crisp outer rim glow on soft themes, cleanly tapered before quad edge.
  float glowA = EDGE * p_bloom * 0.32 * halo(max(dAll, 0.0), p_bezel * 1.4 + 0.04) * (1.0 - smoothstep(0.92, 1.0, r));
  float cover = max(bodyA, glowA);
  float inkD = dAll * max(1.0, 0.095 / max(halfB, 0.001));
  vec3 outCol = mix(c0, inked(col, inkD), clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});

/** Narrow counter-timing window arc on the dial rim with sharp boundary stops; brightens and dims with `pulse`. */
export const timingWindowArc = defineShape({
  name: 'timing-window-arc',
  about: 'A glowing counter-timing arc on the dial rim with start and end stop notches that brightens and swells as the needle enters.',
  params: {
    /** Arc radius matching the dial bezel. */
    radius: 0.77,
    /** Base arc thickness in quad half-size units. */
    width: 0.13,
    /** Center angle of the window in math radians (PI/2 is 12 o'clock). */
    center: 1.5707963,
    /** Half angular span of the window in radians. */
    halfSpan: 0.5,
    /** 0..1 brightness/activity pulse as the needle travels and crosses the window. */
    pulse: 0.6,
    /** Soft outer halo strength on glowing themes. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  // GLSL mat2 rot2(a) is column-major, so rot2(p_center) aligns math angle p_center onto +x.
  vec2 q = rot2(p_center) * uv;
  float r = length(q);
  float a = abs(atan(q.y, q.x));
  float halfS = clamp(p_halfSpan, 0.06, 2.8);
  float pulse = clamp(p_pulse, 0.0, 1.0);

  // Swell clearly as the window brightens so flat themes also show a strong rhythmic pulse.
  float w = max(p_width * (0.85 + 0.34 * pulse), PIXEL * 1.35);
  vec2 qa = vec2(q.x, abs(q.y));
  vec2 pEnd = p_radius * vec2(cos(halfS), sin(halfS));
  float dArcLine = (a <= halfS) ? abs(r - p_radius) : length(qa - pEnd);
  float dArc = dArcLine - w * 0.5;

  // Crisp radial boundary stops at both ends of the timing window.
  vec2 qStop = rot2(halfS) * qa;
  float stopW = max(w * 0.24, PIXEL * 0.65);
  float stopHalfLen = w * 0.85;
  vec2 dS = abs(qStop - vec2(p_radius, 0.0)) - vec2(stopHalfLen, stopW);
  float dStop = length(max(dS, 0.0)) + min(max(dS.x, dS.y), 0.0);

  float dAll = min(dArc, dStop);
  float solidA = fillw(dAll, 0.16);

  // Inner timing-zone wedge between the chapter ring and the bezel rim so the target span reads at a glance.
  float innerZoneMin = p_radius * 0.54;
  float innerZoneMax = max(p_radius - w * 0.45, innerZoneMin + 0.08);
  float rSpan = max(innerZoneMin - r, r - innerZoneMax);
  float aSpan = (a - halfS) * max(r, 0.15);
  float dZone = max(rSpan, aSpan);
  float zoneMask = fillw(dZone, 0.16) * (1.0 - solidA);
  float zoneAlpha = mix(0.28 + 0.28 * pulse, 0.72, step(EDGE, 0.2));

  // Hot centreline core brightens cleanly toward c1 while preserving rich window hue even at peak pulse.
  float coreBand = 1.0 - clamp(dArcLine / max(w * 0.46, 0.001), 0.0, 1.0);
  float hotMix = clamp(coreBand * (0.14 + 0.44 * pulse), 0.0, 1.0);
  vec3 arcCol = mix(c0, c1, hotMix);
  float stopOnly = step(dStop, dArc + 0.002);
  arcCol = mix(arcCol, mix(c2, c1, 0.28 + 0.35 * pulse), stopOnly * 0.68);
  arcCol *= mix(0.74, 1.08, pulse);

  // Soft outer glow on glowing themes only; flat themes stay razor-solid.
  float glowR = w * (0.95 + 1.15 * pulse) + 0.03;
  float glowA = EDGE * p_bloom * (0.20 + 0.42 * pulse) * halo(max(dAll, 0.0), glowR) * (1.0 - smoothstep(0.92, 1.0, r));
  float bodyAlpha = mix(0.78 + 0.22 * pulse, 1.0, step(EDGE, 0.2));
  float rimA = solidA * bodyAlpha;
  float zoneA = zoneMask * zoneAlpha;
  float cover = max(max(rimA, zoneA), glowA);

  float inkD = dAll * max(1.0, 0.14 / max(w, 0.001));
  vec3 litCol = inked(arcCol, inkD);
  vec3 zoneCol = mix(c0, c1, 0.12 + 0.24 * pulse) * mix(0.82, 1.0, pulse);
  vec3 baseCol = mix(mix(c0, c1, 0.35 * pulse), zoneCol, clamp(zoneA / max(max(zoneA, glowA), 0.0001), 0.0, 1.0));
  vec3 outCol = mix(baseCol, litCol, clamp(rimA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});

/** Thin precision pointer needle with tapered blade (c0), counterweight bob and pivot collar (c1), and active tip flare (c2). */
export const timingNeedle = defineShape({
  name: 'timing-needle',
  about: 'A tapered clockwork pointer needle with counterweight tail, central pivot pin and active window tip glint.',
  params: {
    /** Needle tip reach from pivot in quad half-size units. */
    length: 0.66,
    /** Counterweight tail reach behind pivot in quad half-size units. */
    tail: 0.17,
    /** Base half-width of the pointer blade in quad half-size units. */
    width: 0.036,
    /** Current pointing direction in math radians. */
    angle: 1.5707963,
    /** 0..1 active flare while the needle passes through the timing window. */
    hot: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  // GLSL mat2 rot2(a) aligns math angle p_angle onto +x.
  vec2 q = rot2(p_angle) * uv;
  float hot = clamp(p_hot, 0.0, 1.0);
  float baseW = max(p_width, PIXEL * 0.78);

  // Tapered main pointer blade from pivot (0, 0) to tip (p_length, 0).
  float len = max(p_length, 0.15);
  float tTip = clamp(q.x / len, 0.0, 1.0);
  float bladeW = mix(baseW, max(baseW * 0.24, PIXEL * 0.65), tTip);
  float dBlade = length(vec2(q.x - tTip * len, q.y)) - bladeW;

  // Crisp spearhead diamond near the tip for silhouette readability.
  vec2 qHead = q - vec2(len * 0.85, 0.0);
  float headR = max(baseW * 1.2, PIXEL * 0.9);
  float dHead = (abs(qHead.x) * 0.55 + abs(qHead.y) * 1.15) - headR;

  // Counterweight shaft and diamond bob behind the pivot in c1.
  float tailLen = max(p_tail, 0.06);
  float tTail = clamp(-q.x / tailLen, 0.0, 1.0);
  float dTailStem = length(vec2(q.x + tTail * tailLen, q.y)) - max(baseW * 0.65, PIXEL * 0.6);
  vec2 qBob = q - vec2(-tailLen, 0.0);
  float dBob = (abs(qBob.x) + abs(qBob.y)) * 0.7071 - max(baseW * 1.45, PIXEL * 0.95);
  float dTail = min(dTailStem, dBob);

  // Central pivot collar (c1) and inner rivet pin (c0).
  float hubR = max(baseW * 2.2, PIXEL * 1.35);
  float pinR = max(baseW * 1.08, PIXEL * 0.78);
  float rPivot = length(q);
  float dHub = rPivot - hubR;
  float dPin = rPivot - pinR;

  float dPointer = min(min(dBlade, dHead), dPin);
  float dTrim = min(dTail, dHub);
  float dAll = min(dPointer, dTrim);

  float solidA = fillw(dAll, 0.15);
  float isTrim = fillw(dTrim, 0.15) * (1.0 - fillw(dPointer, 0.15));

  vec3 pointerCol = mix(c0, c2, 0.16 * (1.0 - hot));
  vec3 trimCol = mix(c1, c0, 0.25 * hot);
  vec3 col = mix(pointerCol, trimCol, isTrim);

  // Tip glint and subtle blade glow when the needle crosses the timing window.
  float dTip = length(q - vec2(len, 0.0));
  float tipFlare = EDGE * (0.20 + 0.50 * hot) * halo(dTip, baseW * (2.6 + 2.2 * hot) + 0.035);
  float bladeGlow = EDGE * (0.14 + 0.32 * hot) * halo(max(dAll, 0.0), baseW * 2.0 + 0.025);
  float glowA = clamp(max(tipFlare, bladeGlow), 0.0, 1.0) * (1.0 - smoothstep(0.92, 1.0, length(uv)));

  float cover = max(solidA, glowA);
  float inkD = dAll * max(1.0, 0.09 / max(baseW, 0.001));
  vec3 litCol = inked(col, inkD);
  vec3 outCol = mix(mix(c2, c0, 0.55 + 0.35 * hot), litCol, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});
