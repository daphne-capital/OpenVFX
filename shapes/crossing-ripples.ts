import { defineShape } from '../core/index.ts';

// Each layer samples all three sources together so the glints follow the actual
// intersections, including when the player changes the spacing or propagation.
export const crossingRipples = defineShape({
  name: 'crossing-ripples',
  about: 'Three staggered wavefronts with a refracted lip and bright crossing points.',
  params: {
    radius: 0.6, spacing: 0.3, depth: 0.7, width: 0.04, lag: 0.06,
    travel: 1.6, calm: 0, film: 0.1, flecks: 5, mode: 0,
  },
  glsl: `vec4 wave(vec2 q, float age, float phase) {
  float t = clamp(age, 0.0, 1.0);
  float r = length(q);
  vec2 n = q / max(0.0001, r);
  float slope = dot(n, vec2(0.48, 0.877));
  float sweep = phase + t * (1.0 - p_calm) * 2.3;
  float facets = sin(n.x * p_flecks + sweep) * cos(n.y * (p_flecks + 2.0) - sweep);
  float run = 1.0 - pow(1.0 - t, p_travel);
  float radius = p_radius * (0.06 + 0.92 * mix(run, 0.55 + 0.16 * t, p_calm));
  float d = r - radius * (1.0 + 0.013 * facets * (1.0 - p_film));
  float life = smoothstep(0.0, 0.065, t) * (1.0 - smoothstep(0.46, 0.98, t));
  float facing = clamp(0.43 + 0.34 * slope + 0.27 * facets, 0.0, 1.0);
  float w = p_width * (0.73 + 0.64 * facing) * (1.0 - 0.33 * t);
  if (EDGE <= 0.2 && PIXEL == 0.0) {
    w *= 1.85;
  }
  float rim = stroke(d, w * (EDGE > 0.2 ? 1.0 : sqrt(life)));
  float lip = stroke(d + w * 0.78, 0.42 * w);
  float light = smoothstep(0.35, 0.82, facing);
  float reflection = halo(abs(d), p_width * 3.8);
  float skin = fillw(d, 0.1) * (0.4 + 0.6 * smoothstep(0.0, radius, r));
  float a = max(rim, lip * (0.25 + 0.75 * light));
  if (p_mode > 1.5) {
    // Catches of light break up into short, travelling arcs on the outer swell.
    float bead = smoothstep(0.35, 0.75, facets + 0.23 * slope);
    a = stroke(d - p_width * mix(1.25, 0.38, p_film), p_width * (0.3 + bead) * sqrt(life)) * bead * life;
    light = bead;
  } else if (EDGE > 0.2) {
    a = max(a, reflection * 0.49 + skin * p_film * 0.43);
  } else {
    a = max(rim, lip * step(0.55, light));
    a = max(a, step(0.6, p_film) * skin * step(0.77, facing) * step(-p_width * 2.5, d));
  }
  if (EDGE > 0.2) {
    a *= life;
  } else {
    a = step(0.48, a) * step(0.07 + (1.0 - facing) * 0.44, life);
  }
  float shine = rim * (0.46 + 0.54 * light);
  if (p_mode > 0.5 && p_mode < 1.5) {
    shine = max(shine, 0.36 + 0.46 * rim);
  }
  float visible = smoothstep(0.0, 0.35, a);
  return vec4(a, shine * visible, lip * light * visible, rim * life * visible);
}
vec4 shape(vec2 uv) {
  vec2 pt = vec2(uv.x, uv.y / p_depth);
  float seed = PLAY * 6.283185;
  float span = 1.0 - 2.0 * p_lag;
  vec4 left = wave(pt - vec2(-0.97, 0.24 + 0.17 * sin(seed)) * p_spacing, U / span, seed);
  vec4 right = wave(pt - vec2(0.93, 0.49 + 0.18 * cos(seed)) * p_spacing, (U - p_lag) / span, seed + 2.3);
  vec4 front = wave(pt - vec2(0.14 * cos(seed), -0.89) * p_spacing, (U - 2.0 * p_lag) / span, seed + 4.1);
  vec4 peak = max(left, max(right, front));
  float crossing = left.w * right.w + left.w * front.w + right.w * front.w;
  float energy = clamp(left.x + right.x + front.x, 0.0, 1.0);
  vec3 rgb = mix(c0, c1, peak.y);
  rgb = mix(rgb, c2, clamp(peak.z + 1.6 * crossing, 0.0, 1.0));
  return vec4(rgb, energy);
}`,
});
