// Flame tongue shape: a sculpted, licking tongue of flame with an asymmetric side lick and bright inner core.
// Drawn with c0 (main flame body), c1 (incandescent inner core) and c2 (outer rim / hot tip).
// All animation runs on U with whole-number flicker cycles so looping layers join without a seam, and the
// outer halo tapers cleanly to zero before the quad edge so it never clips into straight borders.
import { defineShape } from '../core/define.ts';

export const flameTongue = defineShape({
  name: 'flame-tongue',
  about:
    'A licking tongue of flame with a bright c1 inner core, c0 body and c2 outer tip, swaying upward smoothly. ' +
    'Fade out by shrinking size (or p_width) rather than alpha so flat themes show no ghost.',
  params: {
    /** Half-width of the main flame belly, in quad uv units (0.15..0.5). */
    width: 0.36,
    /** How far the flame tip bends sideways (-0.35..0.35), for wind or motion lean. */
    lean: 0,
    /** Sideways S-wave lick amplitude, in quad uv units. */
    sway: 0.16,
    /** Flicker cycles over U = 0..1; keep a whole number on looping layers. */
    flicker: 2,
    /** Size of the hot c1 inner core as a share of the flame (0.3..0.85). */
    core: 0.62,
    /** Strength of the soft outer glow on glowing themes (0..1.5). */
    bloom: 1,
    /** Side lick prominence (0..1): a smaller secondary tongue budding off one flank. */
    lick: 0.85,
  },
  glsl: `float flameSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float flameBody(vec2 p, float baseY, float topY, float width, float sway, float lean, float phase) {
  float span = max(topY - baseY, 0.1);
  float h = clamp((p.y - baseY) / span, 0.0, 1.0);
  float wave = sin(h * 5.0 - U * 6.2831853 * p_flicker + phase) * sway * h * (1.0 - 0.15 * h);
  float x = p.x - wave - lean * h * h;
  // Plump lower belly tapering smoothly into a slender curling flame tip.
  float profile = sin(pow(h, 0.68) * 3.14159265) * (1.12 - 0.48 * h);
  float halfW = width * profile;
  float dx = abs(x) - halfW;
  float dy = max(baseY - p.y, p.y - topY);
  return length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0);
}
vec4 shape(vec2 uv) {
  float phase = PLAY * 6.2831853 + SEED * 6.2831853;
  float dMain = flameBody(uv, -0.68, 0.74, p_width, p_sway, p_lean, phase);

  // A smaller secondary tongue licking off one flank for a lively twin-tip flame silhouette.
  float side = sin(phase) >= 0.0 ? 1.0 : -1.0;
  vec2 sideUv = vec2(uv.x - side * p_width * 0.5, uv.y);
  float dSide = flameBody(sideUv, -0.46, 0.36, p_width * 0.48 * p_lick, p_sway * 0.8, p_lean * 0.8 + side * 0.18, phase + 2.1);
  float d = p_lick > 0.02 ? flameSmin(dMain, dSide, 0.1) : dMain;

  // Inner incandescent core nested in the lower belly of the main tongue.
  float dCore = flameBody(uv, -0.6, -0.6 + 1.15 * p_core, p_width * p_core * 0.78, p_sway * 0.5, p_lean * 0.55, phase + 0.35);

  // Taper soft glow to zero before the quad edge so it never clips into straight borders.
  float edgeFade = 1.0 - smoothstep(0.76, 0.97, max(abs(uv.x), abs(uv.y)));
  float bodyA = fill(d);
  float coreA = fillw(dCore, max(p_core, 0.25));
  float glowA = EDGE * 0.6 * p_bloom * halo(max(d, 0.0), 0.22) * edgeFade;
  float alpha = max(bodyA, glowA);

  // Shade from hot c1 core through c0 main flame to deeper c2 outer tip.
  float tip = smoothstep(-0.22, 0.68, uv.y);
  vec3 flameCol = mix(c0, c2, tip * 0.75);
  vec3 fillRgb = mix(flameCol, c1, coreA);
  // Keep ink outline on the outer flame boundary only, never muddying the inner core.
  vec3 bodyRgb = inked(fillRgb, d);
  vec3 glowRgb = mix(c0, c2, tip * 0.45);
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(bodyA / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
