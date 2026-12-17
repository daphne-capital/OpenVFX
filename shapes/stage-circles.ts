import { defineShape } from '../core/define.ts';

/** A low round riser with light reflecting across the floorboards. */
export const stageDeck = defineShape({
  name: 'stage-deck',
  about: 'Bevelled stage with floor seams and a moving reflection across the grain.',
  params: { shine: 0.5, sweep: 0, depth: 0.12, seams: 0.75 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 q = vec2(uv.x, uv.y + clamp(-uv.y, 0.0, p_depth));
  float edge = length(q) - 0.81;
  float seam = abs(fract(uv.x * 4.5 + 0.5) - 0.5) / 4.5;
  float grain = vnoise(vec2(uv.x * 6.0, uv.y * 90.0));
  float reflection = halo(abs(uv.x + uv.y * 0.35 - p_sweep), 0.38);
  vec3 floorColor = mix(c0, c1, smoothstep(0.33, 0.55, r));
  floorColor = mix(floorColor, c2, smoothstep(0.62, 0.73, r));
  floorColor *= 0.36 + 0.16 * grain + p_shine * reflection * 0.45;
  floorColor *= 1.0 - 0.75 * p_seams * stroke(seam, 0.018);
  vec3 skirt = mix(c1, c0, abs(uv.x)) * (0.24 + 0.25 * reflection);
  vec3 body = mix(skirt, floorColor, fillw(r - 0.80, 0.1));
  body = mix(body, c2, 0.78 * stroke(r - 0.795, 0.022));
  return vec4(inked(body, edge * 3.0), fillw(edge, 0.12));
}`,
});

export const stageLamps = defineShape({
  name: 'stage-lamps',
  about: 'Footlights set into the curved front of a stage.',
  params: { depth: 0.12, count: 11, chase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.5 * p_depth);
  float angle = atan(q.x, -q.y + 0.00001);
  float n = floor(angle * p_count / 2.2 + 0.5);
  float a = n * 2.2 / p_count;
  float d = length(q - 0.81 * vec2(sin(a), -cos(a)));
  float shine = 0.5 + 0.5 * cos(a * 6.0 + p_chase);
  float bulb = p_depth * (0.2 + 0.11 * shine);
  float mask = 1.0 - step(p_count * 0.5, abs(n));
  float light = max(fillw(d - bulb, bulb), EDGE * halo(d, 2.2 * bulb));
  return vec4(mix(c0, c1, shine), light * mask);
}`,
});

export const stageWave = defineShape({
  name: 'stage-wave',
  about: 'Projected circle with a hot rim, a coloured wake and travelling glints.',
  params: { reach: 0.6, band: 0.07, angle: 0, arc: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_reach;
  float w = max(p_band, 1.1 * PIXEL);
  float beam = dot(uv / max(r, 0.001), vec2(cos(p_angle), sin(p_angle)));
  float cut = (cos(p_arc * 3.141593) - beam) * r;
  float band = max(abs(d) - w * 0.5, cut - 0.005);
  float rim = fillw(band, w);
  float tail = halo(max(band, 0.0), w * (d < 0.0 ? 1.6 : 0.7));
  float hot = max(smoothstep(0.92, 1.0, abs(beam)), 0.68 * smoothstep(-0.1, 0.42, d / w));
  vec3 col = mix(c0, c1, smoothstep(-0.54, 0.02, d / w));
  return vec4(mix(col, c2, hot * rim), max(rim, EDGE * tail * 0.62));
}`,
});
