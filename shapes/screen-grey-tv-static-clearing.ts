import { defineShape } from '../core/define.ts';

/** The carrier comes back a line at a time. All three passes share the same line clock. */
export const receiverSnow = defineShape({
  name: 'receiver-snow',
  about: 'Raster snow, broken scan lines and a rolling sync bar that clear as the signal returns.',
  params: { layer: 0, rows: 110, stretch: 1.45, rate: 14, band: 0.14, breakup: 0.15, progress: 0, tint: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 screen = (uv + 1.0) * 0.5;
  float frame = floor(T * p_rate);
  float blend = smoothstep(0.0, 1.0, fract(T * p_rate));
  vec2 offset = vec2(p_phase * 41.0, p_phase * 23.0);
  vec2 tick = vec2(3.1, 1.0);
  vec2 cell = floor(screen * p_rows * vec2(ASPECT / p_stretch, 1.0));
  float line = hash21(vec2(cell.y, p_phase * 31.0));
  vec2 sampleCell = cell + offset + (frame + 1.0) * tick;
  float changing = mix(hash21(sampleCell), hash21(sampleCell + tick), blend);
  // Keep dark and bright specks steady; only midtones carry the moving interference.
  float base = hash21(cell + offset);
  float grain = base + (changing - 0.5) * base * (1.0 - base);
  float run = hash21(vec2(floor(cell.x * 0.17), cell.y) + offset);
  float y = (cell.y + 0.5) / p_rows;
  float edge = abs(y - 0.5) * 1.9 + p_breakup * (line + 0.45 * run - 0.72);
  float unrest = smoothstep(-0.14, 0.12, edge - p_progress);
  float value = 0.8 * grain + 0.2 * run;
  float coverage = unrest;
  if (p_layer > 1.5) {
    float center = mix(0.66, 1.13 - U * 1.46, step(0.5, p_rate));
    float track = (y - center) / p_band + (line - 0.5) * 0.17;
    float shoulder = 1.0 - smoothstep(0.17, 0.52, abs(track));
    float seam = (1.0 - smoothstep(0.018, 0.105, abs(track - 0.34))) * (0.28 + 0.72 * run);
    coverage = max(seam, shoulder * (0.32 + 0.58 * run));
    value = mix(0.16 * grain, 0.64 + 0.36 * grain, smoothstep(0.05, 0.38, seam));
  } else if (p_layer > 0.5) {
    float gaps = smoothstep(0.39, 0.79, run + 0.16 * line);
    coverage = gaps * (0.32 + 0.68 * mod(cell.y, 2.0)) * (0.09 + 0.91 * unrest) * (0.45 + 0.55 * grain);
    value = mix(0.06, 0.94, step(0.73, line));
  }
  vec3 dye = mix(mix(c1, c0, smoothstep(0.29, 0.54, value)), c2, smoothstep(0.46, 0.72, value));
  float level = (max(c0.r, max(c0.g, c0.b)) + max(c1.r, max(c1.g, c1.b)) + max(c2.r, max(c2.g, c2.b))) / 3.0;
  float grey = level * (0.13 + 0.72 * smoothstep(0.02, 0.98, value));
  return vec4(mix(vec3(grey), dye * (0.68 + 0.32 * value), p_tint), coverage);
}`,
});
