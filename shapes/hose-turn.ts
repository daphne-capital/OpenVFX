import { defineShape } from '../core/define.ts';

// A turn is one high circle and two low arcs. Their common normals at the
// joins keep both reflections continuous, even as the bend tightens.
export const hoseTurn = defineShape({
  name: 'hose-turn',
  about: 'Transparent coiled tubing with a pressure front and fluted couplings.',
  params: {
    turns: 3, pitch: 2.5, bend: 0.92, bore: 0.16, phase: 0, surge: 0.25,
    length: 0.2, layer: 0, span: 4.3, height: 1.6,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pt = uv * vec2(p_span, p_height);
  float halfPitch = 0.5 * p_pitch;
  float end = halfPitch * p_turns;
  float sn = sin(p_bend);
  float cs = cos(p_bend);
  float radius = 1.0 + halfPitch / sn;
  float base = (radius - 1.0) * cs - radius;
  pt.y += 0.5 * (1.0 + base);
  float beyond = abs(pt.x) - end;
  float w = p_bore;
  float art = min(0.24, PIXEL * p_height);
  w = max(w, 1.12 * art);
  if (p_layer > 1.5) {
    // Cylindrical ferrule with a crimp, two flanges and a dark mouth.
    vec2 q = vec2(beyond - 0.28, pt.y - base);
    float rib = max(1.0 - smoothstep(0.026, 0.05, abs(abs(q.x) - 0.15)),
                    1.0 - smoothstep(0.014, 0.034, abs(q.x + 0.045)));
    float h = (1.16 + 0.29 * rib) * w;
    float d = max(abs(q.x) - 0.23, abs(q.y) - h);
    float v = q.y / max(h, 0.001);
    vec3 metal = mix(c1, c0, 0.33 + 0.29 * v + 0.26 * rib);
    metal = mix(metal, c2, 0.84 * (1.0 - smoothstep(0.05, 0.24, abs(v - 0.43))));
    metal = mix(metal, c1, smoothstep(0.174, 0.19, q.x));
    return vec4(inked(metal, d * 1.6), fillw(d / p_height, 0.07));
  }
  float cell = clamp(floor((pt.x + end) / p_pitch), 0.0, p_turns - 1.0);
  vec2 q = pt - vec2((cell + 0.5) * p_pitch - end, 0.0);
  float top = 3.14159265 - p_bend;
  float arc = radius * p_bend;
  float total = 2.0 * (top + arc);
  float angle = clamp(atan(-q.x, q.y + 0.00001), -top, top);
  vec2 normal = vec2(-sin(angle), cos(angle));
  float dist = length(q - normal);
  float side = dot(q - normal, normal);
  float along = arc + top + angle;
  // The outgoing leg passes over the incoming one at the crossing.
  for (int i = 0; i < 2; ++i) {
    float hand = float(i) * 2.0 - 1.0;
    vec2 delta = q - vec2(hand * halfPitch, base + radius);
    float a = clamp(atan(-hand * delta.x, -delta.y + 0.00001), 0.0, p_bend);
    vec2 n = vec2(-hand * sin(a), -cos(a));
    vec2 diff = delta - radius * n;
    float gap = length(diff);
    if (gap < dist || (i == 1 && gap < w)) {
      dist = gap;
      side = -dot(diff, n);
      normal = -n;
      along = i == 0 ? radius * a : total - radius * a;
    }
  }
  if (beyond > 0.0) {
    dist = max(abs(pt.y - base), beyond - 0.34);
    side = pt.y - base;
    normal = vec2(0.0, 1.0);
    along = pt.x < 0.0 ? -beyond : total + beyond;
  }
  float travel = (cell + along / total) * 0.75 - p_phase;
  float wave = abs(fract(travel + 0.5) - 0.5);
  float front = 1.0 - smoothstep(0.0, p_length, wave);
  w *= 1.0 + p_surge * front * (1.0 - smoothstep(-0.32, 0.05, beyond));
  float v = side / max(w, 0.001);
  float light = dot(normal, vec2(-0.53, 0.85));
  if (p_layer > 0.5) {
    float fluid = 0.56 * w * sqrt(max(0.0, 1.0 - wave * wave / (p_length * p_length)));
    float d = max(dist - fluid, beyond - 0.08);
    float bright = smoothstep(0.4, 0.98, front) * (0.28 + 0.30 * v * light);
    vec3 dye = mix(c1, c0, 0.56 + 0.44 * front);
    dye = mix(dye, c2, bright);
    return vec4(dye, fillw(d / p_height, 0.04) * smoothstep(0.0, 0.025, p_length - wave));
  }
  float d = dist - w;
  float rim = smoothstep(0.32, 0.68, abs(v));
  float stripe = 1.0 - smoothstep(0.05, 0.24, abs(v - 0.64 * sign(light)));
  float glint = stripe * (0.32 + 0.68 * abs(light));
  vec3 wall = mix(c1, c0, 0.45 + 0.44 * light * v);
  wall = mix(wall, c2, glint);
  float film = EDGE > 0.2 ? 0.16 + 0.13 * front : 0.0;
  float opacity = mix(film, 1.0, max(rim, glint));
  if (EDGE <= 0.2) opacity = step(max(0.0, min(0.36, 1.0 - art / max(w, 0.001))), abs(v));
  return vec4(inked(wall, d * 2.4), fillw(d / p_height, 0.06) * opacity);
}`,
});
