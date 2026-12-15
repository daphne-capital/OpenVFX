// A double helix standing upright that unzips from its top end. Below the fork the two strands twist round each other
// with a rung between them at every step; above it they have let go: each strand has straightened and drifted outward,
// and every rung has parted into two stubs, each still on its own strand, that shrink away the further from the fork.
// One shape, three parts picked by `part`: 0 the two strands, 1 the rungs, 2 a soft halo on the loose strands.
// Coloured by the layer's own colours: c0 and c1 are the two strands, c2 the bright core line and the rungs' hot half.
import { defineShape } from '../core/define.ts';

export const helix = defineShape({
  name: 'tech-biotech-helix',
  about: 'A double helix that unzips from the top. prog is how far the fork has come down (0..1), apart how far the loose strands have drifted, spacing the gap between rungs, part picks strands (0), rungs (1) or the halo on the loose strands (2).',
  params: {
    part: 0, prog: 0, apart: 0, amp: 0.2, turns: 2.5, phase: 0, spacing: 0.14, thick: 0.028, split: 0.55, halo: 1, top: 0.86,
  },
  glsl: `
// Where strand one is at height y: the twist, straightening and drifting outward above the fork.
float helixX(float y, float yf) {
  float K = 6.2831853 * p_turns / (2.0 * p_top);
  float loose = smoothstep(0.0, 0.55, y - yf);
  float a = p_amp * (1.0 - 0.65 * loose);
  float off = p_split * 0.5 * pow(smoothstep(0.0, 1.0, y - yf), 0.85) * (0.4 + 0.6 * p_apart) + p_split * 0.12 * loose * p_apart;
  return a * sin(K * y + p_phase) + off;
}
float helixZ(float y) {
  float K = 6.2831853 * p_turns / (2.0 * p_top);
  return cos(K * y + p_phase);
}
// Distance to a strand given its x at this height and its slope, scaled to a true distance.
float helixD(vec2 uv, float yf, float sgn) {
  float e = 0.02;
  float f = helixX(uv.y, yf);
  float slope = (helixX(uv.y + e, yf) - helixX(uv.y - e, yf)) / (2.0 * e);
  return abs(uv.x - sgn * f) / sqrt(1.0 + slope * slope);
}

vec4 shape(vec2 uv) {
  float yf = p_top - p_prog * 2.0 * p_top;
  float inside = step(-p_top - 0.04, uv.y) * step(uv.y, p_top + 0.04);
  float th = p_thick;

  if (p_part < 0.5) {
    float z = helixZ(uv.y);
    // The nearer strand is wider and brighter; the further one sits behind it.
    float t1 = th * (1.0 + 0.25 * z);
    float t2 = th * (1.0 - 0.25 * z);
    float d1 = helixD(uv, yf, 1.0) - t1;
    float d2 = helixD(uv, yf, -1.0) - t2;
    float loose = smoothstep(0.0, 0.3, uv.y - yf);
    bool one = z >= 0.0;
    float dFront = one ? d1 : d2;
    float dBack = one ? d2 : d1;
    vec3 cF = one ? c0 : c1;
    vec3 cB = one ? c1 : c0;
    // The core line down the front strand; loose strands hold a little more of it, so they seem to glow.
    float lat = dFront / max(th, 1e-3);
    cF = mix(cF, c2, 0.55 * (1.0 - smoothstep(-0.9, -0.2, lat)) * (0.5 + 0.5 * z) + 0.2 * loose);
    cB = mix(cB * 0.7, c2, 0.15 * loose);
    float cover = max(fillw(dFront, 0.06), fillw(dBack, 0.06)) * inside;
    vec3 col = dFront < 0.0 ? cF : cB;
    return vec4(inked(col, min(d1, d2) * 5.0), cover);
  }

  if (p_part < 1.5) {
    // The rungs: the step nearest this height, parted above the fork.
    float sp = max(p_spacing, 0.04);
    float j = floor((uv.y + p_top) / sp + 0.5);
    float yj = -p_top + j * sp;
    float live = step(-p_top - 1e-4, yj) * step(yj, p_top + 1e-4);
    float gap = max(yj - yf, 0.0);
    float len = 1.0 - smoothstep(0.0, 0.42, gap);
    float f = helixX(yj, yf);
    float pair = step(0.5, hash21(vec2(j, floor(PLAY * 40.0))));
    // Strand one's stub runs from the strand toward the middle, strand two's mirrors it; a hairline gap between them.
    float mid = 0.012;
    float inner = (f - mid) * (1.0 - len) + mid;
    float xa = clamp(uv.x, min(inner, f), max(inner, f));
    float xb = clamp(-uv.x, min(inner, f), max(inner, f));
    float da = length(vec2(uv.x - xa, uv.y - yj)) - th * 0.8;
    float db = length(vec2(-uv.x - xb, uv.y - yj)) - th * 0.8;
    // A stub with nothing left is nothing; one that is still long enough keeps its width.
    float alive = step(0.012, len * abs(f)) * live;
    da += (1.0 - alive) * 1.0;
    db += (1.0 - alive) * 1.0;
    float d = min(da, db);
    vec3 ca = pair > 0.5 ? c2 : mix(c0, c2, 0.6);
    vec3 cb = pair > 0.5 ? mix(c1, c2, 0.6) : c2;
    vec3 col = uv.x > 0.0 ? ca : cb;
    return vec4(inked(col, d * 6.0), fillw(d, 0.04));
  }

  // The halo: a soft light round the loose strands only.
  float d1 = helixD(uv, yf, 1.0);
  float d2 = helixD(uv, yf, -1.0);
  float freeMask = smoothstep(0.0, 0.25, uv.y - yf) * inside;
  float h = max(halo(d1, 0.2), halo(d2, 0.2));
  vec3 col = d1 < d2 ? mix(c0, c2, 0.3) : mix(c1, c2, 0.3);
  return vec4(col, h * freeMask * p_halo * EDGE * 0.8);
}`,
});
