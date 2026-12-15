// Shapes for a lawn sprinkler in low sun: the turning head, and the faint rainbow bow its mist throws on a fence.
// Every animated term reads U and repeats a whole number of times per layer period, never T or SEED.
import { defineShape } from '../core/define.ts';

/** The sprinkler head: a squat cap and a short nozzle bar. Turn it with the layer's `rot`. */
export const sprinklerHead = defineShape({
  name: 'sprinkler-head',
  about:
    'A lawn sprinkler head seen from the side: c0 the body, c1 the bright nozzle tip and cap top, c2 the collar. ' +
    'The nozzle points along +x; turn the layer to aim it.',
  params: {
    /** 1 draws it solid for flat styles. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = vec2(-0.05, 0.0);
  vec2 b = vec2(0.72, 0.0);
  vec2 pa = uv - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float nozzle = length(pa - ba * h) - mix(0.13, 0.085, h);
  float cap = length(uv * vec2(1.0, 1.25)) - 0.27;
  float d = min(nozzle, cap);
  vec3 col = c0;
  col = mix(col, c2, step(abs(uv.y), 0.07) * step(length(uv), 0.27) * 0.9);
  col = mix(col, c1, smoothstep(0.55, 0.72, uv.x) * step(abs(uv.y), 0.14));
  col = mix(col, c1, fillw(length((uv - vec2(-0.07, 0.07)) * vec2(1.0, 1.6)) - 0.09, 0.15) * 0.8);
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});

/**
 * A rainbow bow: an arch of colour bands over a base line. The bands run from c0 on the outside through c1 to c2 on
 * the inside, in five steps. With `slats` above 0 the bow is seen through the gaps of a picket fence.
 */
export const rainbowBow = defineShape({
  name: 'rainbow-bow',
  about:
    'A faint rainbow arch: five bands from c0 (outer) through c1 to c2 (inner), standing on a base line. ' +
    'cx is the arch centre and r its radius, in uv; w is the thickness. slats > 0 breaks it into pickets.',
  params: {
    cx: 0,
    r: 0.45,
    w: 0.2,
    /** Height of the base line in uv. cx, r, w and y0 are in half-heights of the quad. */
    y0: -0.75,
    /** Pickets across the full width; 0 draws the bow whole. Rounded. */
    slats: 0,
    /** 0..1 strength. Flat styles thin the bow instead of fading it. */
    amt: 1,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Round coordinates: x is stretched by the quad's aspect, so distances are the same in both directions (units of its height).
  vec2 p = vec2(uv.x * ASPECT, uv.y) - vec2(p_cx, p_y0);
  float dist = length(p);
  float w = p_w * mix(1.0, smoothstep(0.0, 0.5, p_amt), p_solid);
  float t = clamp((dist - (p_r - w * 0.5)) / max(w, 1e-4), 0.0, 1.0);
  float band = floor(t * 5.0) / 4.0;
  float tt = mix(t, min(band, 1.0), p_solid);
  vec3 col = tt < 0.5 ? mix(c0, c1, tt * 2.0) : mix(c1, c2, tt * 2.0 - 1.0);
  float d = max(abs(dist - p_r) - w * 0.5, -p.y);
  float n = floor(p_slats + 0.5);
  float cell = n > 0.5 ? fract(uv.x * n * 0.5 + 0.5) : 0.5;
  float gap = max(0.3, 1.4 * PIXEL * n * 0.5);
  float picket = n > 0.5 ? step(gap, cell) : 1.0;
  // A soft bow is faint and strongest in the middle of its band; a flat one is solid bands.
  float core = 1.0 - smoothstep(0.0, 1.0, abs(t - 0.5) * 2.0);
  float a = fillw(d, 0.12) * picket * mix((0.18 + 0.42 * core) * p_amt, 1.0, p_solid);
  return vec4(col, a);
}`,
});
