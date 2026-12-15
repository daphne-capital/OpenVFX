// Anime speed lines: streaks that rush along the frame past a clear spot in the middle, one per lane.
import { defineShape } from '../core/define.ts';

export const speedLines = defineShape({
  name: 'speed-lines',
  about: 'Streaks rushing toward -x in lanes, leaving a clear spot at the centre. fan tilts them away from each other, w thins them.',
  params: { dens: 14, len: 1, w: 1, speed: 2, fan: 0, tilt: 0, clear: 0.4, hold: 0 },
  thin: 'w',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_tilt) * uv;
  // A fan: lanes spread apart toward +x as fan grows, as if they all came from a far point on the left.
  float sc = max(0.3, 1.0 + p_fan * 0.55 * q.x);
  float b = q.y / sc * p_dens * 0.5;
  float cell = floor(b);
  float fy = fract(b) - 0.5;
  float h1 = hash21(vec2(cell, 3.1 + p_hold));
  float h2 = hash21(vec2(cell, 7.7 + p_hold));
  float h3 = hash21(vec2(cell, 11.3 + p_hold));
  float h4 = hash21(vec2(cell, 17.9 + p_hold));
  float h5 = hash21(vec2(cell, 23.3 + p_hold));
  float h6 = hash21(vec2(cell, 29.9 + p_hold));
  float dv = (fy - (h1 - 0.5) * 0.5) * 2.0 * sc / p_dens;
  float wt0 = 0.021 * (0.45 + 1.1 * h4) * p_w;
  float Lb = max(p_len * (0.65 + 0.9 * h3), 0.02);
  // Two streaks share each lane, half a pass apart, so the lane is never empty for long.
  float d = 1e3;
  for (int j = 0; j < 2; j++) {
    float cx = 1.9 - fract(h2 + 0.5 * float(j) + U * p_speed * (0.7 + 0.7 * h5)) * 3.8;
    float L = Lb * (1.0 - 0.3 * float(j) * h6);
    float s = clamp((q.x - (cx - L * 0.5)) / L, 0.0, 1.0);
    float wt = wt0 * (1.0 - 0.7 * s);
    d = min(d, max(abs(dv) - wt, abs(q.x - cx) - L * 0.5));
  }
  // The streaks shrink away at the quad's edge and in the clear spot round the figure.
  float edge = max(abs(uv.x), abs(uv.y));
  float hole = length(uv * vec2(1.0, 0.75));
  d += 0.2 * smoothstep(0.8, 0.97, edge);
  d += 0.2 * (1.0 - smoothstep(p_clear, p_clear + 0.12, hole));
  vec3 col = h6 < 0.5 ? c0 : (h6 < 0.8 ? c1 : c2);
  return vec4(col, max(fill(d), EDGE * 0.5 * halo(max(d, 0.0), 0.03)));
}`,
});
