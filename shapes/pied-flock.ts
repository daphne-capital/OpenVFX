import { defineShape } from '../core/define.ts';

export const piedFlyer = defineShape({
  name: 'pied-flyer',
  about: 'A bird seen from below, with splayed primaries and a pair of pale wing windows.',
  params: { fold: 0, patch: 0.18, shade: 0.1, roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float ax = abs(uv.x);
  float hinge = max(0.0, ax - 0.18);
  float x = ax + hinge * (p_fold + sign(uv.x) * p_roll);
  float y = uv.y;
  // The wrist leads the stroke. The outer feathers swing back on the recovery.
  float wrist = max(x - 0.46, 0.0);
  float arch = 0.31 * x - 1.02 * wrist - hinge * p_fold * 0.32;
  float v = y - arch;
  float finger = 0.5 + 0.5 * cos(51.0 * (v - 0.32 * x));
  float front = 0.17 - 0.24 * wrist;
  float back = -0.23 + 0.14 * x + 0.24 * wrist;
  float tips = 0.93 - 0.11 * finger - 0.44 * abs(v - 0.03);
  float wing = max(max(v - front, back - v), x - tips);
  float body = (length(vec2(ax, (y - 0.015) * 0.34)) - 0.113);
  float head = length(vec2(ax, y - 0.31)) - 0.084;
  float beak = max(ax + (y - 0.46) * 0.5, 0.34 - y);
  float tail = max(max(ax - 0.042 + y * 0.19, y + 0.15), -0.54 - y + 0.042 * cos(32.0 * ax));
  float d = min(min(body, head), min(beak, min(tail, wing)));
  float bar = abs(x - 0.475 + 0.32 * v) - p_patch;
  float windowEdge = max(bar, max(v - front + 0.052, back - v + 0.036));
  vec3 plumage = mix(c0, c1, smoothstep(-0.16, 0.15, v) * 0.82);
  plumage *= p_shade * (0.62 + 0.38 * smoothstep(0.0, 0.55, x));
  // Preserve the paper highlight against both light and dark clouds. A supplied palette uses its own value.
  float peak = max(c2.r, max(c2.g, c2.b));
  vec3 chalk = mix(c2, vec3(peak), 0.92) / max(peak, 0.001);
  vec3 paint = mix(plumage, p_shade < 0.5 ? chalk : c2, fillw(windowEdge, 0.12));
  return vec4(inked(paint, d * 1.75), fillw(d, 0.18));
}`,
});

export const piedCloud = defineShape({
  name: 'pied-cloud',
  about: 'A broken bank of high cloud crossed by a broad travelling shadow.',
  params: { shadow: 0, flow: 0, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y - 0.13 * uv.x);
  vec2 st = q * vec2(2.2, 8.0) + vec2(p_flow, p_grain);
  float billows = vnoise(st) + 0.4 * vnoise(2.4 * st);
  float edge = length(q * vec2(0.97, 1.14)) - 0.69 - 0.41 * (billows - 0.66);
  edge = max(edge, length(q * vec2(1.0, 1.08)) - 0.94);
  float streak = smoothstep(0.65, 1.05, billows + 0.21 * q.y);
  float cover = 1.0 - smoothstep(0.35, 0.89, abs(q.y - (U - 0.5) * 2.7 + 0.12 * billows));
  vec3 sky = mix(c1, c0, smoothstep(-0.64, 0.58, -q.y));
  sky = mix(sky, c2, 0.52 * streak);
  sky *= (0.76 + 0.19 * billows) * (1.0 - 0.79 * p_shadow * cover);
  return vec4(inked(sky, edge * 3.0), fillw(edge, 0.72));
}`,
});
