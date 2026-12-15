// Shapes for reward.crafting-combine-flash: a shallow metallic crafting bowl with subtle ripple sheen and luminous orbiting thread beads.
// Every animated term reads U (0..1) with integer cycle counts so looping effects wrap seamlessly.
import { defineShape } from '../core/define.ts';

/**
 * A shallow crafting bowl / alchemy basin: metallic outer rim (c0), recessed warm basin interior (c1),
 * and a gleaming specular rim accent & inner ripple ring (c2).
 */
export const craftingBowl = defineShape({
  name: 'crafting-bowl',
  about: 'A shallow gleaming crafting bowl: c0 metallic rim, c1 recessed basin interior, c2 highlight sheen and pulse.',
  params: {
    radius: 0.72,
    rim: 0.12,
    pulse: 1,
    phase: 0,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Slight vertical foreshortening gives the impression of a shallow bowl viewed from above.
  vec2 q = vec2(uv.x, uv.y * 1.12);
  float r = length(q);
  float R = max(p_radius, 0.01);
  float rimW = clamp(p_rim, 0.04, 0.24) * R;
  float on = step(max(0.06, 2.4 * px), R);

  float dOut = r - R;
  float dIn = r - (R - rimW);
  float dRim = abs(r - (R - rimW * 0.5)) - rimW * 0.5;

  // Seamless gentle alchemy shimmer breathing inside the shallow basin once per loop period.
  float breath = 0.5 - 0.5 * cos(TURN * U);
  float ang = atan(q.y, q.x);
  // Metallic sheen along the upper-left and lower-right lip of the bowl.
  float specArc = pow(max(0.0, cos(ang - 2.35)), 4.0) + 0.45 * pow(max(0.0, cos(ang + 0.8)), 5.0);
  float specMask = mix(specArc, step(0.42, specArc), S);

  // Subtle concentric crafting ripple inside the recessed bowl.
  float ripR = (R - rimW * 1.15) * (0.28 + 0.62 * fract(U + p_phase));
  float ripW = max(0.028 * R, 0.85 * PIXEL * S);
  float dRip = abs(r - ripR) - ripW;
  float ripEnv = sin(fract(U + p_phase) * 3.14159);
  float rip = p_pulse * mix(fillw(dRip, 0.08) * ripEnv * 0.65, stroke(r - ripR, ripW) * step(0.25, ripEnv) * step(0.75 * px, ripW), S);

  // Interior recessed basin: smooth luminous depth in soft themes, crisp cel-shaded crescent shadow in flat themes.
  float normIn = clamp(r / max(R - rimW, 1e-4), 0.0, 1.0);
  vec3 softBasin = mix(c1 * 0.5, mix(c1, c0, 0.32), normIn * normIn);
  // Crisp curved dish shadow on the upper-left interior wall for flat/toon/pixel styles.
  float dishShadow = step(R - rimW * 1.15, length(q - vec2(0.14, -0.14) * R));
  vec3 flatBasin = mix(c1, c1 * 0.52, dishShadow);
  vec3 basinCol = mix(softBasin, flatBasin, S);
  basinCol = mix(basinCol, c2, clamp(rip * 0.82, 0.0, 1.0));

  // Gleaming bowl rim: rich c0 lip with bright c2 specular sheen.
  vec3 rimCol = mix(c0, c2, clamp(specMask * 0.72 + 0.14 * breath * p_pulse, 0.0, 1.0));

  float bodyCov = fill(dOut);
  float innerCov = fill(dIn);
  float rimCov = clamp(bodyCov - innerCov * 0.92, 0.0, 1.0);
  vec3 surf = mix(basinCol, rimCol, clamp(rimCov + fill(dRim) * 0.6, 0.0, 1.0));

  // Soft themes get a warm rim glow; flat themes stay crisp, opaque, and cleanly inked.
  float edgeGlow = (1.0 - S) * EDGE * 0.48 * halo(max(dOut, 0.0), 0.14) * (1.0 - smoothstep(0.86, 1.0, length(uv)));
  float aSoft = clamp(max(bodyCov * (0.72 + 0.28 * rimCov), edgeGlow), 0.0, 0.96) * on;
  float aFlat = bodyCov * on;

  vec3 softCol = mix(c0, surf, clamp(bodyCov / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softCol, inked(surf, dOut), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * All orbiting saffron thread knots / four-point craft beads drawn in one single draw call,
 * locked onto the exact tip of each orbiting ribbon path.
 * c0 = primary bead tint, c1 = hot core centre, c2 = accent alternate bead tint.
 */
export const threadBeads = defineShape({
  name: 'thread-beads',
  about: 'Orbiting luminous four-point craft knots locked to the ribbon heads in one draw call: c0 primary, c1 core, c2 accent.',
  params: {
    orbit: 0.68,
    count: 3,
    turns: 1,
    waver: 0.18,
    bead: 0.08,
    phase: 0,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  const float ELLIPSE_Y = 0.86;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float B = max(p_bead, 0.005);
  float on = step(max(0.015, 1.2 * px), B);
  float cnt = clamp(floor(p_count + 0.5), 1.0, 6.0);
  float spin = floor(p_turns + 0.5);

  float bestD = 10.0;
  float bestCirc = 10.0;
  float bestAlt = 0.0;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi < cnt) {
      float ang = (fi / cnt + p_phase) * TURN + U * spin * TURN;
      float w = 1.0 + p_waver * (0.65 * sin(ang * 2.0 + fi * 1.7) + 0.35 * cos(ang * 3.0 - fi * 1.1));
      vec2 pos = vec2(cos(ang) * p_orbit * w, sin(ang) * p_orbit * ELLIPSE_Y * w);
      vec2 rel = rot2(-ang) * (uv - pos);
      vec2 a = abs(rel);
      float dc = length(rel) - B * 0.62;
      float ds = (a.x + a.y) * 0.72 - B * 0.74;
      float db = min(dc, ds);
      if (db < bestD) {
        bestD = db;
        bestCirc = dc;
        bestAlt = mod(fi, 2.0);
      }
    }
  }

  float body = fillw(bestD, max(B * 1.4, 0.04));
  float core = fillw(bestCirc + B * 0.24, max(B * 0.9, 0.03));
  vec3 tint = mix(c0, c2, bestAlt);
  vec3 col = mix(tint, c1, core);

  float glowA = (1.0 - S) * EDGE * 0.72 * halo(max(bestCirc, 0.0), B * 1.8 + 0.03) * (1.0 - smoothstep(0.88, 1.0, length(uv)));
  float aSoft = clamp(max(body, glowA), 0.0, 1.0) * on;
  float aFlat = body * on;

  vec3 softRgb = mix(tint, col, clamp(body / max(aSoft, 1e-4), 0.0, 1.0));
  float inkD = bestD * max(1.0, 0.09 / max(B, 1e-4));
  vec3 outRgb = mix(softRgb, inked(col, inkD), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});
