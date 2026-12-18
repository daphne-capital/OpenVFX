import { defineShape } from '../core/define.ts';

export const offshoreSea = defineShape({
  name: 'offshore-sea',
  about: 'A foreshortened patch of moving water with a broken reflection below the smoke.',
  params: { phase: 0, swell: 0.09, source: -0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float a = 11.0 * uv.x - p_phase;
  float swell = p_swell * (sin(a) + 0.4 * sin(2.0 * a + 0.4));
  float top = uv.y - 0.55 - 1.5 * swell;
  vec2 ripple = vec2(uv.x * 5.0, uv.y * 13.0);
  float chop = vnoise(ripple + vec2(cos(p_phase), sin(p_phase)) * 0.6 + PLAY * 7.0);
  float shore = length(vec2(uv.x, 0.94 * (uv.y - 0.16))) - 0.86 + 0.18 * (chop - 0.5);
  float d = max(shore, top * 0.3);
  float light = 0.36 * uv.y + 0.74 * chop + 0.08 * sin(3.0 * a + uv.y * 18.0);
  float reflection = abs(uv.x - p_source - 0.22 * (chop - 0.5));
  light -= 0.47 * (1.0 - smoothstep(0.05, 0.26, reflection));
  if (EDGE < 0.2) light = floor(light * 4.0) * 0.25;
  vec3 water = mix(c2, c1, 0.58 + 0.42 * smoothstep(-0.15, 0.42, light));
  water *= 0.54 + 0.46 * smoothstep(-0.12, 0.51, light);
  water = mix(water, c0, smoothstep(0.51, 0.81, light));
  return vec4(inked(water, d * 2.0), fillw(d, 0.14));
}`,
});

/** A rolling parcel of soot, lit from above and eaten away from the lee edge. */
export const offshoreRoll = defineShape({
  name: 'offshore-roll',
  about: 'A scalloped bank of soot with a curled, silver upper lip and pockets of dense smoke.',
  params: { phase: 0, churn: 1, erosion: 0, shade: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 drift = vec2(p_phase, -p_phase * 0.39);
  vec2 q = uv + vec2(0.14 * uv.y, 0.0);
  vec2 flow = vec2(vnoise(q * 2.4 - drift), vnoise(q * 2.9 + drift + 4.8)) - 0.5;
  vec2 roll = q + flow * (0.31 * p_churn);
  float eddy = fbm(roll * 4.3 - drift + 7.3 * PLAY);
  float rag = vnoise(roll * 12.0 - 1.7 * drift);
  float d = length(roll) - 0.68 + (eddy - 0.5) * 0.42 + (rag - 0.5) * 0.13;
  d += p_erosion * (0.26 + 0.51 * rag + 0.22 * q.x);
  float key = 0.47 * roll.y - 0.16 * roll.x + (0.52 - eddy) * 1.2;
  float rim = smoothstep(0.23, 0.68, key + 0.24 * smoothstep(-0.21, 0.0, d));
  float mid = smoothstep(-0.26, 0.34, key);
  if (EDGE < 0.2) {
    mid = step(0.12, key);
    rim = step(0.55, rim);
  }
  vec3 soot = mix(c2, c1, mid);
  soot = mix(soot, c0, rim);
  soot *= mix(1.0, 0.19 + 0.21 * mid + 0.34 * rim, p_shade);
  return vec4(inked(soot, d * 1.8), fillw(d, 0.44));
}`,
});
