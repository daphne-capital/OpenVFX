// Target-lock reticle shapes: rotating aggressive locking arcs with inward fangs, outer tactical crosshair ticks,
// and a pulsing centre lock diamond. All shapes avoid alpha fades in flat themes (solid = 1) so toon and pixel
// render crisp edges with zero grey ghosts or checkerboards.
import { defineShape } from '../core/define.ts';

/**
 * Rotating locking reticle: N curved bevelled locking arcs (`c0`, typically `bad`) with sharp inward-pointing
 * lock fangs and a crisp outer tactical rail (`c2`, typically `secondary`), brightening to `c1` (`core`) at lock-snap.
 * When `spin` is an integer, `spin / arcs` turns per period repeats seamlessly with zero loop jump.
 */
export const targetArcs = defineShape({
  name: 'target-arcs',
  about: 'A rotating reticle of 3 to 6 aggressive locking arcs with inward lock teeth and an outer tactical rail.',
  params: {
    /** Main arc radius in uv units (0..0.78). */
    radius: 0.66,
    /** Arc radial thickness in uv units. */
    width: 0.085,
    /** Number of locking arcs (3..6, rounded). */
    arcs: 3,
    /** Fraction of each sector covered by an arc (0.25..0.82). */
    span: 0.56,
    /** Constant turn offset in whole turns (animated during lock-in). */
    turn: 0,
    /** Whole sectors rotated per layer period (integer keeps looping layers seamless). */
    spin: 1,
    /** Lock-snap flash highlight boost 0..1. */
    snap: 0,
    /** Presence 1..0; scales down via close.p.life on stop (retracts cleanly in flat themes, fades in soft themes). */
    life: 1,
    /** 1 for flat themes (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `float tlSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float L = clamp(p_life, 0.0, 1.0);
  if (L <= 0.005 || p_width <= 0.002) return vec4(0.0);
  if (S > 0.5 && L < 0.14) return vec4(0.0);

  float n = clamp(floor(p_arcs + 0.5), 3.0, 6.0);
  float rot = TAU * (p_turn + (p_spin / n) * U);
  vec2 p = rot2(-rot) * uv;
  float r = length(p);
  float ang = atan(p.y, p.x);

  float sector = TAU / n;
  float fa = mod(ang + sector * 0.5, sector) - sector * 0.5;
  float absA = abs(fa);

  // In flat themes, smoothly retract arc span and line thickness to 0 as L -> 0 (zero alpha ghost or checker).
  float flatExit = clamp((L - 0.14) / 0.86, 0.0, 1.0);
  float effSpan = p_span * mix(1.0, 0.25 + 0.75 * flatExit, S);
  float halfArc = sector * 0.5 * clamp(effSpan, 0.12, 0.88);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float baseW = p_width * mix(1.0, 0.45 + 0.55 * flatExit, S);
  if (S > 0.5 && baseW < 1.15 * px) return vec4(0.0);
  float w = max(baseW, max(1.2 * px, 1.45 * PIXEL) * S);

  // Signed distance to the curved arc segment at radius p_radius in FOLDED sector coordinates fp, spanning [-halfArc, +halfArc].
  vec2 fp = vec2(cos(fa), sin(fa)) * r;
  float ca = clamp(fa, -halfArc, halfArc);
  vec2 arcPt = vec2(cos(ca), sin(ca)) * p_radius;
  // Slightly bevelled / tapered tips so the arcs feel sharp and predatory, not blobby sausages.
  float tipT = clamp(absA / max(halfArc, 1e-4), 0.0, 1.0);
  float taper = 1.0 - 0.30 * pow(tipT, 2.6);
  float dArc = length(fp - arcPt) - w * 0.5 * taper;

  // Sharp inward-pointing lock fang at the midpoint of each arc, aiming straight at the target centre.
  float fangLen = w * 1.45 + 0.045;
  vec2 fBase = vec2(p_radius - w * 0.15, 0.0);
  vec2 fTip = vec2(max(0.16, p_radius - fangLen), 0.0);
  float fangT = clamp((fBase.x - fp.x) / max(fBase.x - fTip.x, 1e-4), 0.0, 1.0);
  float dFang = tlSeg(fp, fBase, fTip) - w * (0.44 - 0.28 * fangT);

  // Sleek outer secondary tactical rail hugging just outside the middle of each arc.
  float railR = p_radius + w * 0.92;
  float railHalf = halfArc * 0.72;
  float rca = clamp(fa, -railHalf, railHalf);
  vec2 railPt = vec2(cos(rca), sin(rca)) * railR;
  float rw = max(w * 0.44, max(1.1 * px, 1.3 * PIXEL) * S);
  float dRail = length(fp - railPt) - rw * 0.5;

  float guard = 1.0 - smoothstep(0.86, 0.98, length(uv));
  float k = clamp(0.22 / max(w, 0.016), 2.4, 5.2);
  float arcA = fill(dArc * k) * guard;
  float fangA = fill(dFang * k) * guard;
  float railA = fill(dRail * k) * guard;
  float solidA = max(arcA, max(fangA, railA));

  // Colour: bold bad role (c0) on the locking jaws, secondary (c2) on the outer tactical rail & fangs, hot core (c1) on lock-snap.
  float snap = clamp(p_snap, 0.0, 1.0);
  float secShare = clamp(max(railA, fangA * 0.85) * (1.0 - arcA * 0.85), 0.0, 1.0);
  vec3 bodyRgb = mix(c0, c2, secShare);
  // Subtle crisp core glint along the inner rim of the locking jaws.
  float innerRim = 1.0 - smoothstep(0.0, w * 0.65, abs(r - (p_radius - w * 0.22)));
  bodyRgb = mix(bodyRgb, c1, clamp(snap * 0.78 + innerRim * 0.22 * (1.0 - S * 0.4), 0.0, 1.0));
  // Subtle dark-edge framing only on wider jaws in toon so they stay crisp over light backgrounds without blacking out thin lines.
  float useInk = step(0.075, w) * (1.0 - secShare);
  bodyRgb = mix(bodyRgb, inked(bodyRgb, dArc), useInk * 0.55);

  float dAll = min(dArc, min(dFang, dRail));
  float haloR = min(w * 2.0 + 0.05, max(0.05, 0.88 - railR));
  float glowA = (1.0 - S) * EDGE * (0.52 + 0.38 * snap) * halo(max(dAll, 0.0), haloR) * guard;

  float aBody = solidA * mix(L, 1.0, S);
  float aGlow = glowA * L;
  float a = aBody + aGlow * (1.0 - aBody);
  vec3 rgb = (bodyRgb * aBody + mix(c0, c2, 0.35) * aGlow * (1.0 - aBody)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Outer tactical crosshair ticks positioned in the gaps between the locking arcs: directional rangefinder chevrons
 * and inner lock needles painted primarily in `c0` (`secondary`), accented with `c2` (`bad`) and `c1` (`core`).
 */
export const targetTicks = defineShape({
  name: 'target-ticks',
  about: 'Directional tactical crosshair ticks and chevrons seated in the gaps between target-lock arcs.',
  params: {
    /** Base reticle radius in uv units. */
    radius: 0.66,
    /** Line thickness in uv units. */
    width: 0.048,
    /** Number of ticks (matches arcs, 3..6). */
    arcs: 3,
    /** Constant turn offset in whole turns. */
    turn: 0,
    /** Whole sectors rotated per layer period. */
    spin: 1,
    /** Beat pulse boost 0..1 (subtle kick on each lock beat or snap). */
    pulse: 0,
    /** Presence 1..0; retracts cleanly in flat themes on stop. */
    life: 1,
    /** 1 for flat themes (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `float ttSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float L = clamp(p_life, 0.0, 1.0);
  if (L <= 0.005 || p_width <= 0.002) return vec4(0.0);
  if (S > 0.5 && L < 0.16) return vec4(0.0);

  float n = clamp(floor(p_arcs + 0.5), 3.0, 6.0);
  float sector = TAU / n;
  // Offset by half a sector so the ticks sit squarely in the gaps between the locking arcs.
  float rot = TAU * (p_turn + (p_spin / n) * U) + sector * 0.5;
  vec2 p = rot2(-rot) * uv;
  float r = length(p);
  float ang = atan(p.y, p.x);

  float fa = mod(ang + sector * 0.5, sector) - sector * 0.5;
  vec2 fp = vec2(cos(fa), sin(fa)) * r;

  float flatExit = clamp((L - 0.16) / 0.84, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float baseW = p_width * mix(1.0, 0.45 + 0.55 * flatExit, S);
  if (S > 0.5 && baseW < 1.15 * px) return vec4(0.0);
  float w = max(baseW, max(1.15 * px, 1.4 * PIXEL) * S);

  float P = clamp(p_pulse, 0.0, 1.0);
  float kick = P * 0.045;
  // Crisp tactical inward-pointing crosshair needle with an outer range-bar cap (clean HUD sight, not a 3-prong fork).
  float rIn = max(0.28, p_radius - 0.12 - kick) + (1.0 - flatExit) * 0.08 * S;
  float rOut = min(0.84, p_radius + 0.13 + kick);
  float needleT = clamp((rOut - fp.x) / max(rOut - rIn, 1e-4), 0.0, 1.0);
  float dNeedle = ttSeg(fp, vec2(rIn, 0.0), vec2(rOut, 0.0)) - w * (0.58 - 0.24 * needleT);

  // Compact perpendicular tactical range-cap bar at the outer end of each needle.
  float capX = min(0.84, rOut - w * 0.25);
  float capH = (0.068 + 0.014 * P) * mix(1.0, flatExit, S);
  float dWing = ttSeg(vec2(fp.x, abs(fp.y)), vec2(capX, 0.0), vec2(capX, capH)) - w * 0.42;

  float guard = 1.0 - smoothstep(0.86, 0.98, length(uv));
  float k = clamp(0.22 / max(w, 0.015), 2.5, 5.4);
  float needleA = fill(dNeedle * k) * guard;
  float wingA = fill(dWing * k) * guard;
  float solidA = max(needleA, wingA);

  vec3 col = mix(c0, c2, clamp(wingA * 0.35, 0.0, 1.0));
  col = mix(col, c1, clamp(P * 0.55 + (1.0 - smoothstep(0.0, 0.08, abs(r - rIn))) * 0.25, 0.0, 1.0));

  float dAll = min(dNeedle, dWing);
  float glowA = (1.0 - S) * EDGE * (0.48 + 0.32 * P) * halo(max(dAll, 0.0), w * 2.2 + 0.04) * guard;
  float aBody = solidA * mix(L, 1.0, S);
  float aGlow = glowA * L;
  float a = aBody + aGlow * (1.0 - aBody);
  vec3 rgb = (col * aBody + mix(c0, c1, P * 0.4) * aGlow * (1.0 - aBody)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Small pulsing target diamond at the centre of the reticle: crisp diamond frame, tiny orthogonal crosshair pips,
 * and a bright central lock core that pulses every 0.66 s. Painted in `c0` (`accent`), `c1` (`core`), `c2` (`bad`).
 */
export const targetDiamond = defineShape({
  name: 'target-diamond',
  about: 'A small pulsing centre target diamond with a bright core pip and micro crosshair ticks.',
  params: {
    /** Outer diamond half-diagonal in uv units (0..0.62). */
    size: 0.44,
    /** Frame line width in uv units. */
    width: 0.08,
    /** Pulse phase 0..1 (peaks every 0.66 s during the hold). */
    pulse: 0,
    /** 1 for flat themes (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float P = clamp(p_pulse, 0.0, 1.0);
  if (p_size <= 0.004) return vec4(0.0);

  vec2 ap = abs(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, max(1.25 * px, 1.5 * PIXEL) * S);

  // Outer diamond expands crisply on each 0.66 s beat.
  float s = p_size * (1.0 + 0.24 * P);
  float dDia = (ap.x + ap.y - s) * 0.7071;
  float dFrame = abs(dDia) - w * 0.56;

  // Solid inner lock pip that sits inside the diamond and flares brightly on each 0.66 s pulse.
  float coreS = s * (0.44 + 0.16 * P);
  float dCore = (ap.x + ap.y - coreS) * 0.7071;

  // Tiny orthogonal lock-pip ticks just outside the diamond vertices.
  float tIn = s + w * 0.58;
  float tOut = min(0.84, s + w * 0.58 + 0.13 + 0.05 * P);
  float dCrossH = length(vec2(ap.x - clamp(ap.x, tIn, tOut), ap.y)) - w * 0.42;
  float dCrossV = length(vec2(ap.x, ap.y - clamp(ap.y, tIn, tOut))) - w * 0.42;
  float dCross = min(dCrossH, dCrossV);

  float guard = 1.0 - smoothstep(0.84, 0.98, length(uv));
  float k = clamp(0.24 / max(w, 0.018), 2.4, 5.2);
  float frameA = fill(dFrame * k) * guard;
  float coreA = fill(dCore * k) * guard;
  float crossA = fill(dCross * k) * guard;
  float solidA = max(frameA, max(coreA, crossA));

  // Keep the diamond strongly painted in accent (c0), brightening to core (c1) at the pulse crest so accent reads clearly in toon too.
  vec3 col = mix(c0, c2, clamp(crossA * 0.35 * (1.0 - frameA), 0.0, 1.0));
  col = mix(col, c1, clamp(coreA * (0.28 + 0.58 * P) + P * 0.28 * frameA, 0.0, 1.0));

  float dAll = min(dFrame, min(dCore, dCross));
  float haloR = min(w * 2.2 + 0.06, max(0.06, 0.88 - s));
  float glowA = (1.0 - S) * EDGE * (0.58 + 0.42 * P) * halo(max(dAll, 0.0), haloR) * guard;

  float a = solidA + glowA * (1.0 - solidA);
  vec3 rgb = (col * solidA + mix(c0, c1, 0.45 * P) * glowA * (1.0 - solidA)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
