import { defineShape } from '../core/define.ts';

export const spiralMist = defineShape({
  name: 'spiral-mist',
  about: 'A drifting coil of vapour with a thin curling lip and turbulent edges.',
  params: { turns: 2, phase: 0, radius: 0.6, breadth: 0.2, head: 1, tail: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float y = (uv.y + 0.83) / 1.66;
    vec2 flow = vec2(uv.x * 3.2 + 9.0 * PLAY, y * 7.0 - p_phase);
    float billow = fbm(flow) - 0.5;
    float eddy = vnoise(flow * 3.7) - 0.5;
    float angle = 6.2831853 * (p_turns * y - p_phase) + 6.28 * PLAY;
    float spread = smoothstep(0.0, 0.88, y);
    float arc = sin(angle) * p_radius * (0.14 + 0.8 * spread);
    float nearSide = 0.5 + 0.5 * cos(angle);
    float x = uv.x - arc + (billow * 0.32 + eddy * 0.065) * (0.3 + spread);
    float cover = smoothstep(0.0, 0.16, p_head - y) * smoothstep(-0.04, 0.08, y - p_tail);
    float w = p_breadth * cover * (0.57 + nearSide * 0.55 + billow * 0.9);
    float streamer = abs(x + 0.19 * sin(angle + 1.1) * (0.45 + spread) + 0.09 * billow);
    float d = min(abs(x) - w, streamer - w * (0.42 + eddy * 0.6));
    float lip = smoothstep(0.0, 0.9, 1.0 - abs(x + 0.44 * w) / (w * 0.48 + 0.001));
    vec3 body = mix(c1, c0, nearSide * 0.68 + 0.22);
    vec3 col = mix(body, c2, max(lip * (0.45 + nearSide * 0.45), 0.52 * smoothstep(0.0, 0.14, abs(x) - streamer)));
    float a = fillw(d, 0.13);
    if (EDGE > 0.2) {
      float haze = halo(min(abs(x), streamer), w * 2.1 + 0.001);
      a = (0.52 * a + 0.57 * haze) * (0.72 + billow * 0.8 + lip * 0.36);
    }
    float rim = 1.0 - smoothstep(0.88, 1.0, abs(uv.x));
    return vec4(col, a * rim * smoothstep(0.001, 0.045, w));
  }`,
});
