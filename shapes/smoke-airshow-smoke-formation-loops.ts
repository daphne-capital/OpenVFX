// Shape for Airshow Smoke Formation Loops: four small propeller aircraft locked in a tight diamond
// formation, facing +x, with tapered fuselages, wingtip smoke pods, cockpit canopies and spinning props.
// All GLSL is WGSL-portable (no break/continue/while/switch/discard, fixed loop <= 4 steps, guarded math).
import { defineShape } from '../core/define.ts';

/** Four small propeller aircraft held in a tight diamond (Lead, Left Wing, Right Wing, Slot) facing +x. */
export const airshowDiamondPlanes = defineShape({
  name: 'airshow-diamond-planes',
  about:
    'Four small aerobatic propeller aircraft locked in a diamond facing +x: c0 aircraft bodies and wings, c1 wing stripes and smoke pods, c2 canopy glass and spinning propeller glints.',
  params: {
    /** Half-size of the quad in effect units (square quad). */
    quadR: 1.4,
    /** Lateral diamond spacing from formation centre to wingman, in units. */
    gap: 0.48,
    /** Wingspan half-scale of each small aircraft, in units. */
    planeR: 0.34,
    /** Animated propeller phase for live spinning blur at each nose. */
    prop: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float sdSegPlane(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

// Single small propeller aircraft in normalized -1..1 local coordinates facing +x.
float sdOnePlane(vec2 lp, float pxNorm) {
  // Tapered fuselage from tail (-0.78) to spinner nose (+0.84).
  float fx = clamp((lp.x + 0.78) / 1.62, 0.0, 1.0);
  float fuseW = mix(0.08, 0.17, sin(fx * 3.14159265) * 0.75 + 0.25) * (1.0 - 0.30 * smoothstep(0.75, 1.0, fx));
  float dFuse = max(max(-0.78 - lp.x, lp.x - 0.84), abs(lp.y) - max(fuseW, 0.75 * pxNorm));

  // Main straight aerobatic wing across y in [-0.95, +0.95] centred near x = +0.12.
  float wy = abs(lp.y);
  float chord = mix(0.24, 0.145, clamp(wy / 0.95, 0.0, 1.0));
  float wingX = lp.x - (0.14 - 0.06 * wy);
  float dWing = max(wy - 0.95, abs(wingX) - max(chord, 0.8 * pxNorm));

  // Tailplane across y in [-0.40, +0.40] at x = -0.60.
  float ty = abs(lp.y);
  float tChord = mix(0.13, 0.08, clamp(ty / 0.40, 0.0, 1.0));
  float dTail = max(ty - 0.40, abs(lp.x + 0.60) - max(tChord, 0.7 * pxNorm));

  // Small wingtip smoke-nozzle pods at y = +-0.94.
  float dPod = sdSegPlane(vec2(lp.x, wy), vec2(-0.04, 0.94), vec2(0.18, 0.94), max(0.065, 0.7 * pxNorm));

  return min(min(dFuse, dWing), min(dTail, dPod));
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float Q = max(p_quadR, 0.2);
  vec2 pos = uv * Q;
  float pxU = max(PIXEL, 0.7071 * length(fwidth(uv))) * Q;
  float R = max(p_planeR, 0.12);
  float pxNorm = pxU / R;

  float lat = max(p_gap, 0.18);
  float fwd = lat * 1.12;

  float bestD = 1e4;
  vec3 outCol = c0;
  float propGlow = 0.0;

  for (int i = 0; i < 4; i++) {
    vec2 center = vec2(fwd, 0.0);
    if (i == 1) {
      center = vec2(0.0, lat);
    } else if (i == 2) {
      center = vec2(0.0, -lat);
    } else if (i == 3) {
      center = vec2(-fwd, 0.0);
    }
    vec2 lp = (pos - center) / R;
    if (length(lp) < 1.35) {
      float dP = sdOnePlane(lp, pxNorm) * R;
      // Spinning propeller blur disc right at the nose (x = +0.88).
      float propPulse = 0.65 + 0.35 * sin(p_prop + float(i) * 1.7);
      float dProp = sdSegPlane(lp, vec2(0.87, -0.32 * propPulse), vec2(0.87, 0.32 * propPulse), max(0.045, 0.65 * pxNorm)) * R;
      float pMask = fillw(dProp / Q, 0.09);
      propGlow = max(propGlow, pMask);

      if (dP < bestD) {
        bestD = dP;
        // Lead & Slot highlight c0 with c1 wing stripes; Left & Right highlight c1 with c0 fuselage for rich diamond contrast!
        bool wingman = (i == 1 || i == 2);
        vec3 baseBody = wingman ? mix(c1, c0, 0.28) : c0;
        vec3 stripeCol = wingman ? c0 : c1;
        // Upper-side sunlight shading across wing & fuselage.
        float lit = smoothstep(-0.35, 0.45, lp.y + lp.x * 0.35);
        vec3 col = mix(baseBody * 0.74, mix(baseBody, c2, 0.28), lit);

        // Bold aerobatic wing stripes & tail band.
        float wingBand = smoothstep(0.36, 0.42, abs(lp.y)) * (1.0 - smoothstep(0.68, 0.74, abs(lp.y))) * step(-0.18, lp.x) * step(lp.x, 0.36);
        float noseCap = smoothstep(0.56, 0.62, lp.x);
        float tailBand = step(lp.x, -0.48);
        col = mix(col, mix(stripeCol, c2, 0.25 * lit), clamp(wingBand + noseCap + tailBand, 0.0, 1.0) * 0.92);

        // Crisp bright cockpit canopy bubble in c2.
        float dCanopy = length((lp - vec2(0.06, 0.0)) / vec2(0.24, 0.085)) * 0.085 - 0.085;
        float canopyM = fillw((dCanopy * R) / Q, 0.08);
        col = mix(col, c2, canopyM * 0.92);

        // Glowing wingtip smoke pods in c2.
        float podTip = step(0.84, abs(lp.y));
        col = mix(col, mix(c1, c2, 0.65), podTip * 0.85);
        outCol = col;
      }
    }
  }

  float dUv = bestD / Q;
  float body = fillw(dUv, 0.1);
  vec3 finalCol = mix(outCol, c2, propGlow * (1.0 - body * 0.5) * 0.9);
  float a = max(max(body, propGlow * 0.85), (1.0 - S) * EDGE * 0.16 * halo(max(dUv, 0.0), 0.045));
  float inkD = dUv * max(1.0, Q / 1.1);
  return vec4(inked(finalCol, inkD), a);
}`,
});
