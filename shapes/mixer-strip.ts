import { defineShape } from '../core/define.ts';

// One shared strip coordinate system keeps the meter wells and moving lights aligned.
export const mixerStrip = defineShape({
  name: 'mixer-strip',
  about: 'A bank of fader strips with rotary trims, segmented level lamps and a solo key.',
  params: { layer: 0, count: 5, solo: 2, seed: 0, fade: 0, idle: 0.22, cap: 1, time: 0, swing: 1 },
  glsl: `float panelBox(vec2 pt, vec2 halfSize, float radius) {
  vec2 d = abs(pt) - halfSize + radius;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - radius;
}
vec4 shape(vec2 uv) {
  float lane = (uv.x / 0.96 + 1.0) * 0.5 * p_count;
  float i = clamp(floor(lane), 0.0, p_count - 1.0);
  vec2 q = vec2((lane - i - 0.5) * 0.55, uv.y);
  float dist = abs(i - p_solo);
  float live = 1.0 - step(0.5, dist);
  float dim = (1.0 - live) * smoothstep(0.045 * dist, 0.76 + 0.045 * dist, p_fade);
  float power = mix(1.0, p_idle, dim);
  float phase = p_seed + i * 4.24;
  float height = 0.31 * sin(phase) - 0.035;
  float edge = panelBox(q, vec2(0.253, 0.89), 0.058);
  vec2 knob = q - vec2(0.0, 0.665);
  vec2 fader = q - vec2(-0.064, height);
  vec2 key = q - vec2(0.0, -0.71);
  float slot = panelBox(q - vec2(-0.064, -0.032), vec2(0.026, 0.502), 0.021);
  float lamp = panelBox(key, vec2(0.163, 0.069), 0.032);
  float wells = panelBox(q - vec2(0.144, -0.032), vec2(0.054, 0.516), 0.024);
  if (p_layer < 0.5) {
    float inset = fillw(edge + 0.018, 0.12);
    float selected = live * smoothstep(0.0, 0.6, p_fade);
    float trimBand = smoothstep(0.54, 0.57, abs(q.y));
    vec3 plate = mix(c0, c1, 0.32 + 0.68 * selected);
    plate = mix(plate, c2, trimBand * 0.92);
    vec3 face = mix(c1, plate * (0.86 + 0.12 * q.y), inset);
    float ticks = max(abs(fract((q.y + 0.032) * 9.0 + 0.5) - 0.5) / 9.0 - 0.009,
                      panelBox(q - vec2(-0.165, -0.032), vec2(0.037, 0.463), 0.002));
    face = mix(face, c2 * 0.68, fillw(ticks, 0.034));
    float hollow = min(min(slot, lamp - 0.016), min(wells, length(knob) - 0.139));
    face = mix(face, c0 * 0.085, fillw(hollow, 0.08));
    return vec4(inked(face * (0.4 + 0.6 * power), edge * 3.0), fillw(edge, 0.16));
  }
  if (p_layer < 1.5) {
    float cap = panelBox(fader, vec2(0.121, 0.074) * p_cap, 0.021);
    float dial = length(knob) - 0.111;
    float angle = sin(phase + 1.7) * 1.65;
    vec2 hand = rot2(angle) * knob;
    float notch = panelBox(hand - vec2(0.0, 0.063), vec2(0.023, 0.053), 0.009);
    vec3 trim = mix(c0 * 0.38, c2, stroke(dial + 0.013, 0.026));
    trim = mix(trim, c1, fillw(notch, 0.035));
    vec3 head = mix(c2, c0, smoothstep(-0.04, 0.045, fader.y));
    head = mix(head, c1, fillw(abs(fader.y) - 0.021 * p_cap, 0.04));
    head *= 0.25 + 0.75 * fillw(cap + 0.013, 0.04);
    return vec4((q.y > 0.49 ? trim : head) * power, fillw(min(cap, dial), 0.09));
  }
  if (p_layer < 2.5) {
    float row = floor((q.y + 0.53) * 10.0);
    vec2 segment = q - vec2(0.144, row * 0.1 - 0.48);
    float peak = 6.8 + sin(phase) + p_swing * (1.45 * sin(p_time + phase) + 0.72 * cos(phase - 1.8 * p_time));
    float level = peak * (1.0 - dim);
    float led = panelBox(segment, vec2(0.038, 0.036), 0.009);
    float on = step(0.0, row) * step(row, 9.0) * smoothstep(row, row + 0.65, level);
    vec3 meter = mix(c0, c1, step(6.0, row));
    meter = mix(meter, c2, step(8.0, row));
    float bar = fillw(led, 0.045) * step(0.01, on);
    float button = fillw(lamp, 0.085);
    vec3 keyColor = mix(c1, c2, live * smoothstep(0.0, 0.35, p_fade));
    return vec4(mix(meter * on, keyColor, button) * power, max(bar, button));
  }
  float lock = smoothstep(0.0, 0.42, p_fade);
  float rim = abs(edge + 0.021) - 0.022 * lock;
  float slit = panelBox(key, vec2(0.08, 0.016), 0.012);
  float cue = min(rim, slit);
  return vec4(mix(c0, c1, step(q.y, -0.58)), fillw(cue, 0.055) * live * step(0.001, lock));
}`,
});
