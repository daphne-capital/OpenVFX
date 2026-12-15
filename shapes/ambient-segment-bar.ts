// A segmented meter bar: a row of rounded cells that fill from the left, drawn four ways (see `mode`).
import { defineShape } from '../core/define.ts';

/**
 * A row of rounded segments, for password-strength and progress meters. Everything is measured against the quad, so
 * the bar scales and stretches with it: `fx` is the bar's half-length as a share of the quad's half-width, `fy` its
 * half-thickness as a share of the half-height.
 *
 * mode 0: the lit part of the bar, colour sliding c0 -> c1 -> c2 as it fills (c1 is where `amber` lands).
 * mode 1: the empty slots: c0 darkened for the body, c1 for the rim.
 * mode 2: a glossy highlight strip (c0) over the lit part.
 * mode 3: a soft glow under the lit part, in the same sliding colour (soft themes only).
 */
export const segmentBar = defineShape({
  name: 'segment-bar',
  about: 'A row of rounded segments filling from the left: lit cells in a colour that slides c0, c1, c2 as it fills, empty slots, a gloss strip or a glow, by mode.',
  params: {
    fill: 0, count: 8, fx: 0.8, fy: 0.5, gap: 0.2, round: 0.6, amber: 0.5, spread: 0.35, mode: 0, gloss: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float N = max(1.0, floor(p_count + 0.5));
  float hx = p_fx * SIZE.x;
  float hy = p_fy * SIZE.y;
  float pitch = 2.0 * hx / N;
  float i = clamp(floor((q.x + hx) / pitch), 0.0, N - 1.0);
  float cx = -hx + (i + 0.5) * pitch;
  float pxu = PIXEL * SIZE.y;
  float gap = min(max(p_gap * pitch, 1.5 * pxu), pitch * 0.7);
  vec2 hb = vec2(pitch * 0.5 - gap * 0.5, hy);
  float rr = min(hb.x, hb.y) * p_round;
  vec2 lq = vec2(q.x - cx, q.y);
  vec2 dq = abs(lq) - (hb - rr);
  float d = length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0) - rr;
  float du = d / SIZE.y;
  float level = clamp(p_fill, 0.0, 1.0);
  float lv = clamp(level * N - i, 0.0, 1.0);
  float cut = -hb.x + lv * 2.0 * hb.x;
  float dl = lv > 0.0005 ? max(d, lq.x - cut) : 1.0;
  float dlu = dl / SIZE.y;
  float inkD = d * 0.6;
  float pos = mix(level, (i + 0.5) / N, p_spread);
  float a1 = clamp(pos / max(p_amber, 0.01), 0.0, 1.0);
  float a2 = clamp((pos - p_amber) / max(1.0 - p_amber, 0.01), 0.0, 1.0);
  vec3 ramp = mix(mix(c0, c1, a1), c2, a2);

  if (p_mode < 0.5) {
    float down = 0.5 - 0.5 * clamp(lq.y / max(hb.y, 0.001), -1.0, 1.0);
    vec3 col = ramp * (1.0 - 0.2 * p_gloss * down);
    return vec4(inked(col, inkD), fill(dlu));
  }
  if (p_mode < 1.5) {
    float rimW = max(0.07, 1.5 * PIXEL);
    float rim = fill(du) * (1.0 - fill(du + rimW));
    vec3 col = mix(c0 * 0.62, c1, rim * 0.85);
    return vec4(inked(col, inkD), fill(du));
  }
  if (p_mode < 2.5) {
    float inset = max(0.05 * SIZE.y, 2.0 * pxu);
    float band = max(0.16 * hb.y, 0.75 * pxu);
    float ds = max(dl + inset, abs(lq.y - 0.4 * hb.y) - band) / SIZE.y;
    return vec4(c0, fill(ds) * clamp(p_gloss, 0.0, 1.0) * 0.9);
  }
  // glow: a soft box round the whole lit run, in the colour the bar has at its tip
  float run = level * hx;
  vec2 gq = abs(vec2(q.x + hx - run, q.y)) - vec2(run, hy);
  float gd = (length(max(gq, 0.0)) + min(max(gq.x, gq.y), 0.0)) / SIZE.y;
  float reach = max(1.0 - p_fy, 0.05) * 0.95;
  vec3 tip = mix(mix(c0, c1, clamp(level / max(p_amber, 0.01), 0.0, 1.0)), c2, clamp((level - p_amber) / max(1.0 - p_amber, 0.01), 0.0, 1.0));
  float on = level > 0.001 ? 1.0 : 0.0;
  return vec4(tip, EDGE * 0.55 * on * halo(max(gd, 0.0), reach));
}`,
});
