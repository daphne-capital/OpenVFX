// Shapes for an arcane rune trap on the floor (space: 'ground') and the vertical light column that shoots up when
// the trap is triggered. Every colour comes from c0, c1 and c2; no colour values are written into the GLSL.
import { defineShape } from '../core/define.ts';

// Shared SDF helpers: distance to a line segment and straight-alpha compositing.
const SDF_HELPERS = `
float runeSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 runeOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

/**
 * The outer snare circle on the floor: a crisp outer ring, a subtle inner binding ring and inward-pointing angular
 * snare teeth. Pulses gently with `pulse`, flares hot and cracks radially when `trig` rises.
 */
export const runeCircle = defineShape({
  name: 'rune-circle',
  about:
    'A floor snare circle: c0 outer rim and inward-pointing trap teeth, c1 hot pulse highlight, c2 deeper inner band. ' +
    'Use with space: "ground". Set solid to 1 on flat themes.',
  params: {
    /** Outer ring radius in uv units; leave room outside for glow. */
    radius: 0.78,
    /** Outer rim thickness in uv units. */
    width: 0.06,
    /** Number of inward-pointing snare notches around the rim (rounded to whole). 0 leaves a plain ring. */
    notches: 4,
    /** Length of each inward snare tooth in uv units. */
    notchSize: 0.14,
    /** Inner hairline binding ring radius, as a fraction of radius. */
    inner: 0.85,
    /** Breathing pulse brightness, 0..1. */
    pulse: 0.5,
    /** Trigger flare and radial fracture, 0..1. */
    trig: 0,
    /** Constant per-play rotation offset, in turns. */
    phase: 0,
    /** 1 for flat themes (no translucent fills, crisp pixel-safe lines). */
    solid: 0,
    /** Soft glow halo strength on glowing themes. */
    bloom: 1,
    opening: 0.24,
  },
  glsl: `${SDF_HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  // A single layer carries the arming snap and the standing pulse.
  float back = clamp(T / p_opening, 0.0, 1.0) - 1.0;
  float grow = 1.0 + S * 0.75 * back * back * (2.7 * back + 1.7);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = rot2(p_phase * TURN) * uv / grow;
  float r = length(q);
  float R = max(p_radius, 1e-4);
  float w = p_width * 0.5;
  float trig = clamp(p_trig, 0.0, 1.0);
  float pulse = clamp(p_pulse, 0.0, 1.0);

  // Outer rim band: kept pixel-safe while standing and cut off cleanly when shrunk away on flat themes.
  float rimOn = step(1e-4, w) * step(1.6 * PIXEL, R * grow);
  float wDraw = mix(w, max(w, max(0.72 * px, 0.82 * PIXEL) / grow), S);
  float dRim = abs(r - R) - wDraw;

  // Inner concentric binding hairline (cut off cleanly on flat themes before it turns dashed as the quad shrinks).
  float rIn = R * p_inner;
  float wIn = max(wDraw * 0.42, 0.7 * PIXEL * S);
  float gapClear = step(2.2 * PIXEL, (R - rIn) - (wDraw + wIn));
  float inOn = step(mix(1e-4, 0.65 * px, S), w * 0.42) * mix(1.0, gapClear, step(1e-4, PIXEL));
  float dIn = abs(r - rIn) - wIn;

  // Inward-pointing angular snare teeth around the rim. Note: rot2(a) is clockwise in column-major GLSL, so
  // rot2(id * cell) brings the tooth at angle +id * cell straight onto +x.
  float nCount = floor(p_notches + 0.5);
  float dNotch = 1.0;
  if (nCount >= 1.0 && p_notchSize > 1e-3) {
    float cell = TURN / nCount;
    float ang = atan(q.y, q.x);
    float id = floor(ang / cell + 0.5);
    vec2 lp = rot2(id * cell) * q;
    float tipX = R - p_notchSize;
    float halfBase = min(p_notchSize * 0.52, R * cell * 0.22);
    vec2 a = vec2(R - wDraw * 0.15, halfBase);
    vec2 b = vec2(R - wDraw * 0.15, -halfBase);
    vec2 tip = vec2(tipX, 0.0);
    float nw = max(wDraw * 0.68, 0.78 * PIXEL * S);
    dNotch = min(runeSeg(lp, a, tip), runeSeg(lp, b, tip)) - nw;
  }

  // Trigger fracture: when triggered, angular breaks crack through the ring.
  float crack = 1.0;
  if (trig > 0.05) {
    float n = vnoise(q * 7.0 + vec2(PLAY * 13.0, trig * 3.0));
    crack = smoothstep(trig * 0.62 - 0.08, trig * 0.62 + 0.08, n);
  }

  // Coverage of rim, inner line and teeth. On flat themes the inner line stays solid 1.0 (no faint grey hairline).
  float rimA = max(fill(dRim), (1.0 - S) * EDGE * p_bloom * 0.62 * halo(max(dRim, 0.0), w * 2.5 + 0.06)) * rimOn;
  float inA = max(fillw(dIn, max(wIn * 2.0, 0.03)), (1.0 - S) * EDGE * p_bloom * 0.35 * halo(max(dIn, 0.0), 0.05)) * inOn * mix(0.58, 1.0, S);
  float notchA = (nCount >= 1.0 ? max(fillw(dNotch, max(wDraw * 2.0, 0.04)), (1.0 - S) * EDGE * p_bloom * 0.52 * halo(max(dNotch, 0.0), 0.06)) * rimOn : 0.0);

  // Taper soft glow to zero before the quad edge so the quad never clips it into flat sides.
  float edgeFade = 1.0 - smoothstep(0.88, 0.99, r);
  float baseA = max(rimA, max(inA, notchA)) * edgeFade * mix(1.0, crack, trig * 0.7);

  // Colour: deep c2 on the inner line and edges, c0 body, shifting to hot c1 on pulse peak and trigger.
  float hot = clamp(pulse * 0.55 + trig * 0.85, 0.0, 1.0);
  float coreLine = (1.0 - S) * EDGE * (1.0 - clamp(abs(r - R) / max(w, 0.001), 0.0, 1.0));
  vec3 rimCol = mix(mix(c2, c0, 0.68 + 0.32 * pulse), c1, clamp(coreLine * (0.45 + 0.55 * hot) + trig * 0.55 + S * pulse * 0.45, 0.0, 1.0));
  vec3 inCol = mix(c2, c0, 0.42 + 0.58 * hot);
  vec3 notchCol = mix(c0, c1, 0.25 + 0.55 * hot);

  vec4 outCol = vec4(inCol, inA * edgeFade);
  outCol = runeOver(vec4(rimCol, rimA * edgeFade), outCol);
  outCol = runeOver(vec4(notchCol, notchA * edgeFade), outCol);

  // Proportional ink outline on toon/outlined themes so thin rings keep their colour.
  float dMin = min(dRim, dNotch);
  float inkD = dMin * max(1.0, 0.075 / max(wDraw, 1e-4));
  vec3 rgb = inked(outCol.rgb, inkD);
  return vec4(rgb, clamp(baseA, 0.0, 1.0));
}`,
});

/**
 * A single large geometric arcane snare glyph inscribed inside the trap circle:
 *  - barbs = 0: stark vertical binding spear-axis, open central diamond eye and horizontal crossbar
 *  - barbs = 1: adds a sharp inverted ritual triangle enclosing the diamond eye (unmistakable arcane trap sigil)
 *  - barbs = 2: adds an interlocking upward triangle to form a full hexagram binding seal around the central eye
 * Built with clean negative space so every stroke reads crisply at 96 px and in chunky pixel art.
 */
export const runeGlyph = defineShape({
  name: 'rune-glyph',
  about:
    'A single large central arcane rune glyph: c0 stroke body, c1 hot core on pulse and trigger, c2 shadow edge. ' +
    'Use with space: "ground". Set solid to 1 on flat themes.',
  params: {
    /** Overall glyph scale inside the quad (0.35..0.82). */
    scale: 0.6,
    /** Stroke half-thickness in glyph-local units. */
    stroke: 0.066,
    /** Complexity: 0 stark diamond spear-stave, 1 inverted snare triangle sigil, 2 full hexagram binding seal. */
    barbs: 1,
    /** Breathing pulse brightness, 0..1. */
    pulse: 0.5,
    /** Trigger flare and breakup, 0..1. */
    trig: 0,
    /** Constant per-play slight angle offset, in turns. */
    phase: 0,
    /** 1 for flat themes (opaque crisp strokes, proportional ink). */
    solid: 0,
    /** Soft glow halo strength on glowing themes. */
    bloom: 1,
    opening: 0.24,
  },
  glsl: `${SDF_HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  // A single layer carries the arming snap and the standing pulse.
  float back = clamp(T / p_opening, 0.0, 1.0) - 1.0;
  float grow = 1.0 + S * 0.75 * back * back * (2.7 * back + 1.7);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_scale * grow, 0.05);
  vec2 q = rot2(p_phase * TURN) * uv / sc;
  float trig = clamp(p_trig, 0.0, 1.0);
  float pulse = clamp(p_pulse, 0.0, 1.0);

  // Stroke half-width in uv units; pixel-safe floor while standing, cuts off cleanly when closed.
  float wUv = p_stroke * sc;
  float strokeOn = step(1e-4, wUv) * step(PIXEL, sc);
  float w = max(p_stroke, (0.55 * px * S) / sc);

  // Symmetrical left/right mirror for a razor-sharp geometric arcane sigil.
  vec2 m = vec2(abs(q.x), q.y);

  // 1. Open hollow central arcane diamond eye (generous interior hole so pixel themes never blob it).
  float interlock = smoothstep(1.1, 1.85, p_barbs);
  float diaR = abs(m.x) * 1.1 + abs(m.y) * 0.9 - mix(0.36, 0.25, interlock);
  float dDia = abs(diaR);

  // 2. Vertical spear-axis cleanly flanking the open diamond + horizontal binding crossbar.
  float dTopStave = runeSeg(q, vec2(0.0, 0.42), vec2(0.0, 0.9));
  float dBotStave = runeSeg(q, vec2(0.0, -0.42), vec2(0.0, -0.9));
  float dCross = runeSeg(m, vec2(0.35, 0.0), vec2(0.74, 0.0));
  // Sharp keystone apex on top of the spear.
  float dApex = runeSeg(m, vec2(0.0, 0.9), vec2(0.22, 0.66));
  // Retract the crossbars as the second triangle closes across them.
  float struts = min(min(dTopStave, dBotStave), min(dCross, dApex));
  float d = min(dDia, struts + 0.5 * interlock);

  // 3. Inverted ritual snare triangle enclosing the central eye (barbs >= 0.35).
  float b1 = smoothstep(0.15, 0.85, p_barbs);
  if (b1 > 0.01) {
    vec2 topMid = vec2(0.0, 0.5);
    vec2 topCorner = mix(topMid, vec2(0.68, 0.5), b1);
    vec2 botTip = vec2(0.0, -0.78);
    float dTriTop = runeSeg(m, topMid, topCorner);
    float dTriSide = runeSeg(m, topCorner, mix(topCorner, botTip, b1));
    d = min(d, min(dTriTop, dTriSide));
  }

  // 4. Interlocking upward ritual triangle -> full hexagram arcane seal (barbs >= 1.15).
  float b2 = interlock;
  if (b2 > 0.01) {
    vec2 botMid = vec2(0.0, -0.46);
    vec2 botCorner = mix(botMid, vec2(0.66, -0.46), b2);
    vec2 topTip = vec2(0.0, 0.8);
    float dUpBot = runeSeg(m, botMid, botCorner);
    float dUpSide = runeSeg(m, botCorner, mix(botCorner, topTip, b2));
    d = min(d, min(dUpBot, dUpSide));
  }

  // Signed distance in uv units.
  float dUv = (d - w) * sc;

  // Small hot diamond spark in the center of the hollow eye that brightens on pulse peak & trigger.
  float eyeR = (0.06 + 0.032 * pulse + 0.055 * trig) * sc * (1.0 - 0.52 * interlock);
  float dEye = (abs(q.x) + abs(q.y)) * sc - eyeR;
  float dShape = min(dUv, dEye);

  // Trigger fracture cracks through the glyph strokes.
  float crack = 1.0;
  if (trig > 0.05) {
    float n = vnoise(q * 5.5 + vec2(PLAY * 17.0, trig * 4.0));
    crack = smoothstep(trig * 0.58 - 0.1, trig * 0.58 + 0.1, n);
  }

  // Soft themes get a glowing arcane halo; flat themes stay crisp and solid.
  float bodyA = fillw(dShape, max(wUv * 2.2, 0.045)) * strokeOn;
  float haloR = wUv * (2.6 + 1.5 * pulse + 2.2 * trig) + 0.06;
  float glowA = (1.0 - S) * EDGE * p_bloom * (0.48 + 0.38 * pulse + 0.45 * trig) * halo(max(dShape, 0.0), haloR);
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, length(uv));
  float alpha = max(bodyA, glowA) * edgeFade * mix(1.0, crack, trig * 0.65);

  // Colour: deep c2-to-c0 on dormant trough, bright c0-to-c1 core centerline on pulse peak and trigger.
  float hotCore = clamp(1.0 - (d / max(w, 1e-4)), 0.0, 1.0);
  float eyeHot = 1.0 - smoothstep(0.0, max(eyeR, 0.01), (abs(q.x) + abs(q.y)) * sc);
  float flare = clamp(pulse * 0.6 + trig * 0.9, 0.0, 1.0);
  vec3 baseCol = mix(c2, c0, 0.54 + 0.46 * pulse);
  vec3 rgb = mix(baseCol, c1, clamp(hotCore * (0.26 + 0.62 * flare) + eyeHot * (0.45 + 0.55 * flare) + trig * 0.5 + S * pulse * 0.35, 0.0, 1.0));

  // Proportional ink outline on toon/outlined themes so the glyph interior stays brightly coloured.
  float inkD = dShape * max(1.0, 0.075 / max(wUv, 1e-4));
  rgb = inked(rgb, inkD);
  return vec4(rgb, clamp(alpha, 0.0, 1.0));
}`,
});

/**
 * Vertical column of arcane light shooting straight up from the trap when triggered.
 * Drawn in view space (standing above the floor rune), tapering smoothly at top, bottom and sides so its quad never clips.
 */
export const runeColumn = defineShape({
  name: 'rune-column',
  about:
    'A vertical pillar of arcane light shooting upward when a rune trap triggers: c0 outer beam, c1 blazing core, c2 edge.',
  params: {
    /** Beam half-width in uv x units. */
    width: 0.48,
    /** Upward reach progress, 0..1. */
    reach: 1,
    /** Hot inner core width as a fraction of beam width. */
    core: 0.42,
    /** 1 for flat themes (hard cel-shaded beam bands). */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float y = uv.y * 0.5 + 0.5; // 0 at floor, 1 at top of column
  float reach = clamp(p_reach, 0.0, 1.0);
  if (reach <= 0.01) return vec4(0.0);

  float baseEnv = smoothstep(0.0, 0.14, y);
  float tipEnv = 1.0 - smoothstep(max(0.05, reach * 0.72), min(0.98, reach), y);
  float vert = baseEnv * tipEnv;

  float wave = 0.88 + 0.12 * sin(uv.x * 14.0 + U * 12.56637) * cos(y * 8.0 - U * 18.84956);
  float w = p_width * (0.78 + 0.22 * (1.0 - y)) * wave;
  float ax = abs(uv.x);
  float dOuter = ax - w;
  float dCore = ax - w * p_core;

  float outerA = mix(
    max(fill(dOuter), EDGE * 0.65 * halo(max(dOuter, 0.0), 0.28)) * (1.0 - smoothstep(0.84, 0.98, ax)),
    fill(dOuter) * step(0.04, vert),
    S
  );
  float coreA = mix(
    max(fill(dCore), EDGE * 0.5 * halo(max(dCore, 0.0), 0.14)),
    fill(dCore),
    S
  );

  float a = outerA * vert;
  vec3 col = mix(mix(c2, c0, smoothstep(w, 0.0, ax)), c1, clamp(coreA * 0.85, 0.0, 1.0));
  return vec4(inked(col, dOuter * max(1.0, 0.08 / max(w, 1e-4))), clamp(a, 0.0, 1.0));
}`,
});
