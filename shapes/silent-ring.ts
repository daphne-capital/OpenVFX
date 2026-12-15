// Shapes of signature.silent-ring: a dark ring that punches out, the flat still hush inside it, and the band of
// light that flows back in from the ring's edge to the centre. radius and width are fractions of the quad half-size.
import { defineShape } from '../core/define.ts';

/**
 * A dark circle line: c0 pushed toward black by `shade`, framed by a continuous lit c1 outer hairline and a crisp c2
 * inner edge where the returning light gathers. Solid in every theme: under about one and a half pixels wide it is
 * gone, so it leaves by thinning, never by fading.
 */
export const hushRing = defineShape({
  name: 'hush-ring',
  about: 'A dark circle line: shaded c0 band framed by a lit c1 outer edge and c2 inner edge (rim 0 for none). Thin it to 0 to end it.',
  params: { radius: 0.85, width: 0.12, shade: 0.55, rim: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv) - p_radius;
  float w = p_width * 0.5;
  float d = abs(r) - w;
  // Scale the distance so the theme's ink stays a crisp edge line instead of swallowing the inner and outer rims.
  float inkD = d * max(1.0, 0.22 / max(w, 1e-4));
  // Keep both rim lines at least one full art pixel wide so pixel themes draw continuous rings, never dots.
  float outerW = max(w * 0.32, max(1.3 * PIXEL, 1.1 * px));
  float innerW = max(w * 0.44, max(1.3 * PIXEL, 1.1 * px));
  float rimAmt = clamp(p_rim, 0.0, 1.0);
  float outerLit = step(w - outerW, r) * rimAmt;
  float innerLit = step(r, -w + innerW) * rimAmt * (1.0 - outerLit);
  vec3 darkBand = c0 * (1.0 - p_shade * 0.44);
  vec3 col = mix(darkBand, c1, outerLit);
  col = mix(col, c2, innerLit);
  float a = stroke(r, max(w, 1.1 * PIXEL)) * step(1.15 * px, w);
  return vec4(inked(col, inkD), a);
}`,
});

/**
 * The hush: a flat, still dark disc of c0 pushed toward black by `shade`, with no texture at all. `depth` is its
 * opacity; keep it 1 in flat themes, where anything less shows as a grey patch or a checker. It leaves by shrinking.
 */
export const hushDisc = defineShape({
  name: 'hush-disc',
  about: 'A flat, still dark disc of c0 pushed toward black by shade, opacity depth. Shrink its radius to 0 to end it.',
  params: { radius: 0.8, shade: 0.6, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float d = r - p_radius;
  float minR = max(0.015, 1.3 * px);
  float a = p_depth * fill(d) * step(minR, p_radius);
  // Darken c0 into a flat hushed shadow while keeping its hue clear under recolours over both dark and light scenes.
  float vig = mix(1.0, 0.82 + 0.18 * smoothstep(0.0, max(p_radius, 0.01), r), EDGE);
  vec3 col = c0 * (1.0 - p_shade * 0.45) * vig;
  return vec4(inked(col, d), a);
}`,
});

/**
 * Light flowing back inward from the ring's edge to the centre: a bright band whose leading inner edge is hot c2,
 * main wave body c0, and trailing outer band c1, with a subtle seeded radial shimmer and a soft luminous wake back
 * toward `edge` on soft themes. Solid in every theme, gone once thinner than about one and a half pixels.
 */
export const lightFront = defineShape({
  name: 'light-front',
  about: 'A band of light sweeping inward at radius: hot c2 leading inner edge, c0 body, c1 trailing band and wake back toward edge.',
  params: { radius: 0.8, width: 0.15, edge: 0.9, tail: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, 0.0);
  float r = length(uv);
  float x = r - p_radius;
  float mid = x - w * 0.5;
  float d = abs(mid) - w * 0.5;
  float inkD = d * max(1.0, 0.22 / max(w * 0.5, 1e-4));
  float band = stroke(mid, max(w * 0.5, 1.1 * PIXEL)) * step(1.15 * px, w);
  float ang = atan(uv.y, uv.x);
  float rays = 0.72 + 0.28 * cos(ang * 10.0 + SEED * 6.2831853) * cos(ang * 4.0 - SEED * 11.0);
  float s = clamp(x / max(w, 1e-4), 0.0, 1.0);
  vec3 col = mix(c2, c0, smoothstep(0.10, 0.22, s));
  col = mix(col, c1, smoothstep(0.38, 0.56, s));
  // Soft luminous wake flowing behind the front from the ring's outer edge, fading cleanly before the quad border.
  float insideEdge = 1.0 - smoothstep(p_edge - 0.04, min(p_edge + 0.1, 0.94), r);
  float wakeDist = max(x - w, 0.0);
  float after = EDGE * 0.65 * p_tail * halo(wakeDist, 0.32) * step(0.0, x) * insideEdge * rays * step(1.15 * px, w);
  float a = max(band * (1.0 - smoothstep(0.92, 0.97, r)), after);
  vec3 wakeCol = mix(c0, c1, clamp(wakeDist / 0.12, 0.0, 1.0));
  vec3 rgb = mix(wakeCol, inked(col, inkD), clamp(band / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
