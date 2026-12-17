import { defineShape } from '../core/define.ts';

/** All three passes share the same projection so shade stops exactly at the glass. */
export const solarArray = defineShape({
  name: 'solar-array',
  about: 'Three framed photovoltaic modules with clipped cell corners and a moving penumbra.',
  params: { layer: 0, rows: 5, tilt: 0.2, sweep: 0, track: 0, radius: 0.7, roundness: 0.6, depth: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - uv.y * p_tilt, uv.y - 0.04);
  float moduleX = clamp(floor((q.x + 0.26) / 0.52), -1.0, 1.0);
  vec2 local = q - vec2(moduleX * 0.52, 0.0);
  vec2 edge = abs(local) - vec2(0.244, 0.487);
  float frame = max(edge.x, edge.y);
  float glass = frame + 0.026;
  if (p_layer < 0.5) {
    float foot = max(abs(abs(uv.x + 0.44 * p_tilt) - 0.52) - 0.047, abs(q.y + 0.55) - 0.11);
    float base = max(abs(abs(uv.x + 0.44 * p_tilt) - 0.52) - 0.125, abs(q.y + 0.655) - 0.026);
    float lip = max(edge.x, abs(q.y + 0.48) - 0.052);
    float d = min(min(foot, base), min(lip, frame));
    vec3 metal = mix(c0 * 0.48, c1, fillw(frame, 0.08));
    metal = mix(metal, c2, fillw(frame, 0.06) * smoothstep(0.2, 0.49, q.y));
    return vec4(inked(metal, d * 2.6), fillw(d, 0.11));
  }
  float cols = PIXEL > 0.045 ? 2.0 : 3.0;
  vec2 cellSize = vec2(0.436 / cols, 0.922 / min(p_rows, max(2.0, floor(0.35 / max(PIXEL, 0.001)))));
  vec2 grid = (local + vec2(0.218, 0.461)) / cellSize;
  vec2 cell = abs(fract(grid) - 0.5);
  float cut = max(max(cell.x, cell.y) - 0.455, cell.x + cell.y - 0.801);
  float silicon = fillw(cut * min(cellSize.x, cellSize.y) + PIXEL * 0.25, 0.05);
  float beam = abs(q.x - q.y * 0.57 + 0.22);
  float reflection = 1.0 - smoothstep(0.048, 0.11, beam);
  float tone = 0.28 + 0.29 * q.y + 0.21 * hash21(floor(grid) + moduleX + PLAY);
  vec3 tile = mix(c0, c1, tone) * (0.47 + 0.22 * tone);
  tile = mix(tile, c2, 0.58 * reflection + 0.13 * cell.y);
  vec3 face = mix(mix(c2, c1, 0.33), tile, silicon);
  if (p_layer < 1.5) {
    return vec4(face, fillw(glass, 0.08));
  }
  vec2 offset = uv - vec2(p_sweep, p_track);
  float cloud = vnoise(offset * 4.5 + PLAY * 12.0) - 0.5;
  float d = length(offset) - p_radius + (1.0 - p_roundness) * 0.45 * cloud;
  float rim = 0.012 + (1.0 - p_roundness) * 0.19;
  float shadow = max(glass, d);
  vec3 shade = mix(c0 * 0.48, mix(c1 * 0.4, c2, 1.0 - silicon), 0.21 + 0.45 * (1.0 - p_depth));
  float opacity = p_depth * (1.0 - smoothstep(-rim, 0.004, d) * 0.72);
  return vec4(shade, opacity * fillw(shadow, 0.1));
}`,
});
