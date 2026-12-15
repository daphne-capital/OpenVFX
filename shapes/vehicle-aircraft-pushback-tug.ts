// Shapes for vehicle.aircraft-pushback-tug: a chrome aircraft nose-gear strut, twin hinged steel hitch jaws on a
// tow-bar yoke, and a sliding locking pin with a sweeping metallic glint. All three are WGSL-portable.
import { defineShape } from '../core/define.ts';

/**
 * The vertical chrome aircraft nose-gear strut with horizontal machined groove rings and a dark settled clamp band
 * once the hitch locks around it.
 */
export const noseStrut = defineShape({
  name: 'nose-strut',
  about: 'A chrome nose-gear strut cylinder in c0/c2 with c1 machined bands that shows a dark settled ring once clamped.',
  params: {
    /** Overall scale 0..1 inside the quad. */
    scale: 1,
    /** Settled clamp progress 0..1: deepens the dark lock ring on the chrome once the jaws close. */
    settled: 0,
  },
  thin: '',
  glsl: `float strutBox(vec2 p, vec2 c, vec2 b) {
  vec2 q = abs(p - c) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.001);
  float vis = step(0.08, p_scale);
  float softOn = smoothstep(0.15, 0.35, EDGE);
  vec2 p = uv / sc;

  // Vertical chrome piston cylinder + upper/lower strut collars.
  float dShaft = strutBox(p, vec2(0.0, 0.0), vec2(0.22, 0.72)) - 0.04;
  float dTopCollar = strutBox(p, vec2(0.0, 0.52), vec2(0.30, 0.11)) - 0.03;
  float dBotCollar = strutBox(p, vec2(0.0, -0.52), vec2(0.30, 0.11)) - 0.03;
  float dAll = min(dShaft, min(dTopCollar, dBotCollar));
  float bodyA = fill(dAll) * vis;

  // Cylindrical chrome shading: bright specular strip (c2) slightly left of centre, steel body (c0), deep shadow edges (c1).
  float cylX = clamp(p.x / 0.24, -1.0, 1.0);
  float chromeSpec = mix(step(abs(cylX + 0.28), 0.26), exp(-7.5 * (cylX + 0.28) * (cylX + 0.28)), softOn);
  float sideShade = mix(step(0.45, abs(cylX)), smoothstep(0.25, 0.95, abs(cylX)), softOn);
  vec3 col = mix(c0, c1, sideShade * 0.82);
  col = mix(col, c2, chromeSpec * 0.85);

  // Upper & lower machined collars lean deeper c1.
  float inCollars = fillw(min(dTopCollar, dBotCollar), 0.18);
  col = mix(col, mix(c1, c0, 0.32), inCollars * 0.7);

  // Dark settled clamp ring around the chrome waist once the hitch seats.
  float ringBand = 1.0 - smoothstep(0.16, 0.22, abs(p.y));
  col = mix(col, c1, ringBand * clamp(p_settled, 0.0, 1.0) * 0.85);

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = softOn * 0.34 * halo(max(dAll, 0.0), 0.12) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 haloRgb = mix(c0, c1, 0.45);
  vec3 rgb = mix(haloRgb, inked(col, dAll), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * Twin curved steel hitch jaws hinged on a tow-bar yoke extending left toward the tug.
 * `open` (radians) swings the upper and lower jaws apart; at `open = 0` they snap shut into a tight ring around (0, 0).
 */
export const hitchJaws = defineShape({
  name: 'hitch-jaws',
  about: 'Twin hinged steel hitch jaws and tow-bar yoke in c0/c1 with c2 bevel sheen that close around a strut.',
  params: {
    /** Jaw hinge opening angle in radians (0 = clamped tight around the strut). */
    open: 0,
    /** Overall scale 0..1 inside the quad. */
    scale: 1,
    /** Settled lock contrast 0..1: deepens the inner clamp ring once shut. */
    settled: 0,
  },
  thin: '',
  glsl: `float jawBox(vec2 p, vec2 c, vec2 b) {
  vec2 q = abs(p - c) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

// Signed distance to a circular arc jaw centred at origin, covering angle [aMin, aMax] at radius r with half-width hw.
float arcJaw(vec2 p, float r, float hw, float aMin, float aMax) {
  float a = atan(p.y, p.x);
  float ac = clamp(a, aMin, aMax);
  vec2 nearPt = r * vec2(cos(ac), sin(ac));
  return length(p - nearPt) - hw;
}

vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.001);
  float vis = step(0.08, p_scale);
  float softOn = smoothstep(0.15, 0.35, EDGE);
  vec2 p = uv / sc;

  // Hinge pivot sits behind the strut on the tow-bar side (-0.36, 0).
  vec2 pivot = vec2(-0.36, 0.0);
  float jawR = 0.36;
  float jawHW = 0.085;

  // Upper jaw pivots counter-clockwise by +p_open; lower jaw mirrors clockwise by -p_open.
  vec2 pUp = rot2(-p_open) * (p - pivot) + pivot;
  vec2 pLo = rot2(p_open) * (p - pivot) + pivot;

  // Upper C-jaw arc (angles 0.12 to 2.95 rad) + front locking lug ear at the right jaw tip.
  float dJawUp = arcJaw(pUp, jawR, jawHW, 0.14, 2.95);
  float dLugUp = jawBox(pUp, vec2(0.41, 0.13), vec2(0.11, 0.08)) - 0.02;
  float dUpper = min(dJawUp, dLugUp);

  // Lower C-jaw arc (angles -2.95 to -0.14 rad) + front locking lug ear.
  float dJawLo = arcJaw(pLo, jawR, jawHW, -2.95, -0.14);
  float dLugLo = jawBox(pLo, vec2(0.41, -0.13), vec2(0.11, 0.08)) - 0.02;
  float dLower = min(dJawLo, dLugLo);

  // Heavy tow-bar yoke & hinge knuckle extending left toward the tug.
  float dKnuckle = length(p - pivot) - 0.14;
  float dYoke = jawBox(p, vec2(-0.62, 0.0), vec2(0.24, 0.105)) - 0.025;
  float dAll = min(min(dUpper, dLower), min(dKnuckle, dYoke));
  float bodyA = fill(dAll) * vis;

  // Heavy steel shading: c0 main steel, c1 dark inner ring & recessed seams, c2 machined chamfer highlight.
  float innerRing = 1.0 - smoothstep(0.24, 0.42, length(p));
  float topLight = smoothstep(-0.3, 0.6, p.y - p.x * 0.25);
  vec3 col = mix(c1, c0, 0.38 + 0.62 * topLight);
  // Deepen the inner clamp seat into a dark steel ring on the chrome as it settles.
  col = mix(col, c1, innerRing * (0.48 + 0.38 * clamp(p_settled, 0.0, 1.0)));
  // Bright machined rim highlight along the outer bevel.
  float edgeHi = smoothstep(-0.08, -0.015, dAll) * topLight;
  col = mix(col, c2, edgeHi * 0.55);
  // Hinge pin bolt dot in c2.
  float dHingePin = length(p - pivot) - 0.055;
  col = mix(col, c2, fillw(dHingePin, 0.15) * 0.72);

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = softOn * 0.38 * halo(max(dAll, 0.0), 0.12) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 haloRgb = mix(c0, c1, 0.52);
  vec3 rgb = mix(haloRgb, inked(col, dAll), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * The high-visibility locking pin that drives straight down through the front hitch jaw lugs,
 * with a bright specular glint sweeping along its steel shaft as it seats home.
 */
export const hitchLockPin = defineShape({
  name: 'hitch-lock-pin',
  about: 'A locking pin and safety T-handle in c0 (accent) and c1 with a bright c2 glint sweeping along its shaft as it seats.',
  params: {
    /** Overall scale 0..1 inside the quad. */
    scale: 1,
    /** Normalized glint position along the pin shaft (0 = top handle, 1 = bottom tip). */
    glintPos: 0.5,
    /** Brightness of the running glint streak 0..2. */
    glintStrength: 1,
  },
  thin: '',
  glsl: `float pinBox(vec2 p, vec2 c, vec2 b) {
  vec2 q = abs(p - c) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.001);
  float vis = step(0.08, p_scale);
  float softOn = smoothstep(0.15, 0.35, EDGE);
  vec2 p = uv / sc;

  // Vertical locking pin shaft (y in -0.62..+0.44), bold collar flange, lower retainer nut, and wide safety T-handle.
  float dShaft = pinBox(p, vec2(0.0, -0.09), vec2(0.135, 0.50)) - 0.028;
  float dHandle = pinBox(p, vec2(0.0, 0.54), vec2(0.36, 0.125)) - 0.032;
  float dCollar = pinBox(p, vec2(0.0, 0.34), vec2(0.20, 0.075)) - 0.022;
  float dRetainer = pinBox(p, vec2(0.0, -0.44), vec2(0.19, 0.068)) - 0.02;
  float dAll = min(min(dShaft, dHandle), min(dCollar, dRetainer));
  float bodyA = fill(dAll) * vis;

  // Vivid c0 (accent) safety pin body with machined c1 groove and running c2 glint streak.
  float sideShade = smoothstep(0.02, 0.15, p.x);
  vec3 col = mix(c0, c1, sideShade * 0.38);
  // Subtle machined lock detent groove near lower shaft.
  float groove = 1.0 - smoothstep(0.02, 0.055, abs(p.y + 0.26));
  col = mix(col, c1, groove * 0.5);

  // Bright specular glint sweeping down the pin shaft as it drives home.
  float glintY = mix(0.60, -0.56, clamp(p_glintPos, 0.0, 1.0));
  float glintBand = exp(-14.0 * (p.y - glintY) * (p.y - glintY));
  float glintCore = mix(step(0.34, glintBand * p_glintStrength), clamp(glintBand * (0.65 + 0.55 * p_glintStrength), 0.0, 1.0), softOn);
  col = mix(col, c2, clamp(glintCore, 0.0, 1.0));

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = softOn * clamp(0.35 + 0.35 * glintBand * p_glintStrength, 0.0, 0.9) * halo(max(dAll, 0.0), 0.14) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 haloRgb = mix(c0, c2, clamp(glintBand * 0.65, 0.0, 1.0));
  vec3 rgb = mix(haloRgb, inked(col, dAll), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
