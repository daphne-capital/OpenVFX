// Shapes for a tall rectangular doorway of light: bright featureless interior, crisp splitting frame, and floor spill.
import { defineShape } from '../core/define.ts';

const BOX_GLSL = `
float sdBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}`;

/**
 * The bright, featureless interior of the doorway. Splits sideways from a slit as `open` grows 0..1 and collapses
 * cleanly via `open` and `tall` on close so flat themes never leave a grey ghost or checkerboard.
 */
export const doorInterior = defineShape({
  name: 'door-interior',
  about: 'Bright, featureless rectangular interior of a doorway of light: luminous c0 fill warming toward c1 at the threshold.',
  params: { halfW: 0.5, halfH: 1.05, open: 1, tall: 1, pulse: 0, bloom: 1 },
  glsl: `${BOX_GLSL}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float rx = max(p_halfW * p_open, 0.0);
  float ry = max(p_halfH * p_tall, 0.0);
  float px = PIXEL > 0.0 ? PIXEL : 0.7071 * length(fwidth(uv));
  float shown = step(0.6 * px * SIZE.y, rx) * step(0.6 * px * SIZE.y, ry);
  float d = sdBox(p, vec2(max(rx, 1e-4), max(ry, 1e-4))) / max(SIZE.y, 1e-4);
  float body = fillw(d, max(min(rx, ry) / max(SIZE.y, 1e-4), 0.08));
  float edgeFade = (1.0 - smoothstep(0.86, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.86, 1.0, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.45 * halo(max(d, 0.0), 0.16) * edgeFade;
  float a = max(body, glowA) * shown;
  // Bright, clean, featureless glow: slightly softer than the hot frame so the frame clearly reads brighter.
  float vGrad = clamp((p.y + ry) / max(2.0 * ry, 1e-4), 0.0, 1.0);
  float center = clamp(1.0 - abs(p.x) / max(rx, 1e-4), 0.0, 1.0);
  float breath = 0.08 * p_pulse * sin(6.2831853 * U);
  float hot = clamp(0.28 + 0.34 * center * (1.0 - 0.35 * vGrad) + breath, 0.0, 0.72);
  vec3 col = mix(c0, c1, hot);
  return vec4(col, a);
}`,
});

/**
 * The brighter rectangular outline of the doorway. At `open = 0` it draws a single thin vertical line; as `open`
 * grows 0..1 it splits sideways into the full frame. On stop `open` returns to 0 and `tall` shrinks to wink out.
 */
export const doorFrame = defineShape({
  name: 'door-frame',
  about: 'Brighter rectangular doorway outline that splits sideways from a vertical line: blazing c1 rim wrapped in c0 glow.',
  params: { halfW: 0.5, halfH: 1.05, open: 1, tall: 1, thick: 0.06, pulse: 0, bloom: 1 },
  glsl: `${BOX_GLSL}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float rx = max(p_halfW * p_open, 0.0);
  float ry = max(p_halfH * p_tall, 0.0);
  float halfT = max(p_thick * 0.5, 0.0);
  float px = PIXEL > 0.0 ? PIXEL : 0.7071 * length(fwidth(uv));
  float shown = step(0.45 * px * SIZE.y, halfT) * step(0.5 * px * SIZE.y, ry);
  float effT = max(halfT, 0.85 * PIXEL * SIZE.y);
  float dBox = sdBox(p, vec2(rx, max(ry, 1e-4)));
  float d = (abs(dBox) - effT) / max(SIZE.y, 1e-4);
  float body = fillw(d, max((effT * 2.2) / max(SIZE.y, 1e-4), 0.05));
  float edgeFade = (1.0 - smoothstep(0.86, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.86, 1.0, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.9 * halo(max(d, 0.0), (effT * 2.8) / max(SIZE.y, 1e-4) + 0.055) * edgeFade;
  float a = max(body, glowA) * shown;
  // Brighter than the interior: blazing c1 along the frame core with subtle seamless shimmer over U.
  float ang = atan(p.y, p.x);
  float wave = 0.5 + 0.5 * cos(ang * 2.0 - 6.2831853 * U);
  float coreMask = clamp(1.0 - abs(dBox) / max(effT, 1e-4), 0.0, 1.0);
  vec3 col = mix(c0, c1, clamp(0.68 + 0.32 * coreMask + 0.14 * p_pulse * wave, 0.0, 1.0));
  // Keep cartoon ink crisp along the outer border without swallowing thin frames.
  float inkD = d * max(1.0, 0.14 / max(effT / max(SIZE.y, 1e-4), 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});

/**
 * A fan of light lying on the floor in front of the doorway (draw with `space: 'ground'`). Starts cleanly along the
 * bottom threshold (uv.y = +1, matching the doorway's left and right corners) and fans forward along -y to uv.y = -1.
 */
export const floorSpill = defineShape({
  name: 'floor-spill',
  about: 'A fan of light lying on the floor in front of a doorway threshold: bright c1 at the sill fading forward to c0.',
  params: { base: 0.52, fan: 0.9, length: 1.65, pad: 0.28, open: 1, reach: 1, pulse: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float L = max(p_length, 1e-4);
  // py = 0 along the doorway threshold (inset by p_pad from uv.y = +1), py = L at the far front edge.
  float py = (SIZE.y - p_pad) - uv.y * SIZE.y;
  float px = abs(uv.x) * SIZE.x;
  float b = max(p_base * p_open, 0.0);
  float f = max(p_fan * p_open, b);
  float len = max(L * p_reach, 0.0);
  float pxUv = PIXEL > 0.0 ? PIXEL : 0.7071 * length(fwidth(uv));
  float shown = step(0.6 * pxUv * SIZE.x, f) * step(0.6 * pxUv * SIZE.y, len);
  vec2 nrm = normalize(vec2(L, -(f - b)));
  float dSide = dot(vec2(px, py) - vec2(b, 0.0), nrm);
  float dWorld = max(dSide, max(-py, py - len));
  float d = dWorld / max(min(SIZE.x, SIZE.y), 1e-4);
  float uLen = clamp(py / max(len, 1e-4), 0.0, 1.0);
  float breath = 1.0 + 0.1 * p_pulse * sin(6.2831853 * U);
  // Keep every edge strictly inside the quad border so neither the bright sill nor the far halo clips.
  float borderFade = (1.0 - smoothstep(0.86, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.86, 1.0, abs(uv.y)));
  // Soft themes: luminous light cone pouring out from the sill and dissolving softly into the floor ahead.
  float falloff = pow(clamp(1.0 - uLen, 0.0, 1.0), 1.35) * borderFade;
  float softA = (fillw(d, 0.12) + EDGE * 0.45 * halo(max(d, 0.0), 0.14)) * falloff * 0.72 * breath;
  // Flat themes: crisp two-tone floor light carpet that retracts cleanly into the threshold on close.
  float flatA = fill(d) * step(0.0, py) * step(uLen, 0.98);
  float a = mix(softA, flatA, p_flat) * shown;
  float hotBand = mix(pow(clamp(1.0 - uLen, 0.0, 1.0), 1.7), 1.0 - smoothstep(0.24, 0.3, uLen), p_flat);
  vec3 col = mix(c0, c1, clamp(hotBand * 0.8, 0.0, 1.0));
  float inkD = d * max(1.0, 0.14 / max(b / max(SIZE.x, 1e-4), 1e-4));
  col = mix(col, inked(col, inkD), p_flat * 0.55);
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
