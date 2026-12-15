// Shapes for the fairy ring: a band of darkened turf, and the pale shoots that stand in a narrow ring just inside its
// edge. Both are drawn for the floor (space: 'ground'), so a side view squashes them as it does any circle.
import { defineShape } from '../core/define.ts';

/**
 * A band of dark turf: a circle line with a blotchy grass texture, c0 the body of the turf and c1 the second shade in
 * its patches. radius and width are fractions of the quad's half-size.
 */
export const turfRing = defineShape({
  name: 'turf-ring',
  about: 'A circle band of patchy turf: c0 the body, c1 the second shade in its patches. patch is how much of it is c1; scale the size of the patches.',
  params: { radius: 0.7, width: 0.2, patch: 0.6, scale: 7, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The edge is not a perfect circle: a slow noise bends it a few percent, the same all through the play.
  float bend = (vnoise(uv * 2.6 + PLAY * 9.0) - 0.5) * 0.06;
  float r = length(uv) + bend;
  float d = abs(r - p_radius) - p_width * 0.5;
  float n = vnoise(uv * p_scale + PLAY * 17.0) * 0.65 + vnoise(uv * p_scale * 2.3 + PLAY * 5.0) * 0.35;
  float mixIn = smoothstep(0.35, 0.65, n) * p_patch;
  // The outer half of the band is the darker, the inner half is where the second shade shows.
  float inner = clamp((p_radius - r) / max(p_width, 0.001) + 0.5, 0.0, 1.0);
  vec3 col = mix(c0, c1, clamp(mixIn * (0.4 + 0.6 * inner), 0.0, 1.0));
  float a = max(fill(d), EDGE * 0.4 * p_bloom * halo(max(d, 0.0), p_width * 0.9 + 0.04));
  float inkD = d * max(1.0, 0.1 / max(p_width, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});

/**
 * Pale shoots standing in a ring just inside a radius, each a small tapering blade that grows from the edge inward and
 * sinks again, at its own moment in the layer's period, so the band always has some coming up and some going. `count`
 * places are round the ring; `reach` is how far the tallest blade stands inward and `blade` its half-width, both
 * fractions of the quad's half-size. The blades come and go with the layer's own time, so a looping layer repeats
 * exactly.
 */
export const shootRing = defineShape({
  name: 'shoot-ring',
  about: 'Tapering blades standing inward from a circle line, each growing and sinking in turn: c0 at the root, c1 at the tip.',
  params: { radius: 0.7, count: 36, reach: 0.16, blade: 0.022, fullness: 0.75 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float n = max(p_count, 3.0);
  float cell = 6.2831853 / n;
  float k = floor(a / cell);
  float local = a - (k + 0.5) * cell;
  float key = floor(PLAY * 40.0);
  float h1 = hash21(vec2(mod(k, 97.0), 3.7 + key));
  float h2 = hash21(vec2(mod(k, 97.0), 11.3 + key));
  float h3 = hash21(vec2(mod(k, 97.0), 29.1 + key));
  // Some places stay bare, so the band is broken, not a fence.
  float present = step(1.0 - p_fullness, h3 + 0.0001);
  float life = fract(U + h1);
  float up = sin(3.14159265 * life);
  up = smoothstep(0.0, 0.6, up);
  float hh = p_reach * (0.55 + 0.45 * h2) * up * present;
  // Along the ring (s) and inward from the edge (t).
  float s = local * r;
  float t = p_radius - r + (h2 - 0.5) * 0.02;
  float room = 0.5 * cell * r * 0.85;
  float wide = min(max(p_blade, PIXEL * 0.9), room);
  float taper = 1.0 - clamp(t / max(hh, 0.001), 0.0, 1.0);
  float d = max(abs(s) - wide * (0.35 + 0.65 * taper), max(-t, t - hh));
  vec3 col = mix(c0, c1, clamp(t / max(hh, 0.001), 0.0, 1.0));
  float cover = fillw(d, 0.15) * step(0.004, hh);
  return vec4(col, cover);
}`,
});
