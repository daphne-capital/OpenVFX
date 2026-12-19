import { defineShape } from '../core/define.ts';

/** The grain, exposed fibres and reflection share the same bowed cutting line. */
export const cutLeather = defineShape({
  name: 'cut-leather',
  about: 'A punched leather strap, its raw skived edge and the light that follows the cut.',
  params: { pass: 0, bow: 0.14, depth: 0.49, bevel: 0.085, stitches: 14, grain: 1, head: 0, reach: 0.37, ray: 0.21, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_bow * x * x;
  float h = p_depth * 0.5;
  // The lifted tip is round; the opposite end is square off the knife.
  vec2 q = vec2(x, y - h);
  float corner = mix(h * 0.92, 0.04, step(0.0, x));
  vec2 box = abs(q) - vec2(0.83, h) + corner;
  float edge = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - corner;
  if (p_pass < 0.5) {
    float hole = length(q - vec2(-0.83 + h, 0.0)) - h * 0.28;
    float d = max(edge, -hole);
    vec2 leather = vec2(x * 31.0, y * 43.0) + p_grain;
    float pores = vnoise(leather + vnoise(leather * 0.46) * 1.7);
    float shade = 0.25 + 0.27 * (q.y / h) + 0.26 * pores;
    vec3 face = mix(c0, c1, clamp(shade, 0.0, 1.0)) * (0.53 + 0.2 * pores);
    face *= 1.0 - 0.36 * stroke(hole - 0.018, 0.025);
    face = mix(face, c1, 0.7 * stroke(edge + 0.035, 0.016));
    // Recessed awl marks behind short slanted lengths of waxed thread.
    float pitch = (1.49 - h) / p_stitches;
    vec2 seam = vec2(x + 0.71 - h, y - p_depth + 0.094);
    float run = fillw(max(-seam.x, seam.x - pitch * p_stitches), 0.03);
    seam.x = (fract(seam.x / pitch) - 0.5) * pitch;
    seam.y -= seam.x * 0.28;
    float thread = length(vec2(max(abs(seam.x) - 0.27 * pitch, 0.0), seam.y));
    face *= 1.0 - 0.54 * run * fillw(thread - 0.025, 0.022);
    face = mix(face, c2, run * fillw(thread - max(0.011, PIXEL * 0.51), 0.016));
    return vec4(inked(face, d * 2.7), fillw(d, 0.1));
  }
  if (p_pass < 1.5) {
    float fibre = vnoise(vec2(125.0 * x + y * 46.0, 15.0 * y + p_grain));
    float cut = max(edge, y - p_bevel * (0.86 + 0.24 * fibre));
    float inner = smoothstep(0.0, p_bevel, y);
    vec3 nap = mix(c0, c1, 0.22 + 0.58 * fibre) * (0.71 + 0.29 * inner);
    nap = mix(nap, c2, 0.74 * stroke(y - p_bevel * 0.86, 0.017));
    return vec4(inked(nap, cut * 3.8), fillw(cut, 0.045));
  }
  if (p_shine <= 0.0) return vec4(c0, 0.0);
  float dx = x - p_head;
  float dy = y - p_bevel * 0.83;
  if (p_pass < 2.5) {
    float span = abs(dx) / (p_reach * (dx < 0.0 ? 1.25 : 0.74));
    float taper = max(0.0, 1.0 - span * span);
    float band = max(max(edge, abs(dy) - p_bevel * taper * 0.64 * p_shine), (span - 1.0) * p_reach);
    vec3 streak = mix(c0, c1, taper);
    streak = mix(streak, c2, taper * stroke(dy, 0.035));
    return vec4(streak, fillw(band, 0.036));
  }
  // A pin of light splits into unequal, concave rays across the cut.
  vec2 r = abs(vec2(dx + dy * 0.24, dy));
  float radius = p_ray * p_shine;
  float pin = pow(sqrt(r.x * 1.4) + sqrt(r.y), 2.0) - radius;
  float star = fillw(pin * 0.55, 0.035);
  float bloom = EDGE * 0.68 * halo(length(r), max(0.001, radius * 0.85));
  float point = fillw((pin + radius * 0.32) * 0.55, 0.018);
  return vec4(mix(mix(c0, c1, star), c2, point), max(star, bloom));
}`,
});
