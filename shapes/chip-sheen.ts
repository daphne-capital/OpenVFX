import { defineShape } from '../core/index.ts';

// All three passes use the same local projection, including when the tokens are hidden.
export const chipSheen = defineShape({
  name: 'chip-sheen',
  about: 'A bank of bevelled counters under a travelling softbox reflection.',
  params: { pass: 0, count: 3, arch: 0.21, hole: 0, slant: 0.38, span: 0.32, travel: 0, cut: 8 },
  glsl: `vec4 shape(vec2 uv) {
  float pitch = 1.92 / p_count;
  float slot = clamp(floor(uv.x / pitch + p_count * 0.5), 0.0, p_count - 1.0);
  float x = (slot + 0.5 - 0.5 * p_count) * pitch;
  float outside = abs(x) / (0.96 - 0.5 * pitch);
  float radius = pitch * (0.485 - 0.055 * outside);
  vec2 q = (uv - vec2(x, p_arch * (outside - 0.5))) / radius;
  q.y /= 0.91;
  float r = length(q);
  float edge = r - 1.0;
  if (p_hole > 0.0) edge = max(edge, p_hole - r);
  float d = edge * radius;
  vec2 n = q / max(r, 0.001);
  float facing = dot(n, vec2(-0.6, 0.8));
  float angle = atan(q.y, q.x + 0.0001) + 0.7 * slot + PLAY;
  float facet = cos(angle * p_cut);
  float rim = smoothstep(0.70, 0.74, r);
  float metal = smoothstep(0.01, 0.14, p_hole);
  if (p_pass < 0.5) {
    float top = smoothstep(-1.0, 1.0, q.y - 0.32 * q.x);
    vec3 face = mix(c1, c0, 0.24 + 0.68 * top);
    float inlay = smoothstep(0.22, 0.34, facet) * rim;
    float rail = stroke((r - 0.66) * radius, 0.052 * radius);
    float diamond = abs(q.x) + 0.78 * abs(q.y);
    float stamp = fillw((diamond - 0.255) * radius, 0.15 * radius);
    vec3 chip = mix(face, c2, max(inlay, max(rail, stamp)));
    float reflected = 0.5 + 0.5 * cos(2.0 * angle + 0.6 + 3.0 * r);
    vec3 band = mix(c1, c0, reflected);
    band = mix(band, c2, smoothstep(0.63, 1.0, reflected));
    vec3 paint = mix(chip, band, metal);
    float bevel = smoothstep(-0.135, -0.075, edge);
    float light = 0.5 + 0.5 * facing * sign(r - 0.5 * (1.0 + p_hole));
    paint = mix(paint, mix(c1, c2, light), 0.84 * bevel);
    return vec4(inked(paint, d * 2.5), fillw(d, radius));
  }
  // The reflection is continuous in screen space but refracts on each rolled lip.
  float v = uv.x - p_slant * uv.y - p_travel;
  v += 0.055 * n.x * smoothstep(-0.16, 0.0, edge);
  float t = v / p_span;
  float mask = fillw(d, radius);
  if (p_pass < 1.5) {
    float soft = 1.0 - smoothstep(0.0, 1.0, abs(t));
    float streak = 1.0 - smoothstep(0.035, 0.23, abs(t + 0.14));
    float echo = 1.0 - smoothstep(0.01, 0.11, abs(t - 0.52));
    vec3 shine = mix(c1, c0, 0.36 + 0.64 * soft);
    float a = 0.66 * soft + 0.24 * streak + 0.26 * echo;
    if (EDGE < 0.2) {
      a = max(step(abs(t), 0.255), step(abs(t - 0.49), 0.085));
      shine = mix(c1, c0, smoothstep(0.79, 0.995, soft));
    }
    return vec4(shine, a * mask);
  }
  float lip = stroke((edge + 0.085) * radius, 0.078 * radius);
  float catchLight = 1.0 - smoothstep(0.03, 0.62, abs(t));
  if (EDGE < 0.2) catchLight = step(abs(t), 0.27);
  return vec4(mix(c1, c0, catchLight), lip * catchLight * mask);
}`,
});
