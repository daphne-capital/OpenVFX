// A re-entry capsule: a blunt cone with a rounded heat shield at its nose, glowing hot there. Used by
// ambient.military-sf.
import { defineShape } from '../core/define.ts';

/**
 * A capsule that points along +x: a narrow tail, a wide body and a rounded heat shield for a nose. The hull is c0
 * pushed toward the theme's ink by `dim`, so it stays a dark pod in every theme and still follows a recolour. `heat`
 * (0..1) lights the nose from c1 up to c2, flickering along the shield, and a thin rim of light runs along the hull
 * behind it. The quad's half-size is the pod's half-length / 0.85.
 */
export const reentryPod = defineShape({
  name: 'reentry-pod',
  about: 'A dark capsule pointing along +x with a rounded heat shield at its nose that glows from c1 to c2 as heat rises.',
  params: { heat: 1, dim: 0.62, flicker: 1, band: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = uv.x;
  float py = abs(uv.y);
  // The tail cone: half-height 0.17 at the tail (x = -0.8), 0.43 at x = 0.2, where the shield dome takes over.
  float slope = 0.26;
  float side = (py - (0.17 + slope * (px + 0.8))) * 0.9636;
  float cone = max(max(side, -0.8 - px), px - 0.2);
  // The shield: a flattened dome, centre (0.2, 0), half-length 0.65 along x and 0.43 across.
  vec2 e = vec2((px - 0.2) / 0.65, uv.y / 0.43);
  float dome = (length(e) - 1.0) * 0.43;
  float d = min(cone, dome);

  // Hot only toward the nose; a ripple runs along it while it burns.
  float nose = smoothstep(-0.15, 0.85, px);
  float ripple = vnoise(vec2(px * 5.0 - T * 9.0, uv.y * 4.0 + T * 3.0));
  float hot = clamp(p_heat * (0.35 + 0.95 * nose * nose) * (1.0 + 0.22 * p_flicker * (ripple - 0.5)), 0.0, 1.0);

  vec3 hull = mix(c0, INK, p_dim);
  // A band round the hull and a lit rim along its top edge, so the dark body reads over a dark scene.
  float band = fillw(abs(px + 0.42) - 0.035, 0.04) * p_band;
  hull = mix(hull, c0, band * 0.8);
  float rim = (1.0 - smoothstep(0.0, 0.1, -d)) * smoothstep(-0.3, 0.6, px) * (0.4 + 0.6 * p_heat);
  hull = mix(hull, c0, rim * 0.7);
  vec3 fire = mix(c1, c2, smoothstep(0.55, 1.0, hot + 0.25 * nose));
  vec3 col = mix(hull, fire, smoothstep(0.05, 0.75, hot));
  return vec4(inked(col, d), fill(d));
}`,
});
