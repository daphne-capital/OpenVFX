// Shapes for a rocket plume that hangs straight down from a nozzle: the exhaust jet itself and a row of bright shock
// diamonds standing in it. Both sit in a quad whose top edge is the nozzle exit, so place the quad at [0, -len / 2]
// with size [halfWidth, len / 2] and pass the same len, w0 and flare to both shapes. Distances are worked in units
// (y below the nozzle, x from the axis), then turned into the quad's own scale for the theme's edge softness.
import { defineShape } from '../core/define.ts';

/** Half-width of the jet at `yb` units below the nozzle: it widens by `flare`, ripples, and closes round at its end. */
const JET = `float plHalf(float yb, float len, float w0, float flare, float flick) {
  float tl = clamp(yb / max(len, 1e-3), 0.0, 1.0);
  float w = w0 * (1.0 + flare * 1.6 * pow(tl, 0.8));
  w *= 1.0 + 0.07 * flick * sin(6.2831853 * (yb * 0.8 - U * 3.0) + PLAY * 6.0);
  return w * sqrt(max(1.0 - tl * tl * tl, 0.0));
}
// The pour: 0 as the play begins, 1 for good after 0.6 s, fast out and slow in.
float plPour() {
  float k = clamp(T / 0.6, 0.0, 1.0);
  return 1.0 - (1.0 - k) * (1.0 - k) * (1.0 - k);
}`;

/** The exhaust jet: a white-hot axis in the main colour, shading to the deeper colour at its rim and tail. */
export const plumeJet = defineShape({
  name: 'plume-jet',
  about: 'A rocket exhaust jet hanging down from the top of its quad: it pours out, widens, ripples and closes round.',
  params: { len: 5, w0: 0.55, flare: 0.6, flick: 1, hot: 1, top: 0.6 },
  thin: 'w0',
  glsl: `${JET}
vec4 shape(vec2 uv) {
  float D = max(SIZE.x, SIZE.y);
  float yb = (1.0 - uv.y) * SIZE.y - p_top;
  float x = uv.x * SIZE.x;
  float reach = p_len * plPour();
  float tl = clamp(yb / max(reach, 1e-3), 0.0, 1.0);
  float cx = 0.05 * p_flick * tl * sin(6.2831853 * (yb * 0.5 - U) + PLAY * 6.0);
  float hw = plHalf(yb, reach, p_w0, p_flare, p_flick);
  float d = max(abs(x - cx) - hw, max(yb - reach, -yb));
  float s = clamp(p_w0 * 1.4 / D, 0.05, 1.0);
  float duv = d / D;
  float r = clamp(abs(x - cx) / max(hw, 1e-3), 0.0, 1.0);
  vec3 col = mix(c0, c1, 0.45 * p_hot * (1.0 - smoothstep(0.0, 0.7, r)));
  col = mix(col, c2, 0.6 * smoothstep(0.55, 1.0, r) + 0.7 * smoothstep(0.35, 1.0, tl));
  float a = max(fillw(duv, s), EDGE * 0.5 * halo(max(duv, 0.0), 0.5 * s + 0.02));
  a *= (1.0 - EDGE * 0.6 * smoothstep(0.5, 1.0, tl)) * step(0.08, reach);
  return vec4(inked(col, duv), a);
}`,
});

/** A row of bright diamonds along the axis of the jet. */
export const shockDiamonds = defineShape({
  name: 'shock-diamonds',
  about: 'A row of bright diamond shocks standing in a rocket jet; they can stretch, slide apart and shrink away.',
  params: {
    len: 5, w0: 0.55, flare: 0.6, top: 0.6, count: 5, first: 0.45, gap: 0.6, tall: 1, wide: 0.8, slide: 1, stretch: 1, shrink: 1, pulse: 1,
  },
  thin: 'wide',
  glsl: `${JET}
vec4 shape(vec2 uv) {
  float D = max(SIZE.x, SIZE.y);
  float yb = (1.0 - uv.y) * SIZE.y - p_top;
  float x = abs(uv.x * SIZE.x);
  float reach = p_len * plPour();
  float best = 1e3;
  float hot = 1.0;
  float shade = 1.0;
  float sz = 0.1;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi, p_count - 0.5);
    float yi = (p_first + p_gap * fi) * p_slide;
    float live = smoothstep(0.0, 0.5, reach - yi) * (1.0 - smoothstep(0.82, 1.0, yi / max(p_len, 1e-3)));
    float hw = p_wide * plHalf(yi, p_len, p_w0, p_flare, 0.0) * (1.0 - 0.06 * fi) * live * p_shrink * on;
    float hh = 0.42 * p_gap * p_tall * p_stretch * (1.0 + 0.08 * fi) * live * (0.35 + 0.65 * p_shrink) * on;
    hh *= 1.0 + 0.07 * p_pulse * sin(6.2831853 * U * 2.0 + fi * 1.3);
    float ok = step(0.004, hw) * step(0.004, hh);
    hw = max(hw, 0.004);
    hh = max(hh, 0.004);
    vec2 q = vec2(x, yb - yi);
    float dd = (q.x * hh + abs(q.y) * hw - hw * hh) / length(vec2(hh, hw));
    dd = mix(1e3, dd, ok);
    if (dd < best) {
      best = dd;
      hot = q.x / hw + abs(q.y) / hh;
      shade = 1.0 - 0.05 * fi;
      sz = hw;
    }
  }
  float duv = best / D;
  float s = clamp(sz * 0.8 / D, 0.04, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.7, hot)) * shade;
  float a = max(fillw(duv, s), EDGE * 0.6 * halo(max(duv, 0.0), 0.6 * s + 0.01));
  return vec4(inked(col, duv), best > 100.0 ? 0.0 : a);
}`,
});
