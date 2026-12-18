import { defineShape } from '../core/define.ts';

/** The masonry and both inlays share a cut edge, even when a row is partway through a repeat. */
export const slidingWall = defineShape({
  name: 'sliding-wall-pattern',
  about: 'A bevelled stone wall with sliding diamond bands and faceted inset stones.',
  params: { layer: 0, rows: 4, columns: 5, shift: 0, stagger: 0.5, band: 0.1, gem: 0.18, margin: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float rim = max(max(a.x, a.y) - 0.94, a.x + a.y - 1.79);
  float course = (uv.y / (0.94 - p_margin) * 0.5 + 0.5) * p_rows;
  float row = floor(course);
  float y = fract(course) - 0.5;
  float parity = mod(row, 2.0);
  float col = uv.x * 0.5 * p_columns;
  if (p_layer < 0.5) {
    float joint = abs(fract(col * 0.64 + 0.5 * parity) - 0.5);
    float bevel = min(0.5 - abs(y), (0.5 - joint) * 1.45);
    float edge = smoothstep(0.012, 0.057, bevel);
    float face = 0.52 + 0.19 * y + 0.09 * cos(row * 2.4);
    vec3 stone = mix(c0, c2, 0.36 * smoothstep(-0.2, 0.45, y)) * mix(0.21, face, edge);
    stone += c1 * (0.23 * smoothstep(0.38, 0.46, y) * edge);
    stone = mix(stone, c0 * 0.37, 1.0 - smoothstep(0.0, p_margin, -rim));
    stone = mix(stone, c2, stroke(rim + p_margin * 0.57, p_margin * 0.24));
    return vec4(inked(stone, rim), fillw(rim, 0.08));
  }
  float windowEdge = rim + p_margin;
  float x = fract(col - p_shift + p_stagger * parity + 0.5) - 0.5;
  vec2 q = vec2(x, y);
  float scaleUV = 2.0 / max(p_rows, p_columns);
  float diamond = abs(x) + 1.26 * abs(y);
  if (p_layer < 1.5) {
    float pixelSpan = 0.5 * PIXEL * length(vec2(p_columns / ASPECT, 1.26 * p_rows / (0.94 - p_margin)));
    float halfBand = max(0.5 * p_band, min(0.15, 0.56 * pixelSpan));
    float band = abs(diamond - 0.46) - halfBand;
    float d = max(windowEdge, band * scaleUV);
    float top = smoothstep(-0.03, 0.03, y * sign(diamond - 0.46));
    vec3 metal = mix(c1, c0, 0.38 + 0.62 * top);
    metal = mix(metal, c2, 0.46 * stroke((diamond - 0.46) * scaleUV, 0.18 * p_band * scaleUV));
    return vec4(metal, fillw(d, p_band * scaleUV));
  }
  float cut = max(diamond - p_gem, abs(y) - p_gem * 0.64);
  float d = max(windowEdge, cut * scaleUV);
  vec3 jewel = mix(c1, c0, 0.48 + 0.52 * step(0.0, q.y + 0.35 * q.x));
  jewel = mix(jewel, c2, 0.65 * fillw((diamond - 0.39 * p_gem) * scaleUV, 0.045));
  return vec4(jewel, fillw(d, p_gem * scaleUV));
}`,
});
