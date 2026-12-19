import { defineShape } from '../core/define.ts';

/** A projected sheet bent about its horizontal axis. All passes share the same moving boundary. */
export const turningPane = defineShape({
  name: 'turning-pane',
  about: 'A flexible sheet of glass, its cut edge and a pair of reflected light strips.',
  params: { yaw: 0, bow: 0.33, bevel: 0.04, gleam: 0.12, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float front = cos(p_yaw);
  float side = sin(p_yaw);
  float y = uv.y / 0.82;
  float arc = 1.0 - y*y;
  float x = uv.x - p_bow * side * (arc - 0.42);
  float span = 0.51 * abs(front) + (0.032 + p_bevel) * abs(side);
  float across = x / max(span, 0.001);
  // The far corners recede behind the near edge. The bow comes forward face-on.
  float rise = 0.82 + 0.078 * p_bow * front * arc - 0.095 * side * across * front;
  vec2 d = vec2(abs(x) - span, abs(uv.y) - rise);
  float edge = length(max(d + 0.018, 0.0)) + min(max(d.x, d.y) + 0.018, 0.0) - 0.018;
  float inside = fillw(edge, 0.09);
  float slope = 0.5 + 0.5 * clamp(y * front - across * side * 0.65, -1.0, 1.0);
  if (p_pass < 0.5) {
    vec3 tint = mix(c1, c0, smoothstep(0.08, 0.92, slope));
    float sky = smoothstep(0.01, 0.035, y + x * 0.55 - 0.28 * side);
    tint = mix(tint, c2, 0.24 * sky + 0.18 * abs(across));
    float opacity = EDGE > 0.2 ? 0.3 + 0.2 * abs(across) + 0.14 * sky : 1.0;
    return vec4(inked(tint, edge), inside * opacity);
  }
  if (p_pass < 1.5) {
    float cut = max(PIXEL, p_bevel * (1.1 + 0.4 * side * sign(x)));
    float lip = max(edge, -edge - cut);
    float lit = smoothstep(-0.5, 0.8, y + side * across);
    vec3 rim = mix(c1, c0, lit);
    float glint = smoothstep(0.52, 0.96, abs(y)) * (0.45 + 0.45 * abs(side));
    rim = mix(rim, c2, max(glint, smoothstep(-0.54 * cut, -0.21 * cut, edge)));
    return vec4(rim, fillw(lip, 0.075));
  }
  // A double window reflection tracks the changing normal instead of sliding over a flat card.
  float strip = x - span * (0.86 * y - 0.67 * side + 0.29 * p_bow * front * arc);
  float w = p_gleam * span;
  float bands = min(abs(strip) - w, abs(strip - 2.05 * w) - 0.33 * w);
  float clipEdge = max(bands, edge + p_bevel * 1.45);
  vec3 shine = mix(c0, c1, smoothstep(-0.9, 0.9, y));
  return vec4(shine, fillw(clipEdge, 0.065) * (EDGE > 0.2 ? 0.76 : 1.0));
}`,
});
