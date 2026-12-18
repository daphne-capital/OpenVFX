import { defineShape } from '../core/define.ts';

export const woodPolish = defineShape({
  name: 'wood-polish',
  about: 'Bent grain follows a knot through both the dull and buffed portions of a wipe.',
  params: { pass: 0, front: 0, band: 0.65, grain: 6, knot: 0.25, gloss: 0.8, phase: 1, eye: -0.2, quiet: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  vec2 q = abs(uv) - vec2(0.895, 0.815);
  float board = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.062;
  float drift = 0.065 * sin(3.7 * x + p_phase) + 0.026 * x;
  float dy = y - drift;
  float edge = abs(dy) - p_band;
  float lead = p_front - x - 0.09 * dy - 0.13 * dy * dy;
  float rubbed = max(edge + 0.019 * sin(x * 17.0 + y * 27.0), -lead);
  if (p_pass > 2.5) {
    // A folded cloth with a turned hem, two woven stripes and a soft scalloped leading edge.
    float h = dy / (p_band + 0.044);
    float s = lead + 0.028 * sin(5.0 * h);
    vec2 b = abs(vec2(s, h * 0.48)) - vec2(0.113, 0.395);
    float hem = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.073;
    float seam = abs(s - 0.09 + 0.012 * h);
    float stripes = max(stroke(seam, 0.033), stroke(seam - 0.046, 0.013));
    float fold = smoothstep(-0.018, 0.013, s + 0.055 + 0.048 * h);
    vec3 fabric = mix(c1, c0, 0.35 + fold * 0.57);
    fabric = mix(fabric, c2, stripes * 0.9);
    fabric *= 0.76 + 0.24 * smoothstep(0.0, 0.07, -hem);
    return vec4(inked(fabric, hem), fillw(max(hem, board), 0.13));
  }
  // Warp the grain around an oval pin knot. The same coordinates survive the wipe.
  vec2 v = vec2((x - p_eye) * 1.28, (dy - 0.105) * 0.88);
  float r = length(v) / p_knot;
  float ripple = vnoise(vec2(x * 3.7 + p_phase, y * 6.2)) - 0.5;
  float line = dy + 0.048 * sin(5.1 * x + y * 3.0) + 0.036 * ripple;
  line -= v.y * 1.56 * exp(-r * r * 0.63);
  float count = PIXEL > 0.0 ? p_grain * 0.68 : p_grain;
  float grain = line * count + 0.18 * sin(line * 9.2 + p_phase);
  float ring = r * count * p_knot + 0.09 * ripple;
  float eye = 1.0 - smoothstep(0.77, 1.06, r);
  float wave = mix(cos(6.283 * grain), cos(6.283 * ring), eye);
  float latewood = smoothstep(0.35, 0.97, wave);
  float fibre = vnoise(vec2(x * 6.8 + p_phase, line * 95.0));
  float value = 0.61 + 0.26 * fibre - 0.39 * latewood + 0.07 * sin(grain * 2.9);
  value *= 0.48 + 0.52 * smoothstep(0.12, 0.45, r);
  if (p_pass < 0.5) {
    vec3 base = mix(c0, c1, value * 0.64) * (0.34 + 0.26 * value + 0.07 * fibre);
    base *= 0.59 + 0.41 * smoothstep(0.0, 0.075, -board);
    return vec4(inked(base, board), fillw(board, 0.16));
  }
  float buff = max(board + 0.028, rubbed);
  if (p_pass < 1.5) {
    vec3 wood = mix(c0, c1, 0.82 * value);
    wood = mix(wood, c2, (0.1 + 0.48 * value * p_gloss) * (1.0 - 0.55 * latewood));
    wood *= (0.68 + 0.32 * p_gloss + 0.08 * fibre) * (0.64 + 0.42 * value);
    return vec4(wood, fillw(buff, 0.32));
  }
  // Grazing reflection picks up the raised lips of the growth rings first.
  float shine = lead - 0.36 - 0.15 * dy;
  float beam = 1.0 - smoothstep(0.02, 0.15 + 0.18 * p_gloss, abs(shine));
  float thread = PIXEL > 0.0 ? latewood * beam : smoothstep(0.38, 0.86, wave) * (1.0 - smoothstep(0.87, 1.0, wave));
  float glint = max(0.43 * beam, thread * (0.38 + 0.62 * beam));
  float reflection = glint * p_gloss * (1.0 - 0.45 * p_quiet);
  float mask = EDGE < 0.2 ? step(0.53 - 0.26 * p_gloss, beam * (0.72 + 0.28 * thread)) : reflection;
  return vec4(mix(c1, c0, 0.32 + 0.68 * beam), fillw(buff, 0.1) * mask);
}`,
});
