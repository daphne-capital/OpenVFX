import { defineShape } from '../core/index.ts';

// All four passes share the same local waterline and the same entry and exit points.
export const floePrism = defineShape({
  name: 'floe-prism',
  about: 'A bevelled ice floe with a bent sunbeam, split underwater rays and a broken meniscus.',
  params: { layer: 0, span: 0.48, height: 0.36, bob: 0, drift: 0, fan: 0.44, breadth: 0.04, rays: 4, wave: 0, shine: 1 },
  glsl: `
float floeLine(vec2 q, vec2 a, vec2 b, float wa, float wb) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0);
  return length(q - a - v * t) - mix(wa, wb, t);
}
float floeStar(vec2 q, float r) {
  vec2 d = sqrt(abs(q) / r);
  return (d.x + d.y - 1.0) * r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_drift * 0.22, p_bob);
  vec2 ice = vec2(p_span, p_height);
  float topX = -0.29 + p_drift;
  float bottomX = 0.13 + p_drift;
  vec2 entry = vec2(topX, 0.83 + 0.18 * topX) * ice;
  vec2 exitPt = vec2(bottomX, max(-0.84 - 0.34 * bottomX, -0.88 + 0.66 * bottomX)) * ice;
  vec2 source = vec2(entry.x - 0.40 + p_drift, 0.86);
  float w = p_breadth;
  if (p_layer < 0.5) {
    float t = clamp((q.y - entry.y) / (source.y - entry.y), 0.0, 1.0);
    float d = floeLine(q, entry, source, w * 0.75, w * 1.6);
    float edge = max(d, q.y - 0.85 + 0.09 * t * t);
    float shaft = fillw(edge, w) * (1.0 - smoothstep(0.38, 0.92, t));
    float rim = fillw(d + w * (0.54 + t * 0.73), w * 0.35);
    if (EDGE < 0.2) shaft = fillw(d + w * t * t * 1.9, w);
    return vec4(mix(c0, c1, rim), shaft + EDGE * 0.32 * halo(max(d, 0.0), w * 3.0) * (1.0 - t));
  }
  if (p_layer < 1.5) {
    float a = 0.0;
    vec3 col = c0;
    for (int i = 0; i < 7; i++) {
      float j = float(i);
      if (j < p_rays) {
        float f = j / (p_rays - 1.0);
        float pitch = p_fan / (p_rays - 1.0);
        float bend = sin(2.4 * j + p_wave) * min(0.036, pitch * 0.16);
        vec2 pt = vec2(exitPt.x + 0.21 + (f - 0.5) * p_fan + bend, -0.79 + min(0.11, pitch * 0.45) * cos(j * 3.8 + p_wave));
        float t = clamp((exitPt.y - q.y) / (exitPt.y - pt.y), 0.0, 1.0);
        float wid = min(w, pitch * 0.32) * (1.07 + 0.23 * cos(j * 3.8 + p_wave));
        float d = floeLine(q, exitPt, pt, 0.34 * wid, wid);
        float alpha = fillw(d + wid * smoothstep(0.51, 1.0, t), w * 0.45);
        if (EDGE > 0.2) alpha = (fillw(d, w) + 0.24 * halo(max(d, 0.0), w * 2.0)) * (1.0 - smoothstep(0.25, 1.0, t));
        vec3 ray = mix(mix(c0, c1, min(f * 2.0, 1.0)), c2, max(0.0, 2.0 * f - 1.0));
        col = mix(col, ray, step(a, alpha));
        a = max(a, alpha);
      }
    }
    return vec4(col, min(a, 1.0));
  }
  if (p_layer < 2.5) {
    vec2 z = q / ice;
    float left = -0.95 + 0.23 * z.y;
    float right = 0.96 - 0.14 * z.y;
    float cap = min(0.83 + 0.18 * z.x, 0.82 - 0.48 * z.x);
    float keel = max(-0.84 - 0.34 * z.x, -0.88 + 0.66 * z.x);
    float cut = max(max(left - z.x, z.x - right), max(z.y - cap, keel - z.y));
    cut = max(cut, max(-z.x - 0.89 * z.y - 1.15, z.x - 0.70 * z.y - 1.12));
    float d = cut * min(p_span, p_height);
    float lip = 0.23 + abs(z.x + 0.14) * 0.28;
    float bevel = z.y - lip;
    float facet = step(0.0, z.x + 0.14 + 0.17 * (z.y - 0.23));
    float shard = step(0.0, z.x - 0.52 * z.y - 0.46);
    float slice = step(0.0, z.x + 0.63 * z.y + 0.58);
    vec3 body = mix(c1, c0, 0.18 + facet * 0.61 - shard * 0.29 + (1.0 - slice) * 0.34);
    body = mix(body, c2, 0.23 * smoothstep(-0.70, 0.30, z.y));
    body = mix(body, mix(c0, c2, 0.62 + 0.26 * step(z.x * 0.48 + 0.59, z.y)), step(0.0, bevel));
    body = mix(body, c1, 0.40 * step(uv.y, 0.0));
    float glint = max(fillw(abs(bevel) * p_height - 0.011, 0.02), fillw(abs(d + 0.022) - 0.009, 0.02));
    float fissure = min(floeLine(z, vec2(-0.66, 0.64), vec2(-0.42, 0.17), 0.026, 0.015), floeLine(z, vec2(-0.42, 0.17), vec2(-0.5, -0.22), 0.015, 0.001));
    body = mix(body, c2, max(glint, fillw(fissure * p_height, 0.01)) * 0.87);
    return vec4(inked(body, d), fillw(d, 0.11));
  }
  if (p_layer < 3.5) {
    float line = floeLine(q, entry, exitPt, w * 0.73, w * 0.38);
    float star = min(floeStar(q - entry, p_shine * 0.14), floeStar(q - exitPt, 0.09 * p_shine));
    float beam = fillw(line, w);
    float flare = fillw(star, 0.045);
    float bloom = halo(length(q - entry), 0.19 * p_shine) + halo(length(q - exitPt), 0.14 * p_shine);
    return vec4(mix(mix(c0, c1, beam), c2, flare), min(1.0, max(beam, flare) + EDGE * bloom * 0.68));
  }
  float water = 1.0;
  for (int i = 0; i < 3; i++) {
    float j = float(i);
    float r = p_span + 0.07 + j * 0.11 + 0.03 * sin(p_wave - j);
    vec2 pos = vec2(q.x / r, uv.y / (r * 0.16));
    float ellipse = abs(length(pos) - 1.0) * r / max(1.0, length(vec2(pos.x, pos.y * 6.25)));
    float arc = cos(pos.x * (7.0 + j) + p_wave - 2.0 * j + pos.y * 2.8);
    float width = (0.011 - j * 0.0015) * (arc + 0.30);
    float ring = max(ellipse - width, min(uv.y, p_span - abs(q.x)));
    water = min(water, ring);
  }
  float seam = abs(uv.y + 0.008 * sin(uv.x * 24.0 + p_wave)) - 0.012;
  water = min(water, max(seam, abs(q.x) - p_span - 0.14));
  return vec4(mix(c0, c1, smoothstep(-0.6, 0.6, cos(q.x * 13.0 + p_wave))), fillw(water, 0.025));
}`,
});
