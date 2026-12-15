// Shapes for a door left ajar: the bright wedge of light it throws across the floor, and the dark gap it comes through.
// Colours are the layer's: c0, c1 and c2 only, never written into the GLSL.
import { defineShape } from '../core/define.ts';

/**
 * A wedge of light on a floor, narrow at the door (the left edge of the quad) and spreading to the right. c1 is hot
 * at the door, c0 the body, c2 the far end. Tile joints run through it. The far end is round, and the wedge is
 * drawn solid in a flat theme and fades along its length in a soft one.
 */
export const doorWedge = defineShape({
  name: 'ambient-portals-door-wedge',
  about:
    'A wedge of light spreading from the quad\'s left edge: c1 hot at the door, c0 its body, c2 its far end, with tile ' +
    'joints through it. grow is how much of its length is lit, tan how fast it spreads, w0 its width at the door.',
  params: {
    /** Share of the length that is lit, 0..1. */
    grow: 1,
    /** Half-width at the door, in quad units. */
    w0: 0.06,
    /** Tangent of the spread's half-angle. */
    tan: 0.4,
    /** Tile joints per half quad; 0 for a bare floor. */
    tiles: 4,
    /** Brightness multiplier, near 1: a slow flicker. */
    flick: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float len = 1.8;
  float x = uv.x + 0.9;
  float lit = max(len * p_grow, 0.02);
  float t = clamp(x / lit, 0.0, 1.0);
  float end = sqrt(max(0.0, 1.0 - t * t * t * t * t * t));
  float hw = (p_w0 + max(x, 0.0) * p_tan) * end;
  float d = max(max(abs(uv.y) - hw, x - lit), -x);
  vec3 col = mix(mix(c1, c0, smoothstep(0.0, 0.4, t)), c2, 0.75 * smoothstep(0.45, 1.0, t));
  float gx = abs(fract(x * p_tiles * 0.5 + 0.5) - 0.5);
  float gy = abs(fract(uv.y * p_tiles * 0.5 + 0.5) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.08, min(gx, gy));
  col = mix(col, col * 0.55, line * 0.85 * clamp(p_tiles, 0.0, 1.0));
  col *= p_flick;
  float a = fill(d) * mix(1.0, mix(0.95, 0.4, t), EDGE);
  float bloom = EDGE * 0.35 * halo(max(d, 0.0), 0.1) * (1.0 - 0.6 * t);
  return vec4(inked(col, d), max(a, bloom));
}`,
});

/**
 * The gap of a door left ajar: a tall slab, c1 inside (the dark far room) with a lit edge of c0 on the side the light
 * pours out of. open scales the width, so the gap can swing open and shut.
 */
export const doorGap = defineShape({
  name: 'door-gap',
  about: 'A tall dark slab of c1 with a bright c0 edge on its right side, where the light comes out. open scales its width, 0 shut.',
  params: {
    /** Half-width of the slab, in quad units, at open 1. */
    width: 0.5,
    /** Half-height of the slab, in quad units. */
    height: 0.9,
    /** 0 shut .. 1 open. */
    open: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float w = max(p_width * p_open, 0.0);
  vec2 q = abs(uv) - vec2(w, p_height);
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
  float lit = smoothstep(0.55, 1.0, uv.x / max(w, 1e-3));
  vec3 col = mix(c1, c0, lit * 0.9);
  float a = fill(d) * step(0.003, w);
  return vec4(inked(col, d), a);
}`,
});
