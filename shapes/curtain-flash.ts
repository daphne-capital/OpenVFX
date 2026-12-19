import { defineShape } from '../core/define.ts';

// Use the same cloth coordinates for all three passes so the light is interrupted by the same pleats.
export const flashDrapery = defineShape({
  name: 'curtain-flash',
  about: 'Drawn-back side drapes, a pleated gauze and the light striking it from behind a figure.',
  params: { layer: 0, pleats: 11, opening: 0.61, figure: 0.94, rim: 0.047, spill: 0.24, phase: 0, offset: 0, power: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float fold = (uv.x + 0.018 * sin(4.0 * y + p_phase) * (0.8 - y)) * 3.14159 * p_pleats + p_phase;
  float ridge = 0.5 + 0.5 * cos(fold + 0.42 * sin(fold));
  float hem = -0.87 + 0.044 * ridge + 0.038 * cos(7.0 * uv.x);
  float body = max(max(x - 0.927, y - 0.9), hem - y);
  float gather = max(0.0, y + 0.27);
  float edge = p_opening - 0.44 * gather * gather - 0.33 * max(0.0, -y - 0.27);
  float swag = 0.55 + 0.18 * pow(abs(2.0 * x - 0.88), 2.0);
  float stage = max(x - edge, y - swag);
  vec2 q = (uv - vec2(p_offset, -0.02)) / p_figure;
  vec2 face = q - vec2(0.034 * cos(p_phase), 0.208);
  face.x += 0.15 * sin(p_phase) * face.y;
  float head = (length(face * vec2(1.18 + 0.88 * max(0.0, -face.y), 1.0)) - 0.206) * 0.9;
  float neck = max(abs(q.x) - 0.09, q.y - 0.12);
  float shoulders = (length(vec2(q.x, max(0.0, q.y + 0.36 + q.x * p_offset) * 1.46)) - 0.36) * 0.78;
  float collar = min(neck, shoulders) - 0.035 * pow(max(0.0, 1.0 - abs(neck - shoulders) / 0.14), 2.0);
  float d = (min(head, collar) - 0.012 * pow(max(0.0, 1.0 - abs(head - collar) / 0.048), 2.0)) * p_figure;
  float hot = p_power;
  float reveal = 1.0 - smoothstep(0.42, 0.81, -y);
  float through = (0.53 + 0.47 * ridge) * reveal;
  if (p_layer < 0.5) {
    vec3 cloth = mix(c0, c1, ridge * ridge * 0.32) * (0.31 + 0.32 * ridge);
    cloth *= 1.0 - 0.53 * fillw(d, 0.25) * hot * reveal;
    float side = (x - edge) / max(0.1, 0.94 - edge);
    float flute = 0.5 + 0.5 * cos(side * 19.0 + 1.5 * y);
    vec3 satin = mix(c1, c2, 0.68 * flute * flute);
    vec3 wing = mix(c0, satin, 0.76 * flute) * (0.36 + 0.43 * flute);
    float sash = abs(y + 0.27 - 0.1 * (x - edge)) - 0.033;
    wing = mix(wing, c2, fillw(sash, 0.1));
    wing = mix(wing, c2, stroke(x - edge, 0.028));
    cloth = mix(cloth, wing, fillw(edge - x, 0.25));
    float drape = (y - swag) / max(0.07, 0.93 - swag);
    float loopFold = 0.5 + 0.5 * sin(13.0 * drape);
    vec3 valance = mix(c0, mix(c1, c2, loopFold * 0.58), 0.7 * loopFold) * (0.36 + 0.49 * loopFold);
    valance = mix(valance, c2, stroke(y - swag - 0.023, 0.043));
    cloth = mix(cloth, valance, fillw(swag - y, 0.22));
    return vec4(inked(cloth, body), fillw(body, 0.26));
  }
  float mask = fillw(max(stage, body), 0.14);
  if (p_layer < 1.5) {
    float reach = p_spill * (0.28 + 0.72 * hot);
    float arc = halo(abs(d), reach) * through;
    vec3 light = mix(c1, c0, ridge * 0.88 + 0.1) * (0.18 + 0.82 * hot);
    if (EDGE < 0.2) {
      float band = min(0.12, reach * 0.47) * (0.65 + 0.35 * through) * reveal;
      arc = fillw(max(d - band, -d - band * 0.35), 0.08) * step(0.12, reveal);
    }
    return vec4(light, mask * arc);
  }
  float line = max(PIXEL, p_rim * (0.35 + 1.05 * hot) * through);
  vec3 thread = mix(c1, c2, 0.46) * 1.5;
  vec3 rim = mix(c2 * 0.38, mix(thread, c0, 0.55 * through) * (1.0 + hot), 0.18 + 0.82 * hot);
  float trace = stroke(d, line) * fillw(-y - 0.45 - 0.28 * hot, 0.1);
  return vec4(rim, mask * trace);
}`,
});
