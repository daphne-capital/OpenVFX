import { defineShape } from '../core/index.ts';

export const dustShaft = defineShape({
  name: 'dust-shaft',
  about: 'A slanting shaft of light tapering up from a pool on the stage.',
  params: { lean: 0.35, aperture: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = uv.y / 0.9;
  float x = uv.x + 0.5 * p_lean * h;
  float radius = mix(0.455, 0.066, h) * p_aperture;
  float d = max(abs(x) - radius, abs(uv.y - 0.45) - 0.45);
  float lane = x / max(radius, 0.01);
  float light = 1.0 - smoothstep(0.0, 1.0, abs(lane));
  vec3 tint = mix(c1, c0, light * 0.5 + h * 0.5);
  if (EDGE < 0.2) {
    float band = min(abs(lane + 0.73) - 0.07, abs(lane - 0.24) - 0.41);
    return vec4(tint, fillw(max(d, band * radius), 0.2));
  }
  float falloff = 1.0 - smoothstep(0.77, 1.0, h);
  return vec4(tint, fillw(d, 0.24) * falloff * (0.52 + 0.48 * light));
}`,
});

// A powder deposit viewed straight on. The same footprint can catch a pool of light
// or keep the tracks of a palm and four splayed fingers after the dust clears.
export const powderPrint = defineShape({
  name: 'powder-print',
  about: 'A shallow lit oval or a broken chalk impression under a dust puff.',
  params: { print: 0, spread: 1 },
  glsl: `float digitDist(vec2 q, vec2 a, vec2 b, float r) {
  vec2 ab = b - a;
  float t = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(q - a - t * ab) - r * (1.0 - 0.13 * t);
}
vec4 shape(vec2 uv) {
  vec2 q = uv / max(0.01, p_spread);
  float grain = vnoise(42.0 * q + 19.0 * PLAY);
  float pool = (length(q * vec2(1.0, 4.4)) - 0.83) * 0.23;
  float palm = (length((q + vec2(0.0, 0.21)) * vec2(1.04, 0.94)) - 0.385);
  palm = min(palm, digitDist(q, vec2(-0.27,-0.24), vec2(-0.61,0.09), 0.108));
  palm = min(palm, digitDist(q, vec2(-0.27,0.22), vec2(-0.38,0.66), 0.082));
  palm = min(palm, digitDist(q, vec2(-0.08,0.25), vec2(-0.10,0.79), 0.087));
  palm = min(palm, digitDist(q, vec2(0.11,0.22), vec2(0.17,0.68), 0.082));
  palm = min(palm, digitDist(q, vec2(0.29,0.15), vec2(0.42,0.47), 0.071));
  palm += 0.046 * (grain - 0.46);
  float d = min(pool + smoothstep(0.42, 1.0, p_print) * 0.32,
                palm + (1.0 - smoothstep(0.0, 0.62, p_print)) * 0.52);
  float crease = abs(q.y + 0.13 + 0.22 * q.x + 0.75 * q.x * q.x + 0.024 * grain);
  float cut = smoothstep(0.005, 0.028, crease) + smoothstep(0.12, 0.32, abs(q.x));
  float dust = smoothstep(0.13, 0.31, grain) * min(1.0, cut);
  float mask = mix(1.0, dust, p_print);
  vec3 surface = mix(c1, c0, smoothstep(-0.02, 0.09, -d));
  return vec4(inked(surface, d), fillw(d, 0.14) * mask);
}`,
});
