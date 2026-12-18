import { defineShape } from '../core/define.ts';

/** Integrate along a straight shutter path, without moving the image centre. */
export const shutterBlur = defineShape({
  name: 'motion-blur-shutter',
  about: 'A symmetric exposure along a screen-space velocity vector.',
  warp: true,
  taps: 16,
  symmetric: true,
  params: { angle: 0, distance: 0.04 },
  glsl: `vec2 warp(vec2 uv) {
    return vec2(cos(p_angle), sin(p_angle)) * p_distance;
  }`,
});

/** A strip of defocused highlights. Each row has its own exposure and phase. */
export const shutterLight = defineShape({
  name: 'motion-blur-light',
  about: 'Soft colour trails from highlights entering and leaving the shutter path.',
  params: { angle: 0, rows: 9, span: 0.6, breadth: 0.3, slide: 0, bias: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 axis = vec2(cos(p_angle), sin(p_angle));
    vec2 q = uv * vec2(ASPECT, 1.0);
    float x = dot(q, axis);
    float y = dot(q, vec2(-axis.y, axis.x)) * p_rows + PLAY * 4.0 + p_bias;
    float row = floor(y);
    float t = hash21(vec2(row, p_bias + PLAY));
    float k = hash21(vec2(row + 37.0, PLAY - p_bias));
    float d = abs(fract(y) - 0.46 - 0.08 * k);
    float r = p_breadth * (0.6 + 0.4 * t);
    float across = 1.0 - smoothstep(EDGE > 0.2 ? 0.0 : r * 0.45, r, d);
    float phase = hash21(vec2(row - 12.0, PLAY + 5.0 * p_bias));
    float along = fract((x - p_slide * (0.6 + t)) * 0.45 + phase) * 2.0 - 1.0;
    float halfSpan = p_span * (0.54 + 0.46 * k);
    float trail = smoothstep(-halfSpan, 0.22 * halfSpan, along)
                * (1.0 - smoothstep(0.35 * halfSpan, halfSpan, along));
    float outside = smoothstep(0.32, 1.12, length(uv));
    vec3 body = mix(c1, c0, smoothstep(-halfSpan, 0.4 * halfSpan, along));
    vec3 light = mix(body, c2, smoothstep(0.16 * halfSpan, 0.68 * halfSpan, along));
    return vec4(light, across * trail * (0.12 + 0.88 * outside));
  }`,
});
