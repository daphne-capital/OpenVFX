// Radar shapes for weather displays: the range grid, the turning arm with its wake, and the rain cells the arm lights.
// Widths and sizes are fractions of the quad's half-size, so a quad that shrinks (a close) shrinks them with it.
// The arm turns clockwise, `turn` whole turns over the layer's life, so a looping layer closes exactly.
import { defineShape } from '../core/define.ts';

/** Range rings, cross-hairs and a rim. */
export const radarGrid = defineShape({
  name: 'radar-grid',
  about: 'Concentric range rings, cross-hairs and a rim: c0 the rings and cross-hairs, c1 the rim. `rings` counts the rim as one.',
  params: { radius: 0.92, rings: 3, rim: 1, line: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float w = max(p_line * 0.5 , 0.75 * PIXEL);
  float rim = abs(r - p_radius) - w * p_rim;
  float k = clamp(floor(r / p_radius * p_rings + 0.5), 1.0, max(1.0, p_rings - 1.0));
  float ringD = abs(r - k * p_radius / p_rings) - w * 0.7;
  float cross = min(abs(uv.x), abs(uv.y)) - w * 0.7;
  float within = r - p_radius;
  float lines = (p_rings >= 2.0) ? min(ringD, max(cross, within)) : max(cross, within);
  float soft = step(0.2, EDGE);
  float aRim = stroke(rim, w * p_rim);
  float aIn = stroke(lines, w * 0.7) * mix(1.0, 0.7, soft);
  float a = max(aRim, aIn);
  return vec4(aRim >= aIn ? c1 : c0, a);
}`,
});

/** The turning arm and its fading wake. */
export const radarArm = defineShape({
  name: 'radar-arm',
  about: 'A thin arm turning clockwise round the centre, with a wake trailing behind it: c0 the arm tip, c1 the arm root and the wake.',
  params: { radius: 0.92, width: 0.07, trail: 1.1, turn: 1, wake: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = -6.2831853 * p_turn * U;
  vec2 dir = vec2(cos(a), sin(a));
  float along = dot(uv, dir);
  float side = dot(uv, vec2(-dir.y, dir.x));
  float w = max(p_width * 0.5 , 0.75 * PIXEL);
  float d = max(abs(side) - w, max(-along, r - p_radius));
  float behind = atan(side, along);
  float wk = clamp(1.0 - behind / p_trail, 0.0, 1.0) * step(0.0, behind) * step(r, p_radius) * p_wake;
  float soft = step(0.2, EDGE);
  // A flat style has no faint paint: the wake is a solid wedge over the first part of its length.
  float wakeA = soft > 0.5 ? wk * wk * 0.6 : step(0.6, wk);
  float line = fill(d);
  vec3 lineCol = inked(mix(c1, c0, clamp(r / p_radius, 0.0, 1.0)), d);
  return vec4(line >= wakeA ? lineCol : c1, max(line, wakeA));
}`,
});

/** Rain cells that light as the arm crosses them and fade to a ghost until it returns. */
export const radarEchoes = defineShape({
  name: 'radar-echoes',
  about: 'Up to 8 rain cells at places fixed for the play. Each lights the moment the clockwise arm crosses it and fades to a faint ghost: c0 middling cells, c1 light ones, c2 the heaviest.',
  params: { radius: 0.92, cells: 6, first: 0, size: 0.4, decay: 1, ghost: 0.2, turn: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float best = 0.0;
  vec3 col = c1;
  float soft = step(0.2, EDGE);
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, p_cells);
    float fi = float(i) + p_first;
    float ha = hash21(vec2(fi, PLAY * 53.0));
    float hr = hash21(vec2(fi * 1.7 + 3.1, PLAY * 29.0 + 1.0));
    float hs = hash21(vec2(fi * 2.3 + 7.7, PLAY * 17.0 + 2.0));
    float hq = hash21(vec2(fi * 3.1 + 1.3, PLAY * 11.0 + 5.0));
    float th = ha * 6.2831853;
    float rad = (0.18 + 0.72 * sqrt(hr)) * p_radius;
    vec2 c = vec2(cos(th), sin(th)) * rad;
    // The arm (angle -2 pi turn U) is on this cell when fract(turn U) is fract(-th / 2 pi).
    float s = fract(p_turn * U - fract(-th / 6.2831853));
    float lit = exp(-s * 4.0 * p_decay);
    float level = p_ghost + (1.0 - p_ghost) * lit;
    float sz = p_size * (0.55 + 0.7 * hs) ;
    sz *= soft > 0.5 ? 1.0 : mix(0.45, 1.0, level);
    vec2 q = uv - c;
    float d = length(q) - sz;
    d = min(d, length(q - vec2(0.7, 0.2) * sz * (hq + 0.5)) - sz * 0.7);
    d = min(d, length(q + vec2(0.5, -0.35) * sz * (hs + 0.5)) - sz * 0.6);
    float a = fillw(d, 0.15) * (soft > 0.5 ? level : 1.0) * on;
    if (a > best) {
      best = a;
      col = inked(hs < 0.34 ? c1 : (hs < 0.67 ? c0 : c2), d);
    }
  }
  return vec4(col, best);
}`,
});
