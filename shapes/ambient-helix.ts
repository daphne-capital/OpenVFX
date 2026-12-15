// A twisted ladder (a double helix) that unzips from its bottom end: one fragment program draws both rails, every rung
// and the fork where they part, so they all share one phase and one front.
import { defineShape } from '../core/define.ts';

/**
 * A vertical ladder of two twisting rails and cross rungs, centred on its quad's middle and `len` units tall. Place the
 * quad at [0, 0] with size [hw, hh] and pass the same hw and hh as parameters (hw at least `rad + peel` plus 0.5, hh
 * at least `len` / 2 plus 0.5). `front` is the fork, from 0 (nothing opened) to 1 (opened to the top: the fork runs half a ladder-length past it, so the rails are fully parted there) along the
 * ladder from the bottom: above it the rails twist round each other with `rad` as their swing and whole rungs between
 * them; below it they untwist and part to `peel` units each side of the middle, and every rung splits in two halves
 * that shrink back toward their own rail by `split` (1 leaves short stubs). `phase` turns the twist. `shimmer` 0..1
 * lets the rungs glimmer. `show` 0 draws rails and rungs, 1 only the rails, 2 only the rungs, so a game can colour them apart. c0 is the white-hot
 * centre. Rails: the first rail c1, the second c2. Rungs: the half on the first rail c1, the half on the second c2.
 */
export const helix = defineShape({
  name: 'helix',
  about: 'A twisting double-helix ladder that unzips from the bottom: the rails untwist and part, each rung splits in two.',
  params: {
    hw: 1.5, hh: 2.2, len: 3, rad: 0.5, turns: 1.5, phase: 0, front: 0, peel: 0.9, split: 0.8, rungs: 12, width: 0.05,
    rungw: 0.035, glow: 1, shimmer: 1, show: 0,
  },
  glsl: `// Sideways place of one rail at height y; sg is +1 or -1. Above the fork it twists, below it untwists and parts.
float hxX(float y, float sg, float yf) {
  float th = p_turns * 6.2831853 * (y / p_len) + p_phase;
  float s = smoothstep(0.0, 0.55 * p_len, max(yf - y, 0.0));
  return sg * (p_rad * sin(th) * (1.0 - s) + p_peel * s);
}
float hxSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(p_hw, p_hh);
  float hl = 0.5 * p_len;
  float yf = mix(-hl - 0.2, hl + 0.5 * p_len, p_front);
  // Same sharpening as a thin line needs: the theme's edge softness is a share of the whole quad.
  const float K = 4.0;
  float over = max(abs(p.y) - hl, 0.0);

  // The rails: the distance to each curve, taken sideways and corrected for its slope.
  float th0 = p_turns * 6.2831853 * (p.y / p_len) + p_phase;
  float e = 0.03;
  float dRail = 1e3;
  float wRail = p_width;
  float railSide = 1.0;
  float dCore = 1e3;
  for (int i = 0; i < 2; i++) {
    float sg = i == 0 ? 1.0 : -1.0;
    float x0 = hxX(p.y, sg, yf);
    float sl = (hxX(p.y + e, sg, yf) - hxX(p.y - e, sg, yf)) / (2.0 * e);
    float dp = abs(p.x - x0) / sqrt(1.0 + sl * sl);
    float d = length(vec2(dp, over));
    // The rail passing in front is a little thicker than the one behind it.
    float s = smoothstep(0.0, 0.55 * p_len, max(yf - p.y, 0.0));
    float z = sg * cos(th0) * (1.0 - s);
    float w = p_width * (1.0 + 0.3 * z);
    float dw = d - w;
    if (dw < dRail) {
      dRail = dw;
      wRail = w;
      railSide = sg;
    }
  }

  // The rung nearest this height: whole above the fork, two halves shrinking back to their rails below it.
  float fk = clamp(floor((p.y + hl) / p_len * p_rungs), 0.0, p_rungs - 1.0);
  float yk = -hl + (fk + 0.5) * p_len / p_rungs;
  float xa = hxX(yk, 1.0, yf);
  float xb = hxX(yk, -1.0, yf);
  float lo = min(xa, xb);
  float hi = max(xa, xb);
  float xm = 0.5 * (lo + hi);
  float rw = min(p_rungw, 0.4 * p_len / p_rungs);
  float open = min(0.88, p_split * smoothstep(0.0, 0.3 * p_len + 0.01, max(yf - yk, 0.0)));
  float keep = 1.0 - open;
  float dL = hxSeg(p, vec2(lo, yk), vec2(mix(lo, xm, keep), yk)) - rw;
  float dR = hxSeg(p, vec2(hi, yk), vec2(mix(hi, xm, keep), yk)) - rw;
  float dRung = min(dL, dR);
  float inside = 1.0 - smoothstep(hl - 0.02, hl + 0.02, abs(p.y));

  float railA = fill(dRail * K) * (p_show > 1.5 ? 0.0 : 1.0);
  float rungA = fill(dRung * K) * inside * (p_show > 0.5 && p_show < 1.5 ? 0.0 : 1.0);

  // Heat: the rails and rungs run white-hot where the fork is, and the zipped rungs glimmer in a travelling wave.
  float heat = exp(-abs(p.y - yf) * 2.4);
  float glim = p_shimmer * 0.5 * (0.5 + 0.5 * sin(T * 9.0 - fk * 0.9)) * step(yf, yk);
  // The half on the rail with the higher x is the one the first rail starts on above the fork; colour by side.
  vec3 rungRgb = (dL < dR) == (xa < xb) ? c1 : c2;
  rungRgb = mix(rungRgb, c0, clamp(heat * 0.85 + glim, 0.0, 0.9));
  float coreA = fill((dRail + wRail * 0.55) * K);
  vec3 railRgb = mix(railSide > 0.0 ? c1 : c2, c0, clamp(max(coreA * 0.8, heat * 0.7), 0.0, 1.0));
  railRgb = inked(railRgb, dRail * max(0.6, 0.06 / max(wRail, 1e-3)));
  rungRgb = inked(rungRgb, dRung * max(0.6, 0.06 / max(rw, 1e-3)));

  // Soft light round both in glowing styles.
  float lightA = max(p_show > 1.5 ? 0.0 : halo(max(dRail, 0.0), 0.32), (p_show > 0.5 && p_show < 1.5 ? 0.0 : 0.7) * halo(max(dRung, 0.0), 0.2) * inside) * (1.0 - smoothstep(hl, hl + 0.35, abs(p.y)));
  float soft = EDGE * lightA * 0.55 * p_glow;
  vec3 lightRgb = mix(c1, c2, 0.5);
  float solidA = max(railA, rungA);
  float a = max(solidA, soft);
  vec3 body = (railRgb * railA + rungRgb * rungA * (1.0 - railA)) / max(solidA, 1e-4);
  vec3 rgb = mix(lightRgb, body, solidA / max(a, 1e-4));
  return vec4(rgb, a);
}`,
});
