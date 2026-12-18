import { defineShape } from '../core/index.ts';

// Rotate a theme colour around the grey axis, preserving its value and chroma.
// A user palette instead travels through the three supplied stops directly.
export const rainbowBand = defineShape({
  name: 'rainbow-band',
  about: 'A continuous spectrum around a circle or across the width of an open bow.',
  params: {
    radius: 0.6, width: 0.12, phase: 0, span: 1, palette: 0, layer: 0,
    softness: 0.08, polish: 0.3, drift: 0, spacing: 0.03,
  },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.x, uv.y + 0.000001);
    float delta = r - p_radius;
    float halfWidth = p_width * 0.5;
    float endDist = (abs(a) - 3.14159265 * p_span) * r;
    if (p_span >= 1.0) endDist = -1.0;
    float across = clamp(0.5 - delta / p_width, 0.0, 1.0);
    float arch = 1.0 - smoothstep(0.56, 1.0, p_span);
    float wheel = a / 6.28318531 + PLAY + p_drift * (across - 0.5);
    float radial = clamp(1.17 * across - 0.085, 0.0, 1.0) * 0.785;
    float hue = fract(mix(wheel, radial, arch) - p_phase);
    float h = hue * 3.0;
    vec3 rgb = mix(c0, c1, clamp(h, 0.0, 1.0));
    rgb = mix(rgb, c2, clamp(h - 1.0, 0.0, 1.0));
    rgb = mix(rgb, c0, clamp(h - 2.0, 0.0, 1.0));
    if (p_palette < 0.5) {
      vec3 base = mix(c0, mix(c1, c2, across), 0.24);
      float high = max(base.r, max(base.g, base.b));
      float low = min(base.r, min(base.g, base.b));
      float chroma = high - low;
      float start = atan(1.7320508 * (base.g - base.b), 2.0 * base.r - base.g - base.b + 0.000001);
      float turn = 6.28318531 * hue - arch * start;
      vec3 plane = base - vec3((base.r + base.g + base.b) / 3.0);
      vec3 rotated = plane * cos(turn) + (plane.brg - plane.gbr) * (sin(turn) / sqrt(3.0));
      float floorValue = min(rotated.r, min(rotated.g, rotated.b));
      float peak = max(rotated.r, max(rotated.g, rotated.b));
      rgb = vec3(low) + (rotated - floorValue) * (chroma / max(peak - floorValue, 0.00001));
    }
    float dist = max(abs(delta) - halfWidth, endDist);
    float gleam = pow(max(0.0, cos(2.0 * a - 6.28318531 * p_phase)), 8.0);
    if (p_layer < 0.5) {
      float edge = abs(delta) - halfWidth;
      float surround = halo(max(dist, 0.0), p_softness);
      if (EDGE <= 0.2) surround = fillw(max(edge - 0.23 * p_softness, endDist), p_width);
      return vec4(rgb * (0.67 + 0.23 * gleam), surround);
    }
    if (p_layer > 1.5) {
      float trace = abs(delta + halfWidth + p_spacing);
      float line = min(1.45 * p_spacing, p_width * (0.095 + p_polish * (0.11 + 0.16 * gleam)));
      return vec4(mix(rgb, c2, 0.24), stroke(trace, line) * fillw(endDist, p_width));
    }
    float shine = 1.0 - smoothstep(0.0, 0.28, abs(across - 0.24));
    rgb *= 0.83 + 0.17 * sin(3.14159265 * across) + p_polish * gleam * 0.36;
    rgb = mix(rgb, vec3(max(rgb.r, max(rgb.g, rgb.b))), p_polish * shine * (0.25 + 0.55 * gleam));
    return vec4(inked(rgb, dist * 2.5), fillw(dist, p_width));
  }`,
});
