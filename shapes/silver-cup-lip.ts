import { defineShape } from '../core/define.ts';

// The lip and its reflections use the same ellipse. The moving hot spot is
// parameterised by angle, so it slows at the two sides of the bowl.
export const silverLip = defineShape({
  name: 'silver-cup-lip',
  about: 'A spun silver goblet, its reflected flame, a chased rim and a sharp travelling glint.',
  params: { layer: 0, depth: 0.19, roll: 0.045, waist: 0.38, count: 9, silver: 1,
    angle: 0, breadth: 0.25, heat: 1, ray: 0.23, facet: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float rx = 0.78;
  float top = 0.45;
  float depth = p_depth;
  float roll = p_roll;
  vec2 mouth = vec2(x / rx, (y - top) / depth);
  float rho = length(mouth);
  // Convert radial error to distance along the local ellipse normal.
  float edge = (rho - 1.0) * rho / max(length(mouth / vec2(rx, depth)), 0.001);
  if (rho < 0.1) { edge = -depth; }
  float arc = sqrt(max(0.0, 1.0 - mouth.x * mouth.x));
  float front = top - depth * arc;
  float along = x - rx * sin(p_angle);
  float below = front - y;
  float h = clamp((top - y) / (top + p_waist), 0.0, 1.0);
  float span = rx * sqrt(max(0.0, 1.0 - h * h));
  float bowl = max(max(abs(x) - span, y - top), -y - p_waist);
  float wall = x / max(span, 0.001);
  float phi = asin(clamp(wall, -1.0, 1.0));
  float stripe = phi - p_angle;
  float distanceToLip = abs(edge) - roll;
  if (p_layer < 0.5) {
    float shaftWidth = 0.066 + 0.32 * pow(abs(y + 0.54) * 3.6, 2.0);
    float stem = max(abs(x) - shaftWidth, max(y + p_waist - 0.025, -0.76 - y));
    float knob = length(vec2(x, (y + 0.54) * 1.56)) - 0.134;
    float foot = length(vec2(x * 0.26, y + 0.773)) - 0.095;
    float base = min(min(stem, foot), knob);
    float d = min(min(base, bowl), edge - roll);
    // Bands of sky, shadow and a narrow window wrap around the polished metal.
    float axis = phi + 0.22 * h + p_facet;
    if (y < -p_waist) { axis = x / max(0.08, shaftWidth); }
    float shine = 0.5 + 0.5 * cos(7.6 * axis + 0.85);
    float flutes = 0.5 + 0.5 * cos(2.0 * p_count * phi);
    float value = 0.16 + 0.52 * shine + 0.12 * flutes - 0.1 * h;
    value += 0.36 * (1.0 - smoothstep(0.0, 0.095, abs(axis + 0.23)));
    value += 0.24 * smoothstep(0.76, 1.0, abs(wall));
    if (base < bowl && y < -p_waist) {
      value = 0.18 + 0.62 * shine + 0.15 * sin(72.0 * y);
      if (foot < stem) { value = 0.22 + 0.5 * smoothstep(-0.858, -0.73, y) + 0.2 * cos(18.0 * x); }
    }
    if (edge < 0.0) { value = 0.055 + 0.22 * rho + 0.12 * (1.0 - shine) - 0.11 * mouth.y; }
    if (abs(below - roll - 0.048) < 0.014 && bowl < 0.0) { value *= 0.35; }
    if (distanceToLip < 0.0) { value = 0.54 + 0.24 * shine - 0.21 * edge / roll; }
    vec3 metal = mix(c1 * mix(0.86, 0.27, p_silver), c0, smoothstep(0.18, 0.68, value));
    metal = mix(metal, c2, smoothstep(0.65, 1.0, value));
    float grey = dot(metal, vec3(0.3333));
    metal = mix(metal, vec3(grey), p_silver * 0.96);
    return vec4(inked(metal, d * 1.8), fillw(d, 0.13));
  }
  if (p_heat < 0.001) { return vec4(c0, 0.0); }
  if (p_layer < 1.5) {
    // An inverted tongue of fire on the wall, broken by the chased line.
    float falloff = clamp(1.0 - (below - roll) / (0.26 + p_heat * 0.29), 0.0, 1.0);
    float bend = stripe + 0.1 * sin(14.0 * below + p_facet * 12.0) * (1.0 - falloff);
    float w = p_breadth * falloff * p_heat;
    float tongue = max(abs(bend) - w, max(roll - below, below - roll - 0.26 - p_heat * 0.29));
    float cut = max(max(tongue, bowl), 0.013 - abs(below - roll - 0.048));
    float coal = abs(bend) / max(w, 0.001);
    vec3 fire = mix(c0, c1 * 0.45, smoothstep(0.22, 1.0, coal));
    fire = mix(fire, c2, smoothstep(0.35, 0.94, falloff) * (1.0 - smoothstep(0.06, 0.28, coal)));
    return vec4(fire, fillw(cut, 0.11));
  }
  if (p_layer < 2.5) {
    float reach = p_breadth * (1.5 + p_heat);
    float t = abs(asin(clamp(mouth.x, -1.0, 1.0)) - p_angle) / reach;
    float band = max(abs(edge) - roll * (1.45 - t) * p_heat, max(y - top, (t - 1.0) * 0.25));
    float echo = max(abs(edge) - roll * 0.52 * p_heat, max(top - y, abs(along + 0.12) - reach * 0.32));
    float d = min(band, echo);
    vec3 streak = mix(c0, c1, smoothstep(0.15, 0.98, t));
    streak = mix(streak, c2, 1.0 - smoothstep(0.0, 0.72, abs(edge) / roll + t));
    return vec4(streak, max(fillw(d, 0.06), EDGE * 0.52 * halo(max(0.0, d), 0.09 * p_heat)));
  }
  vec2 q = vec2(along, y - top + depth * cos(p_angle));
  q = abs(vec2(q.x + 0.18 * q.y, q.y - 0.18 * q.x));
  float r = p_ray * p_heat;
  float star = (sqrt(q.x * 1.35) + sqrt(q.y)) * (sqrt(q.x * 1.35) + sqrt(q.y)) - r;
  float d = min(star * 0.5, length(q) - 0.18 * r);
  vec3 hot = mix(c0, c1, smoothstep(0.02, 0.77, length(q) / max(r, 0.001)));
  return vec4(hot, max(fillw(d, 0.075), EDGE * halo(length(q), r * 0.74)));
}`,
});
