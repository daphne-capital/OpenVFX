// A dividing cell: two rounded lobes joined by a waist that a furrow pinches thinner. Lengths are in uv units (the quad
// is 2 across). The effect animates the lobes, the furrow and the roll.
import { defineShape } from '../core/define.ts';

/**
 * One cell dividing, drawn in three modes by `mode`: 0 the body, 1 the nuclei that roll round inside the lobes, 2 the
 * bright contractile band across the waist. All three share the same outline, so layers drawn with the same numbers
 * stay together. `sep` is how far each lobe's centre sits from the middle, `r` the lobe radius, `k` how much the
 * lobes melt into each other, `depth` how far the furrow cuts in and `fw` how wide it is. The furrow is cut into the
 * outline, so as it deepens the waist thins to a thread, then breaks.
 */
export const cellDivide = defineShape({
  name: 'cell-divide',
  about: 'A round cell that pinches at the middle into two spheres: body, rolling nuclei or the furrow band, by mode.',
  params: { r: 0.4, sep: 0, k: 0.2, depth: 0, fw: 0.15, mode: 0, roll: 0, mark: 0.12, band: 0, reach: 0, tilt: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The division runs along a line turned by tilt: turn the point the other way, and the turn of the gleams too.
  float tc = cos(p_tilt);
  float ts = sin(p_tilt);
  uv = vec2(tc * uv.x + ts * uv.y, -ts * uv.x + tc * uv.y);
  vec2 la = vec2(-p_sep, 0.0);
  vec2 lb = vec2(p_sep, 0.0);
  float d1 = length(uv - la) - p_r;
  float d2 = length(uv - lb) - p_r;
  float kk = max(p_k, 0.0001);
  float h = clamp(0.5 + 0.5 * (d2 - d1) / kk, 0.0, 1.0);
  float body = mix(d2, d1, h) - kk * h * (1.0 - h);
  body += p_depth * exp(-(uv.x * uv.x) / max(p_fw * p_fw, 0.00001));

  if (p_mode > 1.5) {
    // The band: a strip across the waist, drawn from the rim inward (reach is where it has got to).
    float dBand = max(abs(uv.x) - p_band, max(body + 0.004, p_reach - abs(uv.y)));
    float mid = 1.0 - smoothstep(0.0, max(p_band, 0.0001), abs(uv.x));
    // No ink on the band: it is thin, and an outline would leave nothing but ink.
    return vec4(mix(c0, c1, mid * mid), fill(dBand) * step(0.0001, p_band));
  }

  if (p_mode > 0.5) {
    // A nucleus in each lobe. They sit at the lobe's centre while the cell is one body and ride round the lobe as
    // the lobes roll apart, mirror images of each other.
    float orbit = p_r * 0.45 * smoothstep(0.0, 0.5 * p_r, p_sep);
    vec2 ca = la + orbit * vec2(cos(p_roll), sin(p_roll));
    vec2 cb = lb + orbit * vec2(-cos(p_roll), sin(p_roll));
    float dn = min(length(uv - ca), length(uv - cb)) - p_mark;
    float shine = clamp(1.0 - length(uv - ((length(uv - ca) < length(uv - cb)) ? ca : cb) - p_mark * vec2(tc * -0.35 + ts * 0.35, ts * 0.35 + tc * 0.35)) / (p_mark * 0.8), 0.0, 1.0);
    shine = mix(step(0.4, shine), shine, smoothstep(0.0, 0.5, EDGE));
    float dm = max(dn, body + p_mark * 0.25);
    return vec4(inked(mix(c0, c1, shine * 0.8), dm), fill(dm / max(p_mark * 2.0, 0.02)));
  }

  float cover = max(fill(body), EDGE * p_bloom * 0.45 * smoothstep(0.0, 0.06, p_r) * halo(max(body, 0.0), 0.1));
  // Membrane at the rim, a wetter body inside, and a bright gleam on each lobe's upper left.
  float rim = smoothstep(0.0, max(p_r * 0.3, 0.001), -body);
  rim = mix(step(0.5, rim), rim, smoothstep(0.0, 0.5, EDGE));
  vec3 col = mix(c2, c0, rim);
  vec2 gl = p_r * vec2(tc * -0.32 + ts * 0.34, ts * 0.32 + tc * 0.34);
  float g1 = clamp(1.0 - length(uv - la - gl) / (p_r * 0.75), 0.0, 1.0);
  float g2 = clamp(1.0 - length(uv - lb - gl) / (p_r * 0.75), 0.0, 1.0);
  float g = pow(max(g1, g2), 2.0);
  g = mix(step(0.3, g), g, smoothstep(0.0, 0.5, EDGE));
  col = mix(col, c1, g * 0.85);
  return vec4(inked(col, body), cover);
}`,
});
