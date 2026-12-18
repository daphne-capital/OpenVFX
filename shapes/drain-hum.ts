import { defineShape } from '../core/define.ts';

// The slots actually pierce the plate, so the light down the shaft is a separate part.
export const drainPlate = defineShape({
  name: 'drain-plate',
  about: 'Recessed slotted strainer with a rolled rim and four slotted screws.',
  params: { slots: 5, tilt: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_tilt) * uv;
  float r = length(uv);
  float stepX = 1.30 / p_slots;
  float col = clamp(floor(q.x / stepX + 0.5), -floor(p_slots * 0.5), floor(p_slots * 0.5));
  float x = col * stepX;
  float h = sqrt(max(0.0, 0.63 * 0.63 - x * x)) - stepX * 0.25;
  vec2 slot = vec2(q.x - x, q.y - clamp(q.y, -h, h));
  float cut = length(slot) - stepX * 0.29;
  float d = max(r - 0.94, -cut);
  float sun = dot(uv, vec2(-0.56, 0.78));
  vec3 metal = mix(c1, c0, 0.50 + 0.44 * sun);
  metal = mix(metal, c1 * 0.22, fillw(cut - 0.042, 0.06));
  metal = mix(metal, c2, fillw(cut - 0.029, 0.04) * smoothstep(-0.04, 0.04, -slot.y));
  metal = mix(metal, c1 * 0.38, stroke(r - 0.712, 0.035));
  metal = mix(metal, mix(c0, c2, 0.5 + 0.5 * sun), stroke(r - 0.865, 0.105));
  metal = mix(metal, c1 * 0.52, smoothstep(0.88, 0.94, r));
  vec2 screw = abs(q) - vec2(0.568);
  float cap = length(screw);
  metal = mix(metal, c1 * 0.32, fillw(cap - 0.076, 0.08));
  metal = mix(metal, c2, fillw(cap - 0.054, 0.05) * smoothstep(0.01, 0.027, abs(screw.x + screw.y)));
  return vec4(inked(metal, d), fillw(d, 0.16));
}`,
});

export const drainVoice = defineShape({
  name: 'drain-voice',
  about: 'A resonant wavefront with paired crests and tapered breaks on its shoulders.',
  params: { width: 0.07, tremor: 0.03, phase: 0, span: 0.9 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.0001);
  float wobble = sin(6.0 * a + p_phase) * 0.65 + sin(10.0 * a - p_phase) * 0.35;
  float d = r - 0.80 - p_tremor * wobble;
  float side = abs(cos(a + 0.16 * sin(p_phase)));
  float arc = smoothstep(p_span - 0.24, p_span, side);
  float w = p_width * (1.0 - arc) * (1.0 + 0.28 * wobble);
  float edge = abs(d) - w * 0.5;
  float body = fillw(edge, 0.09) * smoothstep(0.0, 0.015, w);
  vec3 tone = mix(c0, c1, 0.5 + 0.5 * sin(a * 2.0 + p_phase));
  tone = mix(tone, c2, 0.5 * smoothstep(0.2, 1.0, wobble));
  return vec4(tone, body);
}`,
});
