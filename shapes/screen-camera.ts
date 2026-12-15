// Screen shapes for screen.camera, the vertigo dolly: a warp that stretches the picture away from a still subject, a
// stair tunnel drawn over it, and a veil. All three read the same round, effect-centred coordinates in effect units:
// q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / UNIT, so a game's scale and a part's size grow the whole move together.
import { defineShape } from '../core/define.ts';

/**
 * The lens. Inside `clear` units of the effect nothing moves (the subject keeps its size); beyond it the picture is
 * magnified by up to 1 + `pull` and turned by up to `tilt` radians, over `reach` units, so the background tears away
 * from the subject and leans into a tunnel. Hosts without the scene picture draw the other parts instead.
 */
export const vertigoWarp = defineShape({
  name: 'vertigo-warp',
  about: 'A lens that leaves a round area still and magnifies and turns the picture outside it: clear and reach in effect units, pull is the added magnification, tilt the turn in radians.',
  params: { clear: 1.3, reach: 3.5, pull: 0.8, tilt: 0.25 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float r = length(q);
  float s = smoothstep(p_clear, p_clear + max(p_reach, 0.01), r);
  if (s <= 0.0) return vec2(0.0);
  // Where this pixel looks: the radius beyond the clear zone shrinks by the magnification, then the whole is turned.
  float look = p_clear + (r - p_clear) / (1.0 + p_pull * s);
  vec2 at = rot2(p_tilt * s) * (q / max(r, 0.0001) * look);
  return (at - q) * UNIT * 0.5;
}`,
});

/** Shared: the tunnel's round coordinates, leaned by the tilt. */
const TUNNEL = `
vec2 tunnelQ(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  return rot2(-p_tilt) * q;
}`;

/**
 * The stair tunnel: rectangular frames (risers) that grow outward by a fixed ratio, so they bunch up near the subject
 * and stretch toward the edge as a corridor does, with a tread between each pair, and rays running into the distance.
 * c0 is the risers and rays, c1 the treads, c2 lights the step nearest the subject. `phase` slides the frames outward
 * (one whole step is one full period, so a loop that adds a whole number of steps is seamless).
 */
export const vertigoTunnel = defineShape({
  name: 'vertigo-tunnel',
  about: 'A perspective corridor of stair steps round a clear middle: c0 riser lines and rays, c1 treads, c2 on the nearest step. step is the height ratio of one step, phase slides them outward, tilt leans it.',
  params: { clear: 1.3, step: 0.35, phase: 0, tilt: 0.25, rise: 1.7, line: 0.07, tread: 0.55, rays: 12 },
  glsl: `${TUNNEL}
vec4 shape(vec2 uv) {
  vec2 q = tunnelQ(uv);
  float len = length(q);
  float rr = max(abs(q.x) / max(p_rise, 0.1), abs(q.y));
  float open = smoothstep(p_clear * 1.02, p_clear * 1.3, rr);
  if (open <= 0.0) return vec4(0.0);
  float lg = log(1.0 + max(p_step, 0.02));
  float raw = log(max(rr, 0.0001) / max(p_clear, 0.01)) / lg;
  float L = raw - p_phase;
  float f = fract(L);
  float k = floor(L);
  // Distances in round (uv) units: a frame's spacing grows with its distance from the middle, as near steps do.
  float span = lg * rr * UNIT;
  float riser = min(f, 1.0 - f) * span;
  float wr = p_line * span;
  float lineA = stroke(riser, wr * 0.5);
  // The tread: a face between two risers, lit toward the far (outer) riser, alternate steps left bare.
  float even = mod(k, 2.0);
  float face = p_tread * mix(0.3, 1.0, f) * mix(1.0, 0.0, even);
  // Rays into the distance.
  float n = max(floor(p_rays + 0.5), 0.0);
  float rayA = 0.0;
  if (n > 0.5) {
    float a = atan(q.y, q.x) * n / 6.2831853;
    float off = abs(fract(a + 0.5) - 0.5) * 6.2831853 / n * len * UNIT;
    rayA = stroke(off, 0.006 * len * UNIT + 0.002) * 0.7;
  }
  float near = 1.0 - smoothstep(0.0, 1.6, raw);
  vec3 lineC = mix(c0, c2, near);
  vec3 faceC = mix(c1, c2, near * 0.5);
  float cover = max(lineA, rayA);
  vec3 rgb = mix(faceC, mix(c2, lineC, step(rayA, lineA)), cover);
  float a = max(cover, face * (1.0 - lineA));
  return vec4(rgb, a * open);
}`,
});

/**
 * The veil: a dark vignette outside the clear zone in c0, with a lip of light c1 just outside the subject. Soft in a
 * soft theme and in flat steps in a flat one (`flat` 1).
 */
export const vertigoVeil = defineShape({
  name: 'vertigo-veil',
  about: 'A vignette that leaves a round middle clear and darkens toward the edges in c0, with a lip of c1 round the clear middle. depth is its strength, flat 1 draws it in solid bands.',
  params: { clear: 1.3, reach: 3.5, depth: 0.45, lip: 0.5, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float r = length(q);
  float s = smoothstep(p_clear, p_clear + max(p_reach, 0.01), r);
  float bands = floor(s * 3.0 + 0.5) / 3.0;
  s = mix(s, bands, step(0.5, p_flat));
  float lipD = abs(r - p_clear * 1.12) * UNIT;
  float lip = stroke(lipD, 0.012 + 0.01 * UNIT) * p_lip * step(p_clear * 0.98, r);
  float glowLip = halo(max(r - p_clear * 1.05, 0.0) * UNIT, 0.5 * UNIT * 1.5 + 0.05) * p_lip * 0.5 * (1.0 - step(0.5, p_flat));
  float shade = s * p_depth;
  vec3 rgb = mix(mix(INK, c0, 0.55), c1, clamp(max(lip, glowLip), 0.0, 1.0));
  float a = max(shade, max(lip, glowLip) * 0.85);
  return vec4(rgb, a);
}`,
});
