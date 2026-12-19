import { defineShape } from '../core/define.ts';

// Work in face widths so that the two halves share a square pip grid.
export const risingDomino = defineShape({
  name: 'rising-domino',
  about: 'A bevelled domino with a luminous inlay that charges from the hinge up.',
  params: { top: 4, bottom: 2, pip: 0.16, charge: 0, pulse: 0, pitch: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, 2.0 * uv.y) * 1.75;
    float lip = 0.09 + 0.32 * (1.0 - p_pitch);
    vec2 b = abs(q) - vec2(0.78, 1.76);
    float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.15;
    q.y = (q.y - lip * 0.5) / (1.0 - lip * 0.26);
    vec2 f = abs(q) - vec2(0.77, 1.75);
    float face = length(max(f, 0.0)) + min(max(f.x, f.y), 0.0) - 0.15;
    float front = q.y + 2.5 - 5.0 * p_charge;
    float lit = 1.0 - smoothstep(-0.4, 0.4, front);
    float shine = halo(abs(front), 0.34) * p_pulse;
    vec3 rim = mix(c0 * 0.45, c1, lit);
    vec3 body = mix(c0, c1, 0.36 + 0.14 * q.y) * (0.32 + 0.42 * lit);
    body = mix(body, rim, fillw(abs(face + 0.095) - 0.067, 0.1));
    body = mix(body, c2, fillw(abs(q.y) - max(0.061, PIXEL * 0.52), 0.07) * (0.38 + 0.56 * lit));
    float dots = q.y > 0.0 ? p_top : p_bottom;
    vec2 a = vec2(q.x, abs(q.y) - 0.94);
    float r = 3.0;
    if (mod(dots, 2.0) > 0.5) r = length(a);
    if (dots >= 2.0) r = min(r, min(length(a - vec2(0.41, 0.43)), length(a + vec2(0.41, 0.43))));
    if (dots >= 4.0) r = min(r, length(abs(a) - vec2(0.41, 0.43)));
    if (dots >= 6.0) r = min(r, length(abs(a) - vec2(0.41, 0.0)));
    float pip = r - p_pip;
    body = mix(body, c0 * 0.13, fillw(pip - 0.055, 0.17));
    body = mix(body, c2 * (0.43 + 0.57 * lit), fillw(pip, 0.16));
    body = mix(body, c2, 0.36 * shine);
    vec3 rgb = mix(c0 * 0.36, body, fillw(face, 0.1));
    float haze = EDGE * (0.27 * p_charge + 0.52 * p_pulse) * halo(max(0.0, d), 0.35);
    float mask = fillw(d, 0.25);
    return vec4(mix(c1, inked(rgb, d), mask), max(mask, haze));
  }`,
});

export const dominoBeacon = defineShape({
  name: 'domino-beacon',
  about: 'One pool per hinge, with twin shafts that travel down the row as the tiles rise.',
  params: { count: 5, gap: 0.62, lift: 0.48, sweep: 1, unfold: 0.36, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float middle = (p_count - 1.0) * 0.5;
    float column = uv.x * (middle + 0.85) + middle;
    float index = clamp(floor(column + 0.5), 0.0, p_count - 1.0);
    float phase = index / (p_count - 1.0);
    float t = (T - 0.09 - p_sweep * phase) / p_unfold;
    float power = smoothstep(0.0, 0.33, t) * (1.0 - smoothstep(0.85, 1.46, t));
    float gate = smoothstep(0.0, 0.14, T) * (1.0 - smoothstep(1.68, 1.97, T - phase * 0.11));
    float y = uv.y * 0.85 + 0.58;
    float x = abs(column - index) * p_gap;
    float reach = (0.13 + p_lift * smoothstep(0.0, 1.0, t) + 0.2 * (1.0 - p_calm)) * power;
    float foot = length(vec2(x, 5.0 * y)) - (0.2 + 0.05 * power) * gate;
    float lane = abs(x - 0.15 + 0.05 * y) - 0.034 * power;
    float shaft = max(lane, max(-y, y - reach));
    float a = max(fillw(foot, 0.08), fillw(shaft, 0.045) * smoothstep(0.0, 0.12, power));
    float aura = halo(x, 0.19) * smoothstep(-0.12, 0.04, y) * (1.0 - smoothstep(0.0, reach + 0.1, y));
    return vec4(mix(c0, c1, fillw(foot, 0.08)), max(a, EDGE * aura * power) * smoothstep(0.0, 0.14, gate));
  }`,
});
