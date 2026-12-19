import { defineShape } from '../core/define.ts';

export const clayPass = defineShape({
  name: 'clay-smoothing-band',
  about: 'A wheel-thrown clay round with cut grooves, a travelling slip crest and its broken wet reflection.',
  params: { layer: 0, depth: 0.74, ridges: 7, band: 0.115, front: 0, angle: 0, phase: 0, pressure: 0.82, print: 0, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float lift = 0.15 * (1.15 - p_depth);
  vec2 q = vec2(uv.x, (uv.y - lift) / p_depth);
  float r = length(q);
  vec2 spin = rot2(p_angle) * q;
  vec2 dir = spin / max(0.01, r);
  float uneven = 0.014 * sin(7.0 * spin.x + p_phase) * cos(9.0 * spin.y) + 0.006 * sin(18.0 * spin.y + p_phase);
  float face = r - 0.855 + uneven;
  float ahead = r - p_front + (0.035 * dir.y + uneven) * (1.0 - p_print);
  float light = clamp(0.54 - 0.39 * q.x + 0.34 * q.y, 0.0, 1.0);
  if (p_layer < 0.5) {
    vec2 body = vec2(uv.x, max(0.0, abs(uv.y) - lift) / p_depth);
    float side = length(body) - 0.855 + uneven;
    float grain = vnoise(spin * 35.0 + p_phase) - 0.5;
    float gloss = 1.0 - smoothstep(-0.08, 0.04, ahead);
    vec3 base = mix(c1, c0, 0.36 + 0.64 * light);
    base = mix(base, c2, 0.1 + 0.27 * light * gloss + 0.13 * grain);
    base *= 0.86 + 0.13 * light + 0.08 * grain;
    float lip = 1.0 - smoothstep(0.0, 0.041, abs(face + 0.033));
    base = mix(base, c2, lip * (0.28 + 0.48 * light));
    vec3 wall = mix(c1, c0, 0.19 + 0.23 * light + 0.07 * sin(120.0 * side)) * (0.48 + 0.38 * light);
    vec3 clay = mix(wall, base, fillw(face, 0.15));
    return vec4(inked(clay, side * 1.7), fillw(side, 0.22));
  }
  if (p_layer < 1.5) {
    // A fingertip has a tilted core and a family of ridges that turn back towards the wrist.
    vec2 tip = rot2(p_lean + 0.24) * q;
    tip.x += 0.28 * tip.y * tip.y + 0.04 * sin(5.0 * tip.y + p_phase);
    float oval = length(tip * vec2(1.34, 1.0));
    vec2 loopPoint = vec2(tip.x + 0.055, (tip.y - 0.14) * 0.83);
    loopPoint.y -= clamp(loopPoint.y, -0.39, 0.0);
    float loops = length(loopPoint) + 0.03 * sin(6.0 * tip.x + tip.y * 4.0);
    float wheel = r + uneven * 1.25 + 0.012 * dir.x;
    float field = mix(wheel, loops, p_print);
    float spacing = max(mix(0.81, 0.61, p_print) / p_ridges, min(0.225, 3.3 * PIXEL / p_depth));
    float profile = fract(field / spacing + 0.15) - 0.5;
    float edge = mix(face + 0.07, oval - 0.69, p_print);
    float contact = mix(ahead, r * 1.26 - p_front, p_print);
    float relief = smoothstep(-0.035, 0.075 + p_print * 0.095, contact) * p_pressure;
    // Short ridge endings and a hooked return break up otherwise continuous loops.
    float nick = min(length(tip - vec2(-0.25, 0.22)), length(tip - vec2(0.16, -0.15)));
    nick = min(nick, length(tip - vec2(0.03, 0.42)));
    relief *= mix(1.0, smoothstep(0.025, 0.065, nick), p_print);
    float cut = abs(profile) - 0.39 * relief;
    float d = max(max(edge, 0.022 - field), max(cut * spacing, 0.001 - relief));
    vec3 shade = mix(c0 * 0.46, c1, 0.27 + light * 0.32);
    vec3 ridge = mix(shade, mix(c1, c2, 0.73), smoothstep(-0.04, 0.2, profile));
    return vec4(ridge, fillw(d, 0.025) * smoothstep(0.0, 0.15, relief));
  }
  float arc = 0.5 + 0.5 * dir.x;
  float width = p_band * (0.61 + 0.39 * arc);
  float strip = max(face + 0.022, abs(ahead) - width);
  if (p_layer < 2.5) {
    float roll = smoothstep(-width, width, ahead);
    vec3 wet = mix(c1, c0, 0.22 + 0.68 * arc);
    wet = mix(wet, c2 * 0.53, smoothstep(0.63, 0.96, roll));
    return vec4(wet, fillw(strip, 0.07));
  }
  float gleam = max(abs(ahead + 0.17 * width) - max(width * 0.2, 0.61 * PIXEL / p_depth), 0.58 - arc);
  float second = max(abs(ahead - width * 0.28) - width * 0.09, 0.89 - arc);
  float d = max(strip, min(gleam, second));
  return vec4(mix(c1, c0, arc * arc), fillw(d, 0.035));
}`,
});
