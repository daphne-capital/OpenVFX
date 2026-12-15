// Shapes of a dust storm front seen from the side: the rolling wall of soil and the dimmed sun above it. Both measure in
// halves of their quad's height (the quad is wider than high and every length is given as a share of that), so they scale
// with the layer's size.
import { defineShape } from '../core/define.ts';

/**
 * A wall of dust: a slab with a rolling, overhanging front on its left (the side it travels toward), a crest that is
 * highest at the front and trails off behind, and a ragged rear. `roll` is a phase that churns the billows.
 */
export const dustWall = defineShape({
  name: 'dust-wall',
  about: 'A rolling wall of dust: c0 the body, c2 the dense inside, c1 the lit crests. front and rear are x positions, height rises from the ground.',
  params: { front: -0.4, rear: 0.4, ground: -0.5, height: 0.8, lean: 0.3, billow: 0.7, roll: 0, dense: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float hgt = max(p_height, 0.02);
  float y = q.y - p_ground;
  float yn = y / hgt;
  float t = p_roll;
  float n1 = fbm(vec2(q.x * 1.9 + t, q.y * 1.9 - t * 0.35));
  float n2 = fbm(vec2(q.x * 4.7 + t * 1.6, q.y * 1.3 + 3.1));
  // The front overhangs: the top leans forward (to the left), and the face is ragged.
  float xf = p_front - p_lean * smoothstep(0.0, 1.0, yn) * hgt + (n1 - 0.5) * p_billow * hgt * 0.9;
  float xr = p_rear + (n1 - 0.5) * p_billow * hgt * 0.6;
  float ahead = max(q.x - p_front, 0.0);
  // The crest is highest at the front and trails off behind it and toward the rear.
  float crest = 0.78 + 0.22 * exp(-ahead / max(0.5 * hgt, 0.02));
  crest *= 1.0 - 0.5 * smoothstep(p_rear - 0.8 * hgt - 0.1, p_rear, q.x);
  float yt = hgt * crest + (n2 - 0.5) * p_billow * hgt * 0.7;
  float dFront = xf - q.x;
  float dRear = q.x - xr;
  float dTop = y - yt;
  float dGround = -y;
  float d = max(max(dFront, dRear), max(dTop, dGround));
  float deep = clamp((q.x - xf) / max(0.9 * hgt, 0.05), 0.0, 1.0);
  float flatten = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float tone = clamp(deep * p_dense + 0.25 * n2, 0.0, 1.0);
  tone = mix(tone, step(0.5, tone), flatten);
  vec3 col = mix(c0, c2, tone);
  // The crests and the face catch the light.
  float rim = (1.0 - smoothstep(0.0, 0.3 * hgt + 0.04, -dTop)) + (1.0 - smoothstep(0.0, 0.18 * hgt + 0.03, -dFront)) * 0.6;
  float lit = clamp(rim * (0.5 + 0.8 * n1), 0.0, 1.0);
  lit = mix(lit, step(0.55, lit), flatten);
  col = mix(col, c1, lit * 0.85);
  float a = max(fill(d), EDGE * 0.45 * halo(max(d, 0.0), 0.12 + 0.2 * hgt) * smoothstep(0.0, 0.2, hgt));
  // The wall runs on past the quad on both sides: it thins out over the last tenth, so the quad's edge never cuts it.
  a *= (1.0 - smoothstep(0.88, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.9, 0.99, abs(uv.y)));
  return vec4(inked(col, d), a);
}`,
});

/** The sun seen through dust: a disc that goes from a hot white to a dull copper as `heat` goes 0 to 1. */
export const dustSun = defineShape({
  name: 'dust-sun',
  about: 'A sun disc: c1 hot at its centre and c0 at its rim when clear, c0 and c2 when dimmed by dust (heat 1). bloom is its halo.',
  params: { radius: 0.55, heat: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float x = smoothstep(0.0, p_radius, r);
  vec3 clear = mix(c1, c0, x);
  vec3 dull = mix(c0, c2, x);
  vec3 col = mix(clear, dull, clamp(p_heat, 0.0, 1.0));
  float a = max(fill(d), EDGE * p_bloom * 0.6 * halo(max(d, 0.0), 0.45));
  return vec4(inked(col, d), a);
}`,
});
