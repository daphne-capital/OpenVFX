import { defineShape } from '../core/index.ts';

export const dealTable = defineShape({
  name: 'deal-table',
  about: 'A low, rounded table rail with an inlay and a felt or figured wood playing surface.',
  params: { wood: 0, depth: 0.58 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) - vec2(0.79, p_depth - 0.16);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16;
    float grain = uv.y * 35.0 + 1.8 * sin(uv.x * 4.0 + uv.y * 5.0 + PLAY * 6.28);
    grain += 2.3 * length((uv - vec2(0.34, -0.13)) * vec2(2.0, 6.0));
    float veins = sin(grain + 0.7 * sin(grain * 1.8));
    float joint = abs(fract(uv.y * 3.5 + 0.35) - 0.5);
    float field = 0.23 + 0.09 * uv.y + 0.06 * cos(uv.x * 3.0);
    field += p_wood * (0.14 * veins + 0.07 * sin(grain * 3.0) - 0.2 * fillw(joint - 0.025, 0.1));
    vec3 felt = mix(c1, c0, clamp(field, 0.0, 1.0)) * (0.67 + 0.24 * p_wood);
    vec3 rail = mix(c2, c0, 0.18 + uv.y * 0.14);
    vec3 col = mix(rail, felt, fillw(d + 0.085, 0.18));
    col = mix(col, c1, stroke(d + 0.083, 0.019) * 0.85);
    col = mix(col, c0, stroke(d + 0.021, 0.012) * 0.65);
    return vec4(inked(col, d), fillw(d, 0.24));
  }`,
});

export const dealWake = defineShape({
  name: 'deal-wake',
  about: 'A trailing exposure of the card with long torn streaks at the trailing edge.',
  params: { x: 0, y: 0, reach: 0.4, height: 0.3, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    if (p_height <= 0.0 || p_reach <= 0.0) return vec4(0.0);
    vec2 v = (uv - vec2(p_x, p_y)) / p_height;
    float phase = v.y * 16.0 + PLAY * 6.28;
    float tooth = sin(phase) * 0.08 + sin(phase * 2.4) * 0.04;
    float back = -v.x * p_height / max(0.001, p_reach);
    float span = 1.0 - 0.22 * back;
    float edge = max(abs(v.y) - span, max(-back, back - 0.86 - tooth));
    float streak = stroke(abs(v.y + 0.04) - 0.65, 0.075) + stroke(v.y - 0.39, 0.04);
    float mask = fillw(edge, 0.22);
    float opacity = sqrt(max(0.0, 1.0 - back)) * (0.78 + 0.2 * streak);
    if (p_flat > 0.5) {
      mask *= fillw(back - 0.46 - tooth - 0.42 * streak, 0.13);
      opacity = 1.0;
    }
    vec3 band = mix(c1, c0, clamp(1.0 - back, 0.0, 1.0));
    band = mix(band, c2, clamp(0.68 - back * 0.6, 0.0, 1.0));
    return vec4(mix(band, c2, min(streak, 1.0)), mask * opacity);
  }`,
});

export const dealtAce = defineShape({
  name: 'dealt-ace',
  about: 'A bevel-edged playing card with paired ace indices, diamond pips and a contact shadow.',
  params: { x: 0, y: 0, height: 0.3, turn: 0, pip: 0.4, shine: 0 },
  glsl: `float cardEdge(vec2 point) {
    vec2 q = abs(point) - vec2(0.61, 0.90);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.1;
  }
  vec4 shape(vec2 uv) {
    if (p_height <= 0.0) return vec4(0.0);
    vec2 loc = (uv - vec2(p_x, p_y)) / p_height;
    float a = p_turn + (PLAY - 0.5) * 0.14;
    vec2 v = rot2(a) * loc;
    float d = cardEdge(v);
    float shade = cardEdge(rot2(a) * (loc - vec2(0.045, -0.078)));
    float face = fillw(d, 0.24);
    float trim = stroke(d + 0.069, 0.032);
    vec2 corner = v.y < 0.0 ? -v : v;
    vec2 label = corner - vec2(-0.456, 0.69);
    float leg = max(abs(abs(label.x) + 0.4 * label.y - 0.055) - 0.026, abs(label.y) - 0.128);
    float bar = max(abs(label.x) - 0.067, abs(label.y + 0.037) - 0.021);
    float small = dot(abs(label + vec2(0.0, 0.255)), vec2(1.3, 1.0)) - 0.098;
    float pip = dot(abs(v), vec2(1.38, 1.0)) - p_pip;
    float symbols = min(min(leg, bar), min(small, pip));
    vec3 paper = mix(c0, c2, 0.075 * (1.0 - v.y));
    vec3 suit = mix(c1, c2, 0.32 * fillw(-v.x, 0.11) * fillw(pip, 0.13));
    vec3 paint = mix(paper, c2, trim);
    paint = mix(paint, suit, fillw(symbols, 0.12));
    paint = mix(paint, c0, 0.45 * stroke(v.x - 0.34 * v.y - p_shine, 0.13));
    paint = mix(c2 * 0.52, paint, fillw(d + max(0.036, 0.7 * PIXEL / p_height), 0.12));
    return vec4(mix(c2 * 0.45, inked(paint, d * 0.65), face), max(face, fillw(shade, 0.25)));
  }`,
});
