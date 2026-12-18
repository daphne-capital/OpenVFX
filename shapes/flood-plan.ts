import { defineShape } from '../core/index.ts';

export const floodPlan = defineShape({
  name: 'flood-plan',
  about: 'Sectioned plan with paired chambers, a travelling waterline and a graduated depth scale.',
  params: { layer: 0, bays: 3, wall: 0.024, offset: 0.15, wave: 0.03, progress: 0, lag: 0.2 },
  glsl: `
float planBox(vec2 p, vec2 halfSize) {
  vec2 q = abs(p) - halfSize;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 coord) {
  // Leave a border around the gauge for soft strokes and coarse art pixels.
  vec2 uv = coord * 1.12;
  float pitch = 1.68 / p_bays;
  float bay = clamp(floor((uv.x + 0.9) / pitch), 0.0, p_bays - 1.0);
  float x = uv.x + 0.9 - (bay + 0.5) * pitch;
  float divider = p_offset * cos(3.141593 * bay) + 0.04 * sin(PLAY * 6.283185 + bay);
  float upper = step(divider, uv.y);
  float bottom = mix(-0.69, divider, upper);
  float top = mix(divider, 0.69, upper);
  float h = (top - bottom) * 0.5;
  vec2 local = vec2(x, uv.y - (bottom + h));
  vec2 radius = vec2(0.5 * pitch, h) - 0.049;
  float room = planBox(local, radius - 0.043) - 0.043;
  float line = max(p_wall, PIXEL * 1.12);
  float sweep = bay / (p_bays - 1.0);
  float level = mix(-0.77, 0.77, clamp((p_progress - sweep * p_lag) / (1.0 - p_lag), 0.0, 1.0));
  float phase = uv.x * 17.0 - U * 14.0 + PLAY * 6.283185;
  float front = uv.y - level - p_wave * (sin(phase) + 0.32 * sin(phase * 2.0));
  if (p_layer < 0.5) {
    float bridge = planBox(vec2(x, uv.y - divider), vec2(0.058, 0.053));
    float link = planBox(vec2(abs(x) - pitch * 0.5, abs(uv.y) - 0.4), vec2(0.053, 0.036));
    link = max(link, abs(uv.x + 0.06) - 0.78);
    float wall = abs(room) - line * 0.5;
    float connectors = min(bridge, link);
    float coverage = max(stroke(room, line), fillw(connectors, 0.08));
    return vec4(mix(c0, c1, step(wall, connectors)), coverage);
  }
  if (p_layer < 1.5) {
    float water = max(room + p_wall * 0.82, front);
    float deep = smoothstep(-0.035, 0.035, -front - 0.32 + 0.04 * sin(phase * 0.6));
    vec3 paint = mix(c0, c1, 0.6 * deep + 0.25 * (1.0 - upper));
    paint = mix(paint, c2, 1.0 - smoothstep(0.028, 0.046, abs(front)));
    return vec4(inked(paint, water * 3.0), fillw(water, 0.12));
  }
  float tick = clamp(floor(uv.y / 0.108 + 0.5), -6.0, 6.0);
  float lengthX = mix(0.032, 0.064, step(0.5, cos(tick * 3.141593)));
  float ruler = planBox(vec2(uv.x - 0.96 + lengthX, uv.y - tick * 0.108), vec2(lengthX, line * 0.56));
  float needle = planBox(uv - vec2(0.89, 1.28 * p_progress - 0.64), vec2(0.08, 0.026)) - 0.008;
  float portRadius = min(radius.x, radius.y) * 0.41;
  float port = abs(length(local) - portRadius) - line * 0.58;
  float dotMark = length(local) - max(p_wall, PIXEL * 0.62);
  float marker = portRadius < 1.8 * PIXEL ? dotMark : min(port, dotMark);
  float d = min(marker, min(needle, ruler));
  vec3 detail = mix(c0, c1, step(front, 0.0));
  return vec4(mix(detail, c2, step(needle, d)), fillw(d, 0.065));
}`,
});
