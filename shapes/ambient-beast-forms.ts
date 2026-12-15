// The shadow of the werebeast effect (ambient.beast-forms): a low, round shadow on the ground that stretches out into a
// long, pointed claw.
import { defineShape } from '../core/define.ts';

/**
 * A cast shadow lying on a flat wall or floor, in a wide, low quad. A round hump sits at `bx`; from it a spike runs to
 * the left, as far as `tip` (all in uv x), thinning to a point and curling up a little at its end. The shadow is c0
 * darkened; toward the tip it takes c1, so the point catches a glint.
 */
export const shadowClaw = defineShape({
  name: 'shadow-claw',
  about: 'A round shadow that stretches into a long pointed claw to the left: bx its centre and ra, rb its radii (uv), wm the spike\'s half-width at its root, tip where the point ends (uv x), point how sharply it narrows (1 straight, 3 needle) and curl how far the point rises. grow 0 is nothing, 1 the whole shadow. c0 the shadow, c1 the glint at the tip.',
  params: { bx: 0.5, ra: 0.3, rb: 0.4, wm: 0.3, tip: -0.9, point: 1.8, curl: 0.5, grow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float g = max(p_grow, 0.0001);
  vec2 e = vec2((uv.x - p_bx) / (p_ra * g), uv.y / (p_rb * g));
  float hump = (length(e) - 1.0) * min(p_ra, p_rb) * g;
  float span = max(p_bx - p_tip, 0.001);
  float t = clamp((p_bx - uv.x) / span, 0.0, 1.0);
  float w = p_wm * g * pow(1.0 - t, p_point);
  float spike = max(abs(uv.y - p_curl * 0.3 * t * t) - w, max(uv.x - p_bx, p_tip - uv.x));
  spike = (p_grow > 0.001 && p_tip < p_bx - 0.01) ? spike : 1.0;
  hump = p_grow > 0.001 ? hump : 1.0;
  float k = 0.06;
  float h = clamp(0.5 + 0.5 * (spike - hump) / k, 0.0, 1.0);
  float d = mix(spike, hump, h) - k * h * (1.0 - h);
  float glint = smoothstep(0.55, 1.0, t);
  vec3 col = mix(c0 * 0.3, c1 * 0.9, glint);
  float a = fill(d);
  return vec4(inked(col, d), mix(a, a * 0.88, smoothstep(0.1, 0.4, EDGE)));
}`,
});
