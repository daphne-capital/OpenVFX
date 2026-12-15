// Shapes for ice.frost: a pool of water that a frost front freezes over, from a star of crystal arms to solid ice.
import { defineShape } from '../core/define.ts';

/**
 * A round pool seen from above, freezing. c0 is the clear water, c1 the white cloud of the frost, c2 the hot crystal
 * and the sheen of solid ice. The front grows from the centre as a star of `arms` crystal arms that fills out into a
 * ragged circle; behind it the frost thickens into cloud, and `solid` turns the whole cloud into ice with a sheen.
 * Everything is fixed by its parameters, the quad and PLAY, so the effect animates it from curves.
 */
export const frostPool = defineShape({
  name: 'frost-pool',
  about:
    'A freezing pool: c0 water, c1 frost cloud, c2 crystal and ice sheen. radius is the pool as a share of the quad half-size; ' +
    'front 0..1 how far the frost has spread; solid 0..1 how far it has turned to ice.',
  params: { radius: 0.8, front: 0, solid: 0, arms: 6, armLen: 0.6, rough: 0.5, clarity: 0.5, rim: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float R = p_radius;
  float softLook = step(0.2, EDGE);
  float dPool = r - R;
  // The front: a ragged circle with crystal arms reaching out ahead of it, the arms mattering most while it is young.
  float n = fbm(uv * 3.2 + vec2(PLAY * 11.0, PLAY * 5.0)) - 0.5;
  float lobe = pow(0.5 + 0.5 * cos(p_arms * ang + PLAY * 6.2831853), 3.0);
  float young = 1.0 - smoothstep(0.0, 0.8, p_front);
  float rf = p_front * R * (1.0 + p_rough * 0.45 * n + p_armLen * 0.7 * lobe * young);
  rf = min(rf, R * 0.985);
  float dFront = r - rf;
  // Cloud thickens with depth behind the front; the crystal needles are brightest on the arms.
  float depth = smoothstep(0.0, 0.45 * R, -dFront);
  float tex = fbm(vec2(r * 5.0 / max(R, 0.1), ang * 1.5) + PLAY * 9.0);
  float cloud = clamp(0.35 + 0.65 * depth, 0.0, 1.0);
  vec3 frost = mix(c1, c2, clamp(0.25 * tex + 0.5 * lobe * young + 0.35 * p_solid, 0.0, 1.0));
  // Solid ice is glassier the clearer it is: a lit sheen on top of the cloud.
  float sheen = smoothstep(0.35, 0.8, tex) * p_solid * p_clarity;
  frost = mix(frost, c2, sheen * 0.6);
  float inPool = fill(dPool);
  float inFront = fill(dFront) * inPool;
  float waterA = inPool * mix(0.32, 1.0, 1.0 - softLook);
  float frostA = inFront * mix(mix(0.45, 0.8, depth) * mix(1.0, 0.75, p_clarity * p_solid), 1.0, 1.0 - softLook);
  frostA = mix(frostA, inFront, p_solid * (1.0 - 0.35 * p_clarity));
  // Crystal veins: bright lines along each arm, running out through the frost and thinning toward the pool's edge.
  float vein = pow(0.5 + 0.5 * cos(p_arms * ang + PLAY * 6.2831853), 18.0) * (1.0 - 0.55 * r / max(R, 0.1)) * smoothstep(0.0, 0.2 * R, -dFront) * (0.5 + 0.5 * p_armLen);
  frost = mix(frost, c2, clamp(vein * 0.9, 0.0, 1.0));
  frostA = max(frostA, inFront * clamp(vein, 0.0, 1.0));
  float a = max(waterA, frostA);
  vec3 rgb = mix(c0, frost, clamp(frostA / max(a, 0.0001), 0.0, 1.0) * cloud);
  // A bright rim round the pool that sets as it freezes.
  float dRim = abs(dPool) - p_rim * 0.5;
  float rimOn = clamp(0.25 + 0.75 * p_solid, 0.0, 1.0);
  float rimA = fillw(dRim, 0.1) * rimOn;
  rgb = mix(rgb, c2, rimA);
  a = max(a, rimA);
  return vec4(inked(rgb, dPool), a);
}`,
});
