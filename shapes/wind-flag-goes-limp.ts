import { defineShape } from '../core/define.ts';

// Measure along the falling fly and across it. The two hems start a hoist-height
// apart on the pole, so the lower one sees each travelling wave a little later.
export const slackFlag = defineShape({
  name: 'slack-flag',
  about: 'A rippling flag gathered into long pleats as its free edge swings down.',
  params: { length: 2.65, hoist: 1.22, angle: 0, ripple: 0.16, phase: 0, folds: 1.3, gather: 0.4, trim: 0 },
  glsl: `float wave(float x) {
  float t = clamp(x / p_length, 0.0, 1.2);
  float a = 6.2831853 * p_folds * t - p_phase;
  return p_ripple * t * (sin(a) + 0.29 * sin(1.9 * a + 0.7) + 0.35);
}
vec4 shape(vec2 uv) {
  vec2 xy = vec2(1.4, 1.45) + vec2(uv.x, -uv.y) * 2.15;
  float c = cos(p_angle), s = sin(p_angle);
  float along = dot(xy, vec2(c, s));
  float across = dot(xy, vec2(-s, c));
  float start = p_hoist * s;
  float b = max(0.0, along - start);
  float arc = 1.0 - exp(-3.0 * max(along, 0.0) / p_hoist);
  float top = wave(along) - p_hoist * p_gather * s * arc * (1.0 + 0.09 * sin(5.0 * along));
  float bottom = p_hoist * c + mix(wave(along), wave(b), 0.42);
  float span = max(0.03, bottom - top);
  float v = clamp((across - top) / span, 0.0, 1.0);
  float u = (along - v * start * (1.0 - 0.52 * s)) / p_length;
  float a = 6.2831853 * p_folds * u - p_phase;
  float pleat = 14.0 * v + 1.4 * u;
  float fly = p_length * (1.0 - u) + 0.05 * cos(5.0 * v + a) * p_ripple
    + 0.067 * p_hoist * s * sin(pleat);
  float d = max(max(-xy.x, -fly), max(top - across, across - bottom));
  float ridge = mix(cos(a + 0.55 * v), cos(pleat), s);
  float lightness = 0.5 + 0.5 * ridge;
  vec3 paint = mix(c1, c0, 0.25 + 0.75 * smoothstep(0.08, 0.83, lightness));
  paint = mix(paint, c2, 0.22 * smoothstep(0.8, 1.0, lightness));
  if (p_trim > 0.5) {
    float band = abs(min(v, 1.0 - v) - 0.115) - 0.044;
    float diamond = abs(u - 0.43) * p_length / p_hoist + abs(v - 0.5);
    float badge = abs(diamond - 0.215) - 0.064;
    d = max(d + 0.015, min(band, badge) * span);
    paint = mix(c0, c2, lightness * 0.35);
    return vec4(paint, fillw(d / 2.15, 0.035));
  }
  return vec4(inked(paint, d * 1.18), fillw(d / 2.15, 0.11));
}`,
});
