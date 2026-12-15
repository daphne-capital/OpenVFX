// A comic panel of sky printed in halftone dots that flip from ink to colour as the sun rises (see `mode`).
import { defineShape } from '../core/define.ts';

/**
 * One comic panel. Everything is measured against the quad, so it scales and stretches with it: `fx` and `fy` are the
 * panel's half-width and half-height as a share of the quad's. The dawn `D` runs 0 -> 1 -> 0 over the layer's life
 * (the sun rises and sets once a period), or sits at `still` when that is above 0.
 *
 * mode 0: the sky: paper c0, ink dots c1 that swell toward the sun and flip over into dots of c2 ring by ring.
 * mode 1: the panel frame: an ink band c0 inside the panel's edge.
 * mode 2: the hills along the bottom: body c0, a thin ink edge c1.
 * mode 3: sunburst wedges c0 from the sun, clipped to the panel.
 * mode 4: the sun: a disc c0 with a rim of c1, clipped to the panel.
 */
export const dawnScreen = defineShape({
  name: 'dawn-screen',
  about: 'A comic panel: halftone dots that swell toward a rising sun and flip from ink to colour ring by ring, plus its frame, hills and sunburst, by mode.',
  params: {
    pitch: 0.24, rot: 0.785, tone: 1, shift: 0.5, rise: 1, fx: 0.9, fy: 0.9, mode: 0, still: 0, sx: 0.3, rad: 0.35, spikes: 12,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float hx = p_fx * SIZE.x;
  float hy = p_fy * SIZE.y;
  float H2 = 2.0 * hy;
  float pxu = PIXEL * SIZE.y;
  float D = p_still > 0.0 ? p_still : clamp(1.25 * (0.5 - 0.5 * cos(6.2831853 * U)) - 0.12, 0.0, 1.0);
  vec2 S = vec2(p_sx * hx, -hy + H2 * (0.04 + D * p_rise * 0.6));
  float dBox = max(abs(q.x) - hx, abs(q.y) - hy);
  float dBoxU = dBox / SIZE.y;
  float xn = q.x / hx;
  float hill = -hy + H2 * (0.19 + 0.05 * sin(3.1 * xn + 1.0) + 0.035 * sin(7.3 * xn + 2.0));

  if (p_mode > 3.5) {
    
    float dS = max(dBox, length(q - S) - p_rad) / SIZE.y;
    float rim = fill(dS) * (1.0 - fill(dS + 0.07));
    return vec4(inked(mix(c0, c1, rim), (length(q - S) - p_rad) * 0.6), fill(dS));
  }
  if (p_mode > 2.5) {
    vec2 s = q - S;
    float r = max(length(s), 0.0001);
    float a = atan(s.y, s.x) / 6.2831853 + 0.5 + 0.04 * U;
    float f = fract(a * p_spikes);
    float dW = (abs(f - 0.5) - 0.25) * r * 6.2831853 / p_spikes;
    float dRay = max(dBox, max(dW, r - p_rad * 6.0));
    return vec4(c0, fill(dRay / SIZE.y) * smoothstep(0.0, 0.05, D));
  }
  if (p_mode > 1.5) {
    float dH = max(dBox, q.y - hill);
    float dHu = dH / SIZE.y;
    float edge = fill(dHu) * (1.0 - fill(dHu + 0.045));
    return vec4(inked(mix(c0, c1, edge), dH * 0.6), fill(dHu));
  }
  if (p_mode > 0.5) {
    float bw = 0.07 / SIZE.y;
    return vec4(inked(c0, dBox * 0.6), fill(dBoxU) * (1.0 - fill(dBoxU + max(bw, 1.5 * PIXEL))));
  }

  // the sky: a rotated screen of dots
  float pitch = max(p_pitch, 4.0 * pxu);
  float ca = cos(p_rot);
  float sa = sin(p_rot);
  vec2 g = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y) / pitch;
  vec2 cell = floor(g + 0.5);
  vec2 loc = (g - cell) * pitch;
  vec2 cw = vec2(ca * cell.x - sa * cell.y, sa * cell.x + ca * cell.y) * pitch;
  vec2 rel = cw - S;
  float rc = length(rel);
  float rmax = 0.6 * length(vec2(2.0 * hx, H2));
  float t = pow(clamp(1.0 - rc / rmax, 0.0, 1.0), p_tone);
  float R0 = pitch * 0.5 * clamp(0.12 + 0.85 * t, 0.0, 0.95);
  float ang = atan(rel.y, rel.x) / 6.2831853 + 0.5;
  float ring = floor(rc / (pitch * 2.2));
  float order = mix(clamp(rc / rmax, 0.0, 1.0), ang, p_shift * 0.85);
  float thr = 0.08 + 0.62 * order + 0.12 * hash21(vec2(ring, 3.0));
  float fl = smoothstep(thr, thr + 0.12, D);
  float R = R0 * (1.0 + 0.3 * step(0.5, fl));
  float sx = max(abs(1.0 - 2.0 * fl), 0.06);
  float dd = (length(vec2(loc.x / sx, loc.y)) - R) * min(sx, 1.0);
  vec3 inkc = fl < 0.5 ? c1 : c2;
  float cov = fillw(dd / SIZE.y, 0.04);
  vec3 col = mix(c0, inkc, cov);
  return vec4(inked(col, dBox * 0.6), fill(dBoxU));
}`,
});
