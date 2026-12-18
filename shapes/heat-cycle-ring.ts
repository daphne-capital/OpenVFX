import { defineShape } from '../core/define.ts';

// Measure a tick in its own radial frame. The seam between the first and last
// ticks sits at twelve o'clock so neither tick straddles the heat threshold.
export const heatTicks = defineShape({
  name: 'heat-cycle-ticks',
  about: 'Graduated blocks that lengthen and light up behind a moving heat front.',
  params: { count: 32, heat: 0.5, length: 0.19, weight: 0.62, flare: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float turn = fract(atan(uv.x, uv.y + 0.00001) / 6.2831853 + 1.0);
    float cell = turn * p_count;
    float tick = floor(cell);
    float hot = smoothstep(0.0, 1.0, p_heat * p_count - tick);
    float major = 1.0 - step(0.5, mod(tick, 4.0));
    float span = p_length * (0.52 + 0.36 * hot + 0.22 * major);
    float across = abs(fract(cell) - 0.5) * 6.2831853 * r / p_count;
    float halfW = max(PIXEL * 0.55, p_weight * 2.35 / p_count);
    vec2 box = vec2(across - halfW, abs(r - 0.64 - span * 0.5) - span * 0.5);
    float bevel = min(0.014, halfW * 0.45);
    float d = length(max(box + bevel, 0.0)) + min(max(box.x, box.y) + bevel, 0.0) - bevel;
    float tip = smoothstep(0.54, 0.98, (r - 0.64) / span);
    vec3 rgb = mix(c0, mix(c1, c2, tip * (0.55 + 0.45 * p_heat)), hot);
    float aura = EDGE * p_flare * hot * halo(max(0.0, d), min(1.6 / p_count, 0.036 + 0.03 * p_heat));
    return vec4(inked(rgb, d * 4.0), max(fillw(d, 0.08), aura));
  }`,
});

export const heatTrack = defineShape({
  name: 'heat-cycle-track',
  about: 'An inner scale with an illuminated arc and four index notches.',
  params: { heat: 0.5, width: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float turn = fract(atan(uv.x, uv.y + 0.00001) / 6.2831853 + 1.0);
    float activeArc = 1.0 - smoothstep(p_heat - 0.004, p_heat + 0.004, turn);
    float index = abs(fract(turn * 4.0 + 0.5) - 0.5);
    float w = p_width * (0.52 + 0.48 * activeArc);
    float d = max(abs(r - 0.56) - w * 0.5, (0.026 - index) * 0.88);
    vec3 rgb = mix(c0, c1, activeArc);
    return vec4(rgb, fillw(d, 0.04));
  }`,
});

export const heatWaves = defineShape({
  name: 'heat-cycle-waves',
  about: 'Three rising strokes of heat above a short glowing bar.',
  params: { heat: 0.5, bend: 0.06, phase: 0, width: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
    float lane = clamp(floor(uv.x / 0.45 + 0.5), -1.0, 1.0);
    float top = 0.31 + 0.3 * p_heat + 0.18 * (1.0 - abs(lane));
    float y = clamp(uv.y, -0.35, top);
    float x = lane * 0.45 + p_bend * sin(6.4 * y - p_phase + lane * 0.7 + PLAY * 6.2831853);
    float d = length(uv - vec2(x, y)) - p_width * (0.92 - 0.38 * y);
    float bar = length(vec2(max(abs(uv.x) - 0.59, 0.0), uv.y + 0.65)) - p_width * 0.86;
    vec3 rgb = mix(c0, c1, smoothstep(-0.35, top, y));
    if (bar < d) rgb = c2;
    d = min(d, bar);
    float glow = EDGE * (0.22 + 0.45 * p_heat) * halo(max(d, 0.0), 0.18);
    return vec4(inked(rgb, d * 1.7), max(fillw(d, 0.14), glow));
  }`,
});
