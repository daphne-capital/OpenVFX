import { defineShape } from '../core/define.ts';

/** Keep one continuous rim when the individual pools of light touch. */
export const mergingLights = defineShape({
  name: 'merging-lights',
  about: 'Round lights with a shared soft outline and bright centres that fuse on contact.',
  params: { count: 3, reach: 0.5, radius: 0.25, angle: 0, neck: 0.4, rim: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = max(0.001, p_radius);
  float k = max(0.001, r * p_neck);
  float d = 3.0;
  for (int i = 0; i < 5; i++) {
    if (float(i) < p_count) {
      float a = p_angle + 6.2831853 * float(i) / p_count;
      vec2 centre = vec2(cos(a), sin(a)) * p_reach;
      float edge = length(uv - centre) - r;
      float overlap = max(0.0, k - abs(d - edge)) / k;
      d = min(d, edge) - 0.25 * k * overlap * overlap;
    }
  }
  float depth = clamp(-d / r, 0.0, 1.0);
  float rim = 1.0 - smoothstep(p_rim * 0.4, p_rim + 0.04, depth);
  float hot = smoothstep(0.12, 0.94, depth);
  if (EDGE < 0.2) hot = floor(hot * 3.0 + 0.5) / 3.0;
  vec3 paint = mix(mix(c0, c1, hot), mix(c2, c1, 0.29), rim);
  float haze = EDGE * 0.68 * halo(max(0.0, d), r * 0.55);
  return vec4(inked(paint, d * max(1.0, 0.58 / r)), max(fillw(d, r), haze));
}`,
});
