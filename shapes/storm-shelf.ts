import { defineShape } from '../core/define.ts';

/** A single connected shelf of overlapping rolls. Bend the coordinate field rather
 * than moving each roll down separately, so the scallops stay joined in a deep bow. */
export const stormShelf = defineShape({
  name: 'storm-shelf',
  about: 'A bank of storm clouds with a heavy bowed base and light catching its rolling crown.',
  params: { bow: 0.7, depth: 1, rolls: 7, phase: 0, drift: 0, tone: 1, softness: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  vec2 flow = vec2(p_drift, p_phase);
  float mist = vnoise(uv * vec2(13.0, 8.0) + flow) - 0.5;
  float curl = vnoise(uv * vec2(32.0, 21.0) + 1.8 * flow) - 0.5;
  float sag = 1.0 - smoothstep(0.11, 0.9, abs(x + 0.07 * mist + 0.035 * sin(p_phase)));
  float y = uv.y - 0.34 + p_bow * sag + 0.09 * mist + 0.032 * curl;
  // The top stays anchored in the deck as the lower face stretches down.
  y /= 1.0 + 1.65 * p_bow * sag * smoothstep(-0.08, 0.25, y);
  float d = 3.0;
  float light = 0.0;
  float stepX = 1.46 / (p_rolls - 1.0);
  for (int i = 0; i < 8; i++) {
    float n = float(i);
    if (n < p_rolls) {
      float a = n * 4.1 + p_phase;
      float cx = -0.73 + n * stepX + 0.038 * sin(a + p_drift);
      float cy = 0.06 * sin(1.4 * a - p_drift);
      float r = (0.29 + 0.065 * cos(a + 0.65 * p_drift)) * p_depth * (1.0 - 0.33 * abs(cx));
      float rx = min(0.95 - abs(cx), stepX * (0.86 + 0.12 * sin(a)));
      vec2 q = vec2((x - cx) / rx, (y - cy) / r);
      float lobe = (length(q) - 1.0) * min(rx, r);
      float join = max(0.07 - abs(d - lobe), 0.0);
      d = min(d, lobe) - join * join / 0.28;
      float cap = (0.64 + 0.36 * q.y - 0.11 * q.x) * (1.0 - smoothstep(0.64, 1.1, length(q)));
      light = max(light, cap);
    }
  }
  float value = clamp(0.49 * light + 0.45 * y / p_depth + 0.22 + 0.27 * mist + 0.1 * curl, 0.0, 1.0);
  float shade = mix(floor(value * 4.0) / 4.0, value, p_softness);
  vec3 tint = mix(c1, c0, smoothstep(0.08, 0.54, shade));
  tint = mix(tint, c2, smoothstep(0.49, 0.85, shade));
  float grey = (tint.r + tint.g + tint.b) / 3.0;
  vec3 storm = mix(vec3(grey), tint, 0.14 + 0.15 * shade) * (0.18 + 0.7 * shade);
  vec3 paint = mix(tint * (0.61 + 0.39 * shade), storm, p_tone);
  return vec4(inked(paint, d * 1.7), fillw(d, 0.31));
}`,
});
