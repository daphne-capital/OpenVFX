import { defineShape } from '../core/index.ts';

// All three passes share the axle line and shrink about the same point on release.
export const cartNocturne = defineShape({
  name: 'cart-nocturne',
  about: 'Light under a slatted handcart, with scurrying, long-tailed shadows between the wheels.',
  params: { layer: 0, count: 3, reach: 0.85, depth: 0.3, wheel: 0.22, height: 0.36, flutter: 0.5, beat: 0, step: 0, shade: 0.1 },
  glsl: `
float plank(vec2 q, vec2 b) {
  vec2 d = abs(q) - b;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - 0.008;
}
float oval(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float pulse = p_flutter * (0.7 * sin(p_beat + PLAY * tau) + 0.3 * sin(p_step * 3.0 + PLAY * 3.0));
  float floorY = -0.32;
  float sill = floorY + p_wheel * 1.94;
  if (p_layer < 0.5) {
    vec2 g = uv - vec2(0.045 * pulse, floorY + 0.035);
    g.x += 0.13 * g.y;
    float radius = p_reach * (0.93 + 0.065 * pulse);
    float edge = oval(g, vec2(radius, p_depth * (1.0 + 0.13 * pulse)));
    float band = oval(g + vec2(0.06, 0.0), vec2(radius * 0.82, p_depth * 0.78));
    float hot = oval(g - vec2(0.12, 0.03), vec2(radius * 0.54, p_depth * 0.54));
    vec3 col = mix(c1, c0, fillw(band, 0.3));
    col = mix(col, c2, fillw(hot, 0.3) * (0.52 + 0.23 * pulse));
    return vec4(inked(col, edge), fillw(edge, 0.4));
  }
  if (p_layer < 1.5) {
    float silhouettes = 2.0;
    float eyes = 2.0;
    for (int i = 0; i < 4; i++) {
      float n = float(i);
      if (n < p_count) {
        float phase = p_step + n * 2.35 + PLAY * tau;
        float twitch = sin(p_beat + n * 2.0 + PLAY * tau);
        float dir = mod(n, 2.0) < 0.5 ? 1.0 : -1.0;
        float span = 0.81 - 1.9 * (p_wheel - 0.17);
        float x = (n - 0.5 * (p_count - 1.0)) * (span / p_count) + (0.13 / p_count) * sin(phase) + 0.028 * pulse;
        float lane = p_count > 1.0 ? dir * max(0.087, p_depth * 0.27) : 0.0;
        float y = floorY - lane - p_depth * (0.09 + 0.065 * cos(phase + n));
        vec2 q = uv - vec2(x, y);
        float scale = (1.39 - 0.175 * p_count) * (1.0 + p_flutter * 0.17 * twitch);
        q.x = (q.x * dir + pulse * q.y * 0.55) / scale;
        q.y /= scale * (1.0 + 0.28 * pulse);
        float back = oval(q - vec2(-0.025, 0.055), vec2(0.106, 0.078));
        float nose = oval(q - vec2(0.072, 0.054), vec2(0.072, 0.046));
        float ear = length(q - vec2(0.048, 0.103 + 0.009 * twitch)) - 0.036;
        float t = clamp((-q.x - 0.092) / 0.153, 0.0, 1.0);
        float curl = 0.045 + t * (0.052 * sin(phase + 5.1 * t) - 0.025);
        float tail = length(q - vec2(-0.092 - 0.153 * t, curl)) - max(mix(0.021, 0.009, t), 0.73 * PIXEL / scale);
        float paw = oval(vec2(abs(q.x + 0.01) - 0.067, q.y + 0.009), vec2(0.032, 0.019));
        silhouettes = min(silhouettes, min(min(back, nose), min(ear, min(tail, paw))) * scale);
        eyes = min(eyes, (length(q - vec2(0.094, 0.067)) - 0.012) * scale);
      }
    }
    vec3 fur = mix(c0, c1, 0.35 + 0.2 * pulse) * p_shade;
    return vec4(mix(fur, c2, fillw(eyes, 0.03)), fillw(silhouettes, 0.1));
  }
  vec2 b = uv - vec2(0.0, sill);
  float h = p_height;
  float f = clamp(b.y / h, 0.0, 1.0);
  vec2 w = vec2(abs(b.x) - 0.556, uv.y - (floorY + p_wheel));
  float r = length(w);
  float rim = abs(r - p_wheel * 0.86) - p_wheel * 0.14;
  vec2 v = vec2(w.x + w.y, w.x - w.y) * 0.707107;
  float spoke = max(min(min(abs(w.x), abs(w.y)), min(abs(v.x), abs(v.y))) - 0.013, r - p_wheel * 0.84);
  float hub = r - p_wheel * 0.29;
  float wheel = min(rim, min(spoke, hub));
  float rail = plank(b - vec2(0.0, 0.01), vec2(0.675, 0.037));
  float handle = plank(rot2(-0.24) * (b - vec2(0.754, 0.075)), vec2(0.19, 0.024));
  float bed = plank(vec2(b.x, b.y - h * 0.5), vec2(0.56 + f * 0.11, h * 0.5));
  float lip = plank(b - vec2(0.0, h), vec2(0.692, 0.032));
  float join = min(abs(b.y - h * 0.35), abs(b.y - h * 0.68));
  float brace = abs(abs(b.x) - (0.435 + 0.08 * f));
  float pin = length(vec2(brace, min(abs(b.y - 0.065), abs(b.y - h + 0.068)))) - 0.015;
  vec3 wood = mix(c1, c0, 0.26 + 0.42 * f);
  wood = mix(wood, c1 * 0.35, fillw(join - 0.009, 0.03));
  wood = mix(wood, c1 * 0.47, fillw(brace - 0.044, 0.08));
  wood = mix(wood, c2, fillw(pin, 0.025));
  wood = mix(wood, c2, fillw(lip, 0.06));
  wood = mix(wood, c1 * 0.45, fillw(min(rail, handle), 0.06));
  vec3 tyre = mix(c1 * 0.32, c2, fillw(abs(r - p_wheel * 0.88) - 0.012, 0.035));
  tyre = mix(tyre, c0, fillw(hub + 0.014, 0.05));
  float body = min(min(rail, handle), min(bed, lip));
  float d = min(body, wheel);
  return vec4(mix(wood, tyre, fillw(wheel, 0.09)), fillw(d, 0.12));
}`,
});
