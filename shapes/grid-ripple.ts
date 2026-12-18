import { defineShape } from '../core/define.ts';

/** The wires, tile centres and continuous wave use a common lattice and clock. */
export const gridRipple = defineShape({
  name: 'grid-ripple',
  about: 'A circular pulse crossing a square lattice, sampled at each tile centre.',
  params: { layer: 0, cells: 13, front: 0.5, breadth: 0.21, pad: 0.7, wire: 0.08, echo: 0.38, salt: 0, strength: 1 },
  thin: 'strength',
  glsl: `vec4 shape(vec2 uv) {
  float pitch = 1.84 / p_cells;
  vec2 cell = floor(uv / pitch + 0.5);
  vec2 local = abs(uv - cell * pitch);
  float r = length(uv);
  float edge = max(abs(uv.x), abs(uv.y));
  float lag = p_front - r;
  float mask = 1.0 - smoothstep(0.92, 0.92 + 0.12 * pitch, edge);
  float crest = 1.0 - smoothstep(0.0, p_breadth, abs(lag));
  if (p_layer < 0.5) {
    float live = smoothstep(-0.91, -0.12, lag) * (1.0 - smoothstep(0.27, 0.69, lag));
    vec2 off = abs(local - 0.5 * pitch);
    float d = min(off.x, off.y);
    float line = stroke(d, pitch * p_wire * (1.14 + 0.86 * crest) * p_strength);
    float joint = fillw(max(off.x, off.y) - pitch * (0.09 + 0.07 * crest) * p_strength, 0.1 * pitch);
    float a = max(line, joint) * mask * live;
    return vec4(mix(c0, c1, crest), EDGE > 0.2 ? a * (0.76 + 0.24 * crest) : step(0.5, a));
  }
  if (p_layer < 1.5) {
    float t = p_front - length(cell * pitch);
    float power = 1.0 - smoothstep(0.0, p_breadth, abs(t - 0.04));
    float wake = p_echo * (1.0 - smoothstep(0.0, 0.15, abs(t - 0.41)));
    float hot = max(power, wake);
    float sampleSize = mix(0.79, 1.0, hash21(cell + vec2(p_salt, 3.7)));
    float side = 0.5 * pitch * p_pad * sqrt(hot) * sampleSize * p_strength;
    float d = max(max(local.x, local.y), 0.59 * (local.x + local.y)) - side;
    float a = fillw(d, pitch * 0.22) * step(0.01, hot) * mask;
    vec3 rgb = mix(c1, c0, smoothstep(0.08, 0.92, power));
    rgb = mix(rgb, c2, 0.67 * smoothstep(0.82, 1.0, power));
    return vec4(inked(rgb, d * 8.0), a);
  }
  float ridge = abs(lag);
  float width = p_breadth * 0.15 * p_strength;
  float band = stroke(ridge, width);
  float shine = EDGE * 0.72 * halo(ridge, p_breadth * 0.57);
  float trace = stroke(abs(lag - 0.41), width * 0.62) * p_echo;
  float a = max(max(band, shine), trace) * mask;
  vec3 rgb = mix(c1, c0, crest);
  return vec4(mix(rgb, c2, band), EDGE > 0.2 ? a : step(0.32, a));
}`,
});
