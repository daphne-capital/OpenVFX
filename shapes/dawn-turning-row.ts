import { defineShape } from '../core/define.ts';

export const dawnRow = defineShape({
  name: 'dawn-turning-row',
  about: 'A rising disc casts a fan of grazing light across a bowed line of yawing mirrors.',
  params: { layer: 0, count: 6, bend: 0.25, height: 0.22, sun: 0.22, offset: 0, open: 1, turn: 1.17, breadth: 0.32, front: 0, rise: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float gate = p_open;
  if (gate < 0.001) return vec4(0.0);
  vec2 solar = vec2(p_offset, 0.29 + 0.9 * p_sun * gate * p_rise);
  vec2 sky = uv - solar;
  float flatness = 1.0 - smoothstep(0.12, 0.35, EDGE);
  if (p_layer < 0.5) {
    // Project the moving footprint back to the same point on the low sun.
    float t = clamp(-sky.y / (solar.y + 0.38), 0.0, 1.0);
    float beam = sky.x - (clamp(p_front, -0.75, 0.75) - solar.x) * t;
    float pass = 1.0 - smoothstep(0.77, 1.05, abs(p_front));
    if (pass < 0.01) return vec4(0.0);
    float width = (0.055 + min(p_breadth, 0.87 - abs(p_front) * 0.8) * t) * gate * pass;
    float band = abs(beam) / max(width, 0.001);
    float d = max(max(sky.y, -0.42 - uv.y), abs(beam) - width);
    float shafts = min(abs(band - 0.72) - 0.065, band - 0.38);
    float a = mix((1.0 - smoothstep(0.0, 1.0, band)) * 0.53 + 0.18 * fillw(shafts, 0.2), fillw(shafts, 0.1), flatness);
    return vec4(mix(c0, c1, t), fillw(d, 0.12) * a * (1.0 - smoothstep(0.62, 1.0, t)));
  }
  if (p_layer < 1.5) {
    float radius = p_sun * gate;
    float edge = length(sky) - radius;
    float line = 0.29 - uv.y;
    float d = max(edge, line);
    float haze = halo(max(0.0, edge), 0.16 * gate) * 0.42 * EDGE;
    vec3 sun = mix(c1, c0, smoothstep(-0.22, 0.01, sky.y));
    sun = mix(sun, c2, smoothstep(-0.02, 0.26, sky.y));
    float horizon = max(abs(uv.y - 0.286) - 0.012 * gate, abs(sky.x) - 0.58 * gate);
    return vec4(inked(sun, d * 4.0), max(max(fillw(d, 0.25), haze), fillw(horizon, 0.03)));
  }
  // The nearest pivot owns this cell. Project its face with cos(yaw), and
  // shear its top and bottom edges in opposite directions as it turns.
  float pitch = 1.76 / p_count;
  float index = clamp(floor((uv.x + 0.88) / pitch), 0.0, p_count - 1.0);
  float x = (index + 0.5) * pitch - 0.88;
  float y = -0.32 + p_bend * (x * x * 1.55 - 0.32);
  float lag = p_front - x;
  float yaw = p_turn * (1.0 - 1.34 * smoothstep(-0.4, 0.18, lag));
  float reach = 0.44 * pitch * cos(yaw) * gate;
  float tall = p_height * (1.0 - 0.18 * x * x) * gate;
  vec2 q = uv - vec2(x, y);
  float slope = 0.32 * sin(yaw) + 0.22 * x;
  q.y -= q.x * slope;
  vec2 box = abs(q) - vec2(reach, tall);
  float face = max(box.x, box.y);
  float lit = 1.0 - smoothstep(0.0, p_breadth, abs(lag));
  if (p_layer < 2.5) {
    float leg = max(abs(q.x) - 0.024 * gate, abs(q.y + tall + 0.077 * gate) - 0.085 * gate);
    float foot = max(abs(q.x) - 0.29 * pitch * gate, abs(q.y + tall + 0.16 * gate) - 0.023 * gate);
    float d = min(face, min(leg, foot));
    float facing = smoothstep(-0.38, 0.26, lag);
    vec3 panel = mix(c0, c1, 0.16 + 0.49 * facing + 0.14 * q.y / max(0.001, tall));
    float stripe = abs(q.x - 0.33 * q.y + 0.03 * sin(yaw)) - reach * 0.18;
    panel = mix(panel, c2, fillw(stripe, 0.08) * 0.62);
    panel = mix(panel, c0, fillw(min(abs(q.x), abs(q.y)) - 0.009 * gate, 0.025) * 0.86);
    panel = mix(panel, c1, fillw(abs(face + 0.016 * gate) - 0.011 * gate, 0.03));
    vec3 stand = mix(c0, c1, 0.38);
    return vec4(inked(mix(stand, panel, fillw(face, 0.05)), d * 5.0), fillw(d, 0.1));
  }
  if (p_layer < 3.5) {
    float lane = q.x - 0.29 * q.y - 1.45 * reach * lag / p_breadth;
    float cut = abs(lane) - 1.26 * reach * lit;
    float d = max(face + 0.009 * gate, cut);
    vec3 sheen = mix(c1, c0, smoothstep(-tall, tall, q.y));
    sheen = mix(sheen, c2, 1.0 - smoothstep(0.0, 0.46 * reach, abs(lane)));
    return vec4(sheen, fillw(d, 0.08) * smoothstep(0.01, 0.12, lit));
  }
  vec2 tip = q - vec2(-0.49 * reach, tall);
  float r = gate * lit * min(0.12, pitch * 0.37);
  float star = sqrt(abs(tip.x)) + sqrt(abs(tip.y) * 0.74);
  float shine = fillw(star * star - r, 0.1);
  float light = halo(length(tip), max(0.001, 1.35 * r)) * EDGE;
  return vec4(mix(c0, c1, smoothstep(0.0, 0.12, length(tip))), max(shine, light) * smoothstep(0.01, 0.1, lit));
}`,
});
