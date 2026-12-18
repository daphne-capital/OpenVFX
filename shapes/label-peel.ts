import { defineShape } from '../core/define.ts';

/** All passes share the same die cut. The fold starts at the upper right. */
export const labelPeel = defineShape({
  name: 'label-peel',
  about: 'A printed sticker, rolling paper back and worn adhesive footprint.',
  params: { pass: 0, halfHeight: 0.37, front: 0.7, slope: 0.3, curl: 0.14, bars: 14, wear: 0.45, dry: 0, lift: 0, release: 0 },
  glsl: `float cutLabel(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float h = p_halfHeight;
  vec2 box = vec2(0.7, h);
  float d = cutLabel(uv, box, 0.067);
  float y = uv.y / h;
  float edge = p_front - p_slope * uv.y + 0.036 * (1.0 - y*y);
  float across = edge - uv.x;
  float r = p_curl;
  if (p_pass < 0.5) {
    // The glue has a scuffed rim and broken islands rather than a second print.
    vec2 st = uv * vec2(8.0, 13.0) + PLAY * 19.0;
    float grit = vnoise(st * 3.2);
    float tooth = 0.6 * vnoise(st) + 0.4 * grit;
    float rim = smoothstep(-0.14, 0.0, d);
    float scar = d + p_wear * (tooth - 0.35) * (0.04 + 0.14 * rim);
    float breakup = 0.62 * vnoise(st * 0.48) + 0.38 * tooth;
    scar = max(scar, p_dry - 0.83 + (breakup - 0.5) * 1.1 + 0.25 * rim);
    float scuff = smoothstep(0.53, 0.76, tooth) * (0.27 + 0.73 * rim);
    vec3 glue = mix(c0, c1, 0.3 + 0.13 * tooth);
    float matte = (glue.r + glue.g + glue.b) / 3.0;
    glue = mix(glue, vec3(matte), 0.69);
    glue *= 0.65 + 0.09 * tooth + p_wear * (0.12 * (grit - 0.5) - 0.38 * scuff);
    glue = mix(glue, c2, 0.15 * rim * smoothstep(0.4, 0.64, grit));
    glue *= 1.0 - 0.46 * (1.0 - p_release) * fillw(abs(across + 0.025) - 0.065, 0.36);
    return vec4(glue, fillw(scar, 0.28));
  }
  if (p_pass < 1.5) {
    float face = max(d, -across);
    vec2 q = vec2(uv.x, y * 0.37);
    float frame = stroke(d + 0.058, 0.017);
    float band = fillw(q.x + 0.185, 0.22);
    vec3 paper = mix(c0, c1, band);
    paper = mix(paper, c2, frame);
    vec2 seal = q + vec2(0.414, 0.0);
    float ring = length(seal);
    float star = ring - 0.11 - 0.032 * cos(5.0 * atan(seal.y, seal.x) - 1.57);
    paper = mix(paper, c2, max(stroke(ring - 0.175, 0.019), fillw(star, 0.15)));
    float rule = min(cutLabel(q - vec2(0.215,0.2), vec2(0.335,0.035),0.012),
                     cutLabel(q - vec2(0.08,0.102), vec2(0.20,0.014),0.008));
    float code = cutLabel(q - vec2(0.23,-0.102), vec2(0.35,0.121),0.005);
    float index = (q.x + 0.12) * p_bars / 0.7;
    float bar = abs(fract(index) - 0.5) - 0.16 - 0.22 * hash21(vec2(floor(index), PLAY));
    float printD = min(rule, max(code, bar * 0.7 / p_bars));
    paper = mix(paper, c1 * 0.5, fillw(printD, 0.07));
    paper *= 0.98 - 0.42 * fillw(across - 1.65 * r, 0.55);
    return vec4(inked(paper, face), fillw(face, 0.32));
  }
  // Project the reverse of the loosened paper onto the cylindrical lip.
  vec2 anchor = vec2(-0.72, 0.0);
  vec2 p = anchor + (uv - anchor - vec2(0.07,0.17) * p_lift) / max(0.001, 1.0 - p_release);
  float v = (p.y - 0.38 * r) / (h + 0.22 * r);
  float seam = p_front - p_slope * v*h + 0.036 * (1.0 - v*v);
  float x = (p.x - seam) / r + 0.46;
  float cap = (abs(v) - 1.0) * (h + 0.22 * r);
  float roll = length(vec2(x*r, max(cap, 0.0) * 2.55)) - r;
  float available = 0.7 - seam;
  roll = max(roll, (0.46 - x) * r - 1.55 * available);
  roll = max(roll, -available);
  float gleam = 1.0 - smoothstep(0.0, 0.78, abs(x - 0.23));
  vec3 back = mix(c0, c1, gleam * 0.88);
  back = mix(back, c2, smoothstep(0.5, 1.0, -x) * 0.82);
  back *= 0.61 + 0.39 * (1.0 - x*x);
  float end = length(vec2(x, (v + 1.0) * h * 2.6 / r));
  back = mix(back, c2 * 0.48, fillw((end - 0.91) * r, 0.13));
  back = mix(back, c1, stroke((end - 0.61) * r, 0.016));
  return vec4(inked(back, roll * 1.8), fillw(roll, 0.22));
}`,
});
