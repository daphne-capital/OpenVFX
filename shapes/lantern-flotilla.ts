import { defineShape } from '../core/index.ts';

// One projected row. All three passes share the same cell, waterline and bob.
export const lanternFlotilla = defineShape({
  name: 'lantern-flotilla',
  about: 'Pleated paper lanterns on little trays, with pools of light broken by the water.',
  params: {
    projection: 1, row: 0, spacing: 0.55, breadth: 1, height: 1, swell: 1,
    light: 1, reach: 1, phase: 0, opening: 1, pass: 0, horizon: 0.64,
  },
  glsl: `vec4 shape(vec2 uv) {
    // Leave space for edge lanterns, their halos and the longest ripple.
    uv *= 1.14;
    float z = p_projection;
    float pitch = p_spacing * z;
    float stagger = (hash21(vec2(PLAY, p_row)) - 0.5) * 0.92;
    if (p_row < 0.5) stagger = 0.0;
    else if (p_row < 1.5) stagger = 0.5 + stagger * 0.18;
    float column = floor(uv.x / pitch - stagger + 0.5);
    vec2 key = vec2(column + PLAY * 3.0, p_row + 2.0);
    float a = hash21(key);
    float b = hash21(key.yx + 3.17);
    float hero = 1.0 - step(0.5, abs(column) + p_row);
    float x = (column + stagger + (a - 0.5) * 0.25 * (1.0 - hero)) * pitch;
    float tide = sin(p_phase + a * 6.28 + p_row);
    float y = mix(p_horizon, -0.235, z) + z * ((b - 0.5) * 0.15 * (1.0 - hero) + 0.018 * tide * p_swell);
    float scale = z * mix(0.72 + 0.28 * b, 1.12, hero) * p_opening;
    scale *= 1.0 - smoothstep(0.97 - 0.16 * z, 0.99, abs(x));
    if (scale < 0.003) return vec4(0.0);
    vec2 q = (uv - vec2(x, y)) / scale;
    q.x /= p_breadth;
    vec3 paper = mix(c0, c2, 0.65 * step(0.62, a) * (1.0 - hero));
    float flame = 0.93 + 0.07 * sin(2.0 * p_phase + 15.0 * b);
    if (p_pass < 0.5) {
      vec2 v = (q - vec2(0.0, 0.175 * p_height)) / vec2(0.25, 0.32 * p_height);
      float light = halo(length(v), 1.0) * flame * p_light;
      if (EDGE < 0.2) light = fillw(length(v) - (0.39 + 0.31 * p_light), 0.09);
      return vec4(mix(c1, paper, 0.52), light);
    }
    if (p_pass < 1.5) {
      float depth = -q.y / p_reach;
      float wave = depth * 20.0 + 0.18 * sin(32.0 * q.x + p_phase + a * 4.0);
      float band = floor(wave);
      float r = hash21(key + vec2(0.3, band));
      float drift = sin(p_phase * 1.6 + band * 1.8 + a * 9.0) * (0.016 + depth * 0.085) * p_swell;
      float w = (0.078 + 0.105 * r) * (1.0 - smoothstep(0.0, 0.54, depth));
      float d = max(abs(q.x - drift) - w, abs(fract(wave) - 0.5) * 0.05 - (0.007 + 0.009 * r));
      d = max(d, max(0.012 - depth, depth - 0.48));
      vec3 ripple = mix(c1, paper, 0.2 + 0.78 * r);
      ripple = mix(ripple, c2, 1.0 - smoothstep(0.0, 0.055, abs(q.x - drift)));
      return vec4(ripple, fillw(d, 0.012) * (EDGE < 0.2 ? 1.0 : 0.78 - depth));
    }
    q.y /= p_height;
    float h = (q.y - 0.18) / 0.15;
    float side = 0.121 - 0.043 * h * h;
    float shell = max(abs(q.x) - side, abs(q.y - 0.18) - 0.144);
    float top = max(abs(q.x) - 0.085, abs(q.y - 0.331) - 0.014);
    float foot = max(abs(q.x) - 0.088, abs(q.y - 0.029) - 0.013);
    float tray = max(abs(q.x) - 0.137 - q.y * 0.42, abs(q.y - 0.003) - 0.012);
    float arch = max(abs(length(q - vec2(0.0, 0.34)) - 0.066) - 0.011, 0.337 - q.y);
    float frame = min(min(top, foot), min(arch, tray));
    float d = min(shell, frame);
    float hot = 1.0 - smoothstep(0.0, 1.0, length(vec2(q.x * 9.0, h * 0.86)));
    float pleat = abs(fract((q.y + 0.16 * q.x * q.x) * 28.0) - 0.5);
    vec3 shade = mix(c1, paper, 0.32 + 0.68 * (1.0 - abs(h)));
    shade = mix(shade, c2, hot * flame);
    shade = mix(shade, c1, 0.38 * (1.0 - smoothstep(0.035, 0.12, pleat)));
    vec3 paint = mix(shade, c1, 1.0 - smoothstep(-0.002, 0.002, frame));
    return vec4(inked(paint, d * 6.0), fillw(d, 0.085));
  }`,
});
