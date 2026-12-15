// A crescent moon kite, drawn upright with its horns up, in a quad centred on the kite.
import { defineShape } from '../core/define.ts';

/**
 * A crescent kite: two equal circles, one shifted up, leave a moon with its horns up. A frame (a spine and a cross
 * bar between the horns) is drawn over it in the second colour, and bands of the third colour run across the
 * crescent from horn to horn like the cut-paper bands of a moon kite.
 */
export const waua = defineShape({
  name: 'wau-crescent',
  about: 'A crescent moon kite with horns up, a light frame and bands of a third colour across the crescent.',
  params: { bow: 0.45, bands: 5, frame: 0.05, shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float R = 0.86;
  vec2 c = vec2(0.0, -0.08);
  float dOut = length(uv - c) - R;
  float dIn = length(uv - c - vec2(0.0, p_bow)) - R;
  float d = max(dOut, -dIn);
  // Bands across the moon, counted along its curve from horn to horn.
  float ang = atan(uv.x, -(uv.y - c.y));
  float band = step(0.5, fract(ang / 3.1415927 * p_bands * 0.5 + 0.25));
  vec3 body = mix(c0, c2, band * 0.85);
  // The light catches the outer edge of the crescent.
  float rim = (1.0 - smoothstep(0.0, 0.12, -dOut)) * p_shine * EDGE;
  body = mix(body, c1, rim);
  // Frame: a spine down the middle and a bar between the horns.
  float horn = 0.56;
  float barY = c.y + p_bow * 0.5 - 0.16;
  float spine = max(abs(uv.x) - p_frame * 0.5, max(-0.95 - uv.y, uv.y - (barY + 0.02)));
  float bar = max(abs(uv.y - barY) - p_frame * 0.5, abs(uv.x) - horn);
  float dFrame = min(spine, bar);
  float f = fillw(dFrame, 0.05);
  vec3 rgb = mix(inked(body, d), c1, f);
  return vec4(rgb, max(fill(d), f * step(dOut, 0.0)));
}`,
});
