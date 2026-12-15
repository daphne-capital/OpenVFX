// Shape for debuff.jammed-gear-cog-hex: a brass cogwheel jammed mid-turn against a meshing pinion,
// locked at its axle by a glowing hexagonal arcane seal ring.
import { defineShape } from '../core/define.ts';

/**
 * Jammed mechanical cogwheel, stopped meshing pinion, and central arcane hexagonal axle seal (`space: 'view'`):
 * `c0` bright brass teeth, rim and spokes; `c2` shaded recessed wheel plate and pinion core; `c1` glowing
 * hexagonal axle-locking ring and radial clamp jaws that stay still while the cog teeth shudder.
 * Padded inward inside -1..1 with edgeFade so it never clips the quad border.
 */
export const jammedCogHex = defineShape({
  name: 'jammed-cog-hex',
  about:
    'A toothed cogwheel jammed mid-turn against a meshing pinion with a stationary hexagonal axle seal: ' +
    'c0 bright gear teeth and spokes, c1 glowing hexagonal axle lock ring, c2 recessed gear body. Pass solid: 1 on flat themes.',
  params: {
    /** Rotation of the main cog in turns (includes jammed half-turn angle + periodic shudder). */
    turn: 0.45,
    /** Counter-shudder rotation of the stopped meshing pinion in turns. */
    pinionTurn: 0,
    /** Number of teeth on the main brass cog (6..14). */
    teeth: 10,
    /** Luminous strength of the hexagonal axle-locking ring (0.25..1.5). */
    glow: 0.95,
    /** Width multiplier for the hexagonal axle lock ring (0.55..1.65). */
    ringW: 1.0,
    /** 1 draws crisp opaque flat-style metal and hex bands; 0 draws soft glowing brass and arcane seal. */
    solid: 0,
  },
  glsl: `
vec4 jcOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float jcHex(vec2 p, float r) {
  vec2 q = abs(p);
  return max(q.x * 0.8660254 + q.y * 0.5, q.y) - r;
}
float jcCog(vec2 p, float rBase, float toothH, float toothN, float angleRad) {
  vec2 q = rot2(-angleRad) * p;
  float r = length(q);
  float a = atan(q.y, q.x);
  // Crisp flat-topped gear teeth via clamped cosine wave.
  float tooth = clamp(cos(a * toothN) * 2.4 + 0.35, 0.0, 1.0);
  return r - (rBase + toothH * tooth);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float G = clamp(p_glow, 0.2, 1.6);
  float RW = clamp(p_ringW, 0.5, 1.75);
  float TN = clamp(floor(p_teeth + 0.5), 6.0, 14.0);
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, length(uv));

  // Pad inside -1..1 so the meshing upper-right pinion and soft hex aura stay clear of the quad edge.
  vec2 p = uv * 1.26;
  vec2 mainC = vec2(-0.14, -0.10);
  vec2 pinC = vec2(0.50, 0.42);
  vec2 pm = p - mainC;
  vec2 pp = p - pinC;

  float mainAng = p_turn * 6.2831853;
  float pinAng = p_pinionTurn * 6.2831853;

  // Main toothed brass cog SDF + inner recessed cutout spokes.
  float dMainOuter = jcCog(pm, 0.54, 0.135, TN, mainAng);
  float dMainHole = 0.15 - length(pm);
  // 4 carved radial spoke windows inside the main cog web, with one solid brass counterweight wedge
  // on the +x sector so the cog's jammed turn angle reads unmistakably across 0..0.5 turns.
  vec2 qm = rot2(-mainAng) * pm;
  float spokeBand = abs(length(qm) - 0.335) - 0.095;
  float spokeCross = min(abs(qm.x), abs(qm.y)) - 0.055;
  float dCounter = max(abs(length(qm) - 0.33) - 0.11, max(0.05 - qm.x, abs(qm.y) - qm.x * 0.92));
  float dWindows = max(max(spokeBand, -spokeCross), -dCounter);
  float dMain = max(dMainOuter, max(dMainHole, -dWindows));

  // Stopped upper-right meshing pinion SDF (6 crisp teeth engaging the main cog rim).
  float dPinOuter = jcCog(pp, 0.24, 0.095, 6.0, pinAng);
  float dPinHole = 0.085 - length(pp);
  float dPin = max(dPinOuter, dPinHole);

  float dGears = min(dMain, dPin);
  float inMain = fill(dMain);
  float inPin = fill(dPin);
  float inGears = fill(dGears);

  // 1. Shaded metallic gear body base in c2 (recessed gear web + pinion body).
  float baseA = max(
    inGears * mix(0.88, 1.0, S),
    (1.0 - S) * EDGE * 0.48 * halo(max(dGears, 0.0), 0.10) * edgeFade
  );
  vec4 col = vec4(c2, clamp(baseA, 0.0, 1.0));

  // 2. Bright machined brass outer teeth, rim & counterweight wedge on main cog + light edge on pinion in pure c0,
  // leaving the heavy recessed wheel web and forged meshing pinion body clearly painted in c2 (secondary).
  float mainTeethBand = inMain * step(0.50, length(pm));
  float mainSpokeFace = inMain * fill(spokeCross + 0.022) * step(0.24, length(pm)) * step(length(pm), 0.50);
  float counterFace = inMain * fill(dCounter + 0.020);
  float pinTipBand = inPin * step(0.255, length(pp));
  float dMainRim = abs(length(pm) - 0.51) - max(0.032, 0.85 * PIXEL);
  float brassMask = max(
    max(mainTeethBand, pinTipBand),
    max(max(mainSpokeFace * 0.85, counterFace), inMain * fillw(dMainRim, 0.08))
  );
  col = jcOver(vec4(c0, clamp(brassMask * mix(0.86, 1.0, S), 0.0, 1.0)), col);

  // 3. Stationary arcane hexagonal axle-sealing ring & hex clamp jaws in c1 (does NOT turn with the trembling cog).
  float hexW = max(0.044 * RW, 0.95 * PIXEL);
  float dHexOuter = abs(jcHex(pm, 0.31)) - hexW;
  float dAxleRing = abs(length(pm) - 0.165) - max(0.032 * RW, 0.85 * PIXEL);
  // 3 stationary clamp bars locking the hexagonal ring onto the axle bore at 120-degree intervals.
  vec2 qClamp1 = pm;
  vec2 qClamp2 = rot2(2.0943951) * pm;
  vec2 qClamp3 = rot2(-2.0943951) * pm;
  float bar1 = max(abs(qClamp1.y) - max(0.026 * RW, 0.72 * PIXEL), abs(qClamp1.x - 0.24) - 0.11);
  float bar2 = max(abs(qClamp2.y) - max(0.026 * RW, 0.72 * PIXEL), abs(qClamp2.x - 0.24) - 0.11);
  float bar3 = max(abs(qClamp3.y) - max(0.026 * RW, 0.72 * PIXEL), abs(qClamp3.x - 0.24) - 0.11);
  float dClamp = min(bar1, min(bar2, bar3));
  // Small matching hex lock seal on the stopped pinion axle too.
  float dPinSeal = abs(jcHex(pp, 0.115)) - max(0.024 * RW, 0.75 * PIXEL);
  float dSeal = min(min(dHexOuter, dAxleRing), min(dClamp, dPinSeal));

  float sealSoft = max(
    fillw(dSeal, hexW * 2.0) * clamp(0.68 + 0.38 * G, 0.0, 1.0),
    EDGE * 0.92 * halo(max(dSeal, 0.0), 0.095 * G) * edgeFade
  );
  float sealFlat = fillw(dSeal, hexW * 1.4) * step(0.15, G);
  col = jcOver(vec4(c1, clamp(mix(sealSoft, sealFlat, S), 0.0, 1.0)), col);

  // Subtle glowing jam hot-spot right where the main cog tooth wedges against the stopped pinion tooth.
  vec2 jamPt = vec2(0.24, 0.21);
  float dJam = length(p - jamPt) - (0.045 + 0.030 * G);
  float jamA = max(fillw(dJam, 0.08) * 0.85, (1.0 - S) * EDGE * 0.95 * halo(max(dJam, 0.0), 0.12 * G) * edgeFade);
  col = jcOver(vec4(c1, clamp(jamA, 0.0, 1.0)), col);

  return vec4(inked(col.rgb, min(dGears, dSeal) * 1.65), clamp(col.a, 0.0, 1.0));
}`,
});
