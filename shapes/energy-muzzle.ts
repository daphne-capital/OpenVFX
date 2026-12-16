import { defineShape } from '../core/define.ts';

/**
 * A clean horizontal anamorphic lens streak across an energy emitter: sharp horizontal flare line with
 * razor-tapered needle tips and a hot core spine, keeping well inside its quad border.
 */
export const energyStreak = defineShape({
  name: 'energy-streak',
  about: 'A clean horizontal anamorphic lens streak with a hot centre spine and razor-tapered tips.',
  params: {
    span: 0.86,
    thick: 0.14,
    bloom: 1,
    aspect: 4.5,
  },
  glsl: `vec4 shape(vec2 uv) {
  float span = max(0.05, p_span);
  float ax = clamp(abs(uv.x) / span, 0.0, 1.0);
  // Sharp needle taper along the horizontal lens line.
  float taper = pow(max(0.0, 1.0 - ax * ax), 1.45);
  float w = p_thick * taper;
  float alive = step(0.012, p_thick);
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 0.55 * alive * step(0.14, taper)) : w;
  float d = max(abs(uv.y) - pxW, (abs(uv.x) - span) * p_aspect);
  float inside = fillw(d, max(0.06, pxW * 2.0)) * alive;
  float glowR = min(0.24, 0.06 + pxW * 1.6);
  float g = EDGE * 0.72 * p_bloom * halo(max(d, 0.0), glowR) * alive;
  float a = max(inside, g);
  float tip = smoothstep(0.32, 0.95, ax);
  float hot = clamp(1.0 - abs(uv.y) / max(pxW, 0.015), 0.0, 1.0) * (1.0 - 0.6 * ax);
  vec3 bodyCol = mix(c0, c2, tip * 0.72);
  vec3 fillCol = mix(bodyCol, c1, hot * hot);
  vec3 haloCol = mix(c0, c2, 0.5 + 0.42 * tip);
  vec3 col = mix(haloCol, fillCol, inside);
  return vec4(col, a);
}`,
});

/**
 * A thin upright perspective ring around the weapon barrel's +x axis: uniform line thickness around a tall vertical
 * ellipse, with front-to-back shading and clean width shrink to zero with no dotted hairline artifacts.
 */
export const barrelRing = defineShape({
  name: 'barrel-ring',
  about: 'A thin upright perspective ring around a horizontal barrel axis, with uniform line weight.',
  params: {
    radius: 0.72,
    width: 0.08,
    aspect: 0.36,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = max(0.05, p_radius);
  float asp = max(0.15, p_aspect);
  float e = length(uv);
  // Gradient magnitude in physical (aspect-scaled) coordinates so line thickness stays uniform all round the ellipse.
  vec2 n = uv / max(e, 1e-4);
  float grad = length(vec2(n.x / asp, n.y));
  float dPhys = abs(e - r) / max(grad, 1e-3);
  float w = p_width;
  // Cut cleanly before the ring drops below a crisp line so flat themes never draw a broken dotted oval.
  float alive = step(0.014, w);
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 0.6 * alive) : w;
  float d = dPhys - pxW * 0.5;
  float inside = fillw(d, max(0.055, pxW * 1.8)) * alive;
  float glowR = min(0.14, 0.03 + pxW * 1.4);
  float g = EDGE * 0.65 * p_bloom * halo(max(d, 0.0), glowR) * alive;
  float a = max(inside, g);
  // Brighter front (+x) arc, slightly deeper back (-x) arc to sell the 3D barrel-axis perspective.
  float front = smoothstep(-0.85, 0.85, n.x);
  float spine = clamp(1.0 - dPhys / max(pxW * 0.55, 0.01), 0.0, 1.0);
  vec3 baseCol = mix(c2, c0, 0.15 + 0.75 * front);
  vec3 rimCol = mix(baseCol, c1, spine * (0.2 + 0.55 * front));
  vec3 body = mix(rimCol, inked(rimCol, d), smoothstep(0.048, 0.11, pxW));
  vec3 haloCol = mix(c2, c0, 0.35 * front);
  vec3 col = mix(haloCol, body, inside);
  return vec4(col, a);
}`,
});
