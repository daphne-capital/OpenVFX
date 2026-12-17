import { defineShape } from '../core/define.ts';

export const wetFloorSweep = defineShape({
  name: 'wet-floor-sweep',
  about: 'A raking strip of reflected light interrupted by paving seams and shallow waves.',
  params: { pass: 0, x: 0, open: 1, opacity: 1, slope: 0.3, width: 0.2, ripples: 14, roughness: 0.15, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_open <= 0.0) return vec4(c0, 0.0);
  vec2 q = uv + vec2(p_grain, 0.0);
  float pools = vnoise(q * vec2(5.0, 12.0));
  float edge = length(uv * vec2(1.02, 1.15)) - 0.81 + (pools - 0.5) * 0.34;
  float row = uv.y * p_ripples + 0.25 * sin(uv.x * 9.0 + p_grain);
  float wave = vnoise(vec2(q.x * 4.0, row * 1.7)) - 0.5;
  float beam = uv.x - p_slope * uv.y - p_x;
  float offset = beam + wave * p_roughness * 1.2;
  vec2 tiles = abs(fract(vec2(uv.x * 2.1 / (1.35 - uv.y * 0.42), uv.y * 1.9) + 0.45) - 0.5);
  float seam = max(tiles.x, tiles.y) - 0.475;
  float wet = max(edge, abs(beam) - (p_width + 0.51) * p_open);
  if (p_pass < 0.5) {
    float d = max(wet, seam * 0.5);
    vec3 tile = mix(c0, c1, smoothstep(0.35, 0.78, pools) * 0.58);
    vec3 rgb = mix(tile, c2, 0.6 * smoothstep(-0.05, 0.0, edge));
    return vec4(inked(rgb, d * 3.0), fillw(d, 0.12) * p_opacity);
  }
  if (p_pass < 1.5) {
    float d = max(max(edge, seam * 0.5), abs(offset) - p_width * p_open);
    vec3 rgb = mix(c0, c1, smoothstep(0.0, p_width, abs(offset)));
    rgb = mix(rgb, c2, 0.84 * (1.0 - smoothstep(0.0, p_width * 0.55, abs(offset))));
    return vec4(rgb, fillw(d, 0.23) * p_opacity);
  }
  float fleck = abs(fract(row) - 0.5) / p_ripples;
  float d = max(max(edge, abs(beam + wave * 0.6) - p_width * 1.5 * p_open),
                fleck - max(PIXEL * 0.5, 0.012) * p_open);
  return vec4(mix(c0, c1, pools), fillw(d, 0.028) * p_opacity);
}`,
});
