import { defineShape } from '../core/index.ts';

export const mortarBowl = defineShape({
  name: 'mortar-bowl',
  about: 'A stone mixing bowl with a turned foot, hollow rolled lip and leaning pestle.',
  params: { lean: 0.66 },
  glsl: `float oval(vec2 p, vec2 r) {
  return (length(p / r) - 1.0) * min(r.x, r.y);
}
vec4 shape(vec2 uv) {
  uv = uv * 1.17 - vec2(0.0, 0.18);
  uv.y = max(0.1, uv.y) + min(0.0, uv.y - 0.1) * 0.86;
  vec2 q = vec2(abs(uv.x), uv.y);
  float foot = length(max(abs(uv + vec2(0.0, 0.55)) - vec2(0.395, 0.028), 0.0)) - 0.055;
  float bowl = max(oval(uv - vec2(0.0, 0.34), vec2(0.81, 0.89)), uv.y - 0.36);
  float rim = oval(uv - vec2(0.0, 0.36), vec2(0.88, 0.171));
  float lip = max(q.x - 0.88, abs(q.y - 0.31) - 0.05);
  float roll = min(min(rim, lip), oval(uv - vec2(0.0, 0.255), vec2(0.88, 0.165)));
  float inside = oval(uv - vec2(0.0, 0.37), vec2(0.767, 0.109));
  vec2 h = uv - vec2(0.13, 0.29);
  vec2 stick = vec2(p_lean, 0.80) - vec2(0.13, 0.29);
  float t = clamp(dot(h, stick) / dot(stick, stick), 0.0, 1.0);
  float pestle = max(length(h - stick * t) - (0.078 + 0.05 * t * t), 0.37 - uv.y - 0.109 * sqrt(max(0.0, 1.0 - uv.x * uv.x / 0.588)));
  float d = min(min(foot, bowl), min(roll, pestle));
  float grain = vnoise(uv * 25.0 + PLAY * 4.0);
  vec3 stone = mix(c1, c0, 0.32 + 0.38 * smoothstep(-0.7, 0.7, -uv.x) + 0.11 * grain);
  vec3 col = stone * (0.42 + 0.28 * smoothstep(-0.48, 0.2, uv.y));
  if (foot < 0.0) col = stone * (uv.y < -0.57 ? 0.48 : 0.87);
  if (bowl < 0.0) {
    float bevel = smoothstep(0.61, 0.76, -uv.x - 0.36 * uv.y * uv.y);
    col = mix(col, c0, bevel * 0.59);
    if (uv.y < -0.42 + uv.x * uv.x * 0.46) col *= 0.66;
  }
  if (roll < 0.0) col = mix(stone * 0.88, c2, 0.48);
  if (rim < 0.0) col = mix(c0, c2, 0.70 - 0.24 * uv.x);
  if (inside < 0.0) col = c1 * 0.3;
  if (pestle < 0.0) {
    float side = dot(h, normalize(vec2(-stick.y, stick.x)));
    col = mix(c1, c0, smoothstep(-0.08, 0.04, side));
    if (side > 0.046 && t > 0.14) col = mix(col, c2, 0.52);
  }
  return vec4(inked(col, d), fillw(d, 0.16));
}`,
});

// Fold the ten equal segments onto one tip-to-valley edge. Clamping the
// projection rounds the joins without a seam where the path closes.
export const mortarStar = defineShape({
  name: 'mortar-star',
  about: 'Hollow five-point star with a travelling reflection and a luminous edge.',
  params: { valley: 0.46, width: 0.07, haze: 0.16, phase: 0, light: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float angle = atan(uv.x, uv.y + 0.00001);
  float fold = abs(mod(angle + 0.62831853, 1.25663706) - 0.62831853);
  vec2 p = length(uv) * vec2(sin(fold), cos(fold)) - vec2(0.0, 0.72);
  vec2 edge = 0.72 * (p_valley * vec2(0.58778525, 0.80901699) - vec2(0.0, 1.0));
  float dist = length(p - edge * clamp(dot(p, edge) / dot(edge, edge), 0.0, 1.0));
  float beam = pow(max(0.0, cos(angle - p_phase)), 9.0);
  float w = p_width * (1.0 + 0.23 * beam);
  if (p_light > 0.5) {
    float mist = halo(dist, p_haze);
    float band = stroke(dist, w * 2.55);
    return vec4(mix(c0, c1, band), EDGE > 0.2 ? max(mist * 0.77, band * 0.78) : band);
  }
  vec3 filament = mix(c0, c1, 0.57 + 0.43 * beam);
  return vec4(filament * (1.53 + 0.98 * beam), stroke(dist, w));
}`,
});
