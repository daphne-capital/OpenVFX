import { defineShape } from '../core/define.ts';

/** One perspective projection for the jambs, the light on the boards and the distant room. */
export const lamplightCorridor = defineShape({
  name: 'lamplight-corridor',
  about: 'A pendant seen through a doorway, with a fan of light across jointed floorboards.',
  params: { part: 0, gap: 0.2, depth: 0.85, spread: 0.66, height: 0.65, boards: 6, opening: 1, phase: 0, lamp: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y - 0.065;
  float t = clamp(-y / p_depth, 0.0, 1.0);
  float halfSpan = mix(p_gap, p_spread, t);
  float x = abs(uv.x);
  float edge = x - halfSpan * p_opening;
  float floorEnd = -y - p_depth;
  float frame = max(x - p_gap, max(-y, y - p_height));
  if (p_part < 0.5) {
    // The return walls catch only a glancing reflection along their skirting and jambs.
    float trim = max(abs(x - halfSpan - 0.029) - (0.029 + 0.015*t), max(y - 0.018, floorEnd));
    float casing = max(max(x - p_gap - 0.055, max(-y - 0.01, y - p_height - 0.055)), -frame);
    float d = min(trim, casing);
    vec3 paint = mix(c0, c1, 0.22 + 0.66 * smoothstep(0.015, 0.045, x - halfSpan));
    return vec4(inked(paint, 2.8*d), fillw(d, 0.18));
  }
  // Close the source and its reflection together once the slit can no longer resolve.
  if (p_gap * p_opening < max(0.004, 0.5*PIXEL)) return vec4(c0, 0.0);
  if (p_part < 1.5) {
    float d = max(edge, max(y - 0.004, floorEnd));
    float grain = x / max(halfSpan, 0.001);
    float row = p_boards * (2.2*t / (1.0 + 1.2*t));
    float joint = abs(fract(row + 0.12) - 0.5);
    float seam = smoothstep(0.435, 0.48, joint);
    float streak = smoothstep(0.31, 0.39, grain);
    float shine = (1.0 - smoothstep(0.0, 0.5, grain)) * (0.5 + 0.5*cos(row*6.283 + p_phase));
    vec3 paint = mix(c0, c1, smoothstep(0.12, 1.0, 0.79*t + 0.27*grain));
    paint = mix(paint, c2, (0.32 + 0.43*shine) * (1.0 - t) + 0.12*shine);
    paint = mix(paint, c1, 0.65*seam + 0.055*streak);
    float a = fillw(d, 0.2) * (1.0 - EDGE * (0.16 + 0.69*t*t));
    return vec4(inked(paint, 3.5*d), max(a, EDGE*0.24*halo(max(d, 0.0), 0.065)));
  }
  float door = max(x - p_gap*p_opening, max(-y, y - p_height));
  vec2 bulb = vec2(uv.x, y - 0.63*p_height);
  if (p_part < 2.5) {
    float pool = length(bulb * vec2(1.7, 1.0));
    vec3 paint = mix(c0, c1, smoothstep(0.11, 0.52, pool));
    paint = mix(paint, c2, 0.68 * (1.0 - smoothstep(0.025, 0.25*p_lamp, pool)));
    return vec4(inked(paint, 3.0*door), max(fillw(door, 0.18), EDGE*0.32*halo(max(door, 0.0), 0.09)));
  }
  vec2 q = bulb / p_lamp;
  float wire = max(x - max(0.014, PIXEL*0.55), max(-bulb.y, y - p_height));
  float shade = max(abs(q.x) - 0.125 + 0.66*q.y, abs(q.y - 0.065) - 0.055);
  float glass = length(q * vec2(1.0, 0.84)) - 0.052;
  float d = max(door, min(wire, min(shade*p_lamp, glass*p_lamp)));
  vec3 paint = mix(c1, c0 * 0.44, smoothstep(0.008, 0.032, q.y));
  paint = mix(paint, c2, (1.0 - smoothstep(-0.008, 0.005, glass)) * (1.0 - smoothstep(0.0, 0.014, q.y)));
  return vec4(inked(paint, 2.2*d), fillw(d, 0.045));
}`,
});
