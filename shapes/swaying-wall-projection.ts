import { defineShape } from '../core/define.ts';

// All three passes share the same oblique light cut. The wall can be removed without
// changing where either edge of the projected silhouette falls.
export const wallProjection = defineShape({
  name: 'swaying-wall-projection',
  about: 'Raking light on masonry and two focal planes of a swaying cast shadow.',
  params: { pass: 0, count: 6, reach: 1, breadth: 1, form: 0, swing: 0.2, lean: 0, phase: 0, blur: 0.04, depth: 1, cut: 1 },
  glsl: `float blade(vec2 q, vec2 axis, float width) {
  float t = dot(q, axis) / dot(axis, axis);
  float mid = clamp(t, 0.0, 1.0);
  return length(q - axis * mid) - width * (1.0 - abs(mid * 2.0 - 1.0) * abs(mid * 2.0 - 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - 0.09 * uv.y, uv.y + 0.095 * uv.x);
  float frame = max(abs(q.x) - 0.83, abs(q.y) - 0.81 * p_cut);
  float mask = fillw(frame, 0.38);
  vec2 tile = (uv + vec2(0.06, 0.12)) * vec2(1.62, 3.9);
  tile.x += mod(floor(tile.y), 2.0) * 0.5;
  vec2 seam = (0.5 - abs(fract(tile) - 0.5)) / vec2(1.62, 3.9);
  float joint = min(seam.x, seam.y);
  float mortar = fillw(joint - max(0.011, PIXEL * 0.26), 0.055);
  float grain = hash21(floor(tile) + vec2(5.0, 8.0));
  float lip = fillw(abs(seam.y - 0.019) - 0.006, 0.044) * step(0.5, fract(tile.y));
  float relief = (0.80 + 0.18 * grain + 0.12 * lip) * (1.0 - 0.25 * mortar);
  if (p_pass < 0.5) {
    float sun = clamp(0.48 + 0.48 * uv.y - 0.29 * uv.x, 0.0, 1.0);
    vec3 wall = mix(mix(c1, c0, smoothstep(0.0, 0.58, sun)), c2, smoothstep(0.42, 1.0, sun));
    return vec4(inked(wall * relief, frame * 3.5), mask);
  }
  float y = q.y + 0.81;
  float spacing = 1.66 / p_count;
  float angle = U * 6.2831853 + p_phase;
  float drift = p_swing * (0.78 * sin(angle) + 0.22 * sin(2.0 * angle + 0.45));
  float pen = p_pass < 1.5 ? p_blur : 0.0;
  vec2 pt = vec2(q.x - pen * 0.94, y + pen * 0.42);
  float d = 0.0;
  if (p_form < 1.5) {
    d = pt.y - (0.19 + 0.035 * q.x);
  } else {
    d = pt.y - 0.065;
  }
  for (int i = 0; i < 8; ++i) {
    float n = float(i);
    if (n < p_count) {
      float r = hash21(vec2(n + 1.0, p_phase + 2.0));
      float s = hash21(vec2(n + 3.0, p_phase + 5.0));
      float base = (n + 0.5) * spacing - 0.83;
      if (p_form > 2.5) { base *= 0.90; }
      float h = (0.86 + 0.51 * r - 0.17 * abs(base)) * p_reach;
      float flex = drift + p_swing * 0.26 * sin(angle + 3.0 * base) + p_lean;
      // Foreshorten outward travel at the edges of the pool of light.
      float room = 0.83 - sign(flex) * base;
      if (p_form > 2.5) { room -= 0.36 * spacing * p_breadth; }
      flex *= smoothstep(0.0, 0.35 + abs(flex) * 0.22, room);
      float t = clamp(pt.y / h, 0.0, 1.0);
      float x = pt.x - base - flex * t * (0.7 + 0.3 * t);
      float w = spacing * p_breadth;
      float edge = 1.0;
      if (p_form < 0.5) {
        // A broad spearhead, barbed shoulders and a narrow shaft above the rail.
        float end = (t - 0.56) / 0.44;
        float shaft = max(abs(x) - 0.103 * w, pt.y - h * 0.62);
        float spear = max(abs(x) - w * 0.36 * (1.0 - end), max(h * 0.56 - pt.y + abs(x) * -0.52, pt.y - h));
        float band = max(abs(x) - 0.19 * w, abs(pt.y - h * 0.45) - 0.027);
        edge = min(shaft, min(spear, band));
      } else if (p_form < 1.5) {
        float skew = (s - 0.5) * spacing * 0.87;
        float tooth = abs(x - skew * t) - w * (1.0 - t) * 0.92;
        edge = max(tooth, pt.y - h);
      } else {
        float bend = (s - 0.5) * 0.22;
        float stem = x - bend * (t * t - t);
        edge = max(abs(stem) - 0.017 * p_breadth, pt.y - h);
        float hand = mod(n, 2.0) * 2.0 - 1.0;
        edge = min(edge, blade(vec2(stem, pt.y - 0.25 * h), vec2(hand * w * 0.57, 0.24 * h), 0.19 * w));
        edge = min(edge, blade(vec2(stem, pt.y - 0.48 * h), vec2(-hand * w * 0.49, 0.25 * h), 0.17 * w));
        if (p_form < 2.5) {
          edge = min(edge, blade(vec2(stem, pt.y - 0.69 * h), vec2(hand * w * 0.41, 0.27 * h), 0.15 * w));
          edge = min(edge, blade(vec2(stem, pt.y - 0.88 * h), vec2(-hand * w * 0.23, 0.26 * h), 0.14 * w));
        } else {
          vec2 head = vec2(x, pt.y - h);
          float polar = atan(head.y, head.x + 0.00001) + 0.9 * r + 0.32 * drift;
          float petals = w * (0.295 + 0.084 * cos(6.0 * polar));
          edge = min(edge, length(head) - petals);
        }
      }
      d = min(d, edge);
    }
  }
  float feather = max(0.002, pen + 0.22 * p_blur);
  float a = EDGE > 0.2 ? 1.0 - smoothstep(-feather, feather, d - 0.48 * pen) : fillw(d - 0.65 * pen, 0.09);
  vec3 shade = mix(c1, c0, clamp(0.24 + y * 0.49, 0.0, 1.0));
  shade = mix(shade, c2, smoothstep(0.9, 1.6, y) * 0.48);
  float transmission = p_pass < 1.5 ? 0.63 : 0.20;
  return vec4(shade * relief * pow(transmission, p_depth), mask * a);
}`,
});
