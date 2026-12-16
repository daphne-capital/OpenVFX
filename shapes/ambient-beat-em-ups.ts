// The "go this way" arrow of a street brawler: a chunky arrow pointing along +x, solid with running chevrons or as a line.
import { defineShape } from '../core/define.ts';

/**
 * The arrow's signed distance in uv units (negative inside). The tip is at x = 0.70 and the tail at x = -0.70 (room for the glow); `shaft` is
 * the half thickness of the shaft, `head` the length of the head and `wing` its half height, all in uv.
 */
const ARROW = `float arrowD(vec2 uv) {
  float tip = 0.70;
  float x0 = tip - p_head * 0.92;
  float cx = (-0.70 + x0 + 0.02) * 0.5;
  float hw = (x0 + 0.02 + 0.70) * 0.5;
  float dShaft = max(abs(uv.x - cx) - hw, abs(uv.y) - p_shaft * 0.92);
  float k = p_wing / max(p_head, 0.05);
  float dSlant = (abs(uv.y) + (uv.x - tip) * k) / sqrt(1.0 + k * k);
  float dHead = max(dSlant, x0 - uv.x);
  return min(dShaft, dHead);
}`;

/**
 * A solid arrow, lit from above, with chevrons that run along it toward the tip: `bands` chevrons across its length,
 * `scroll` whole chevrons run in one layer period, so a looping layer repeats without a jump.
 */
export const goArrow = defineShape({
  name: 'go-arrow',
  about: 'A chunky solid arrow along +x: body c0 shading down to c1 underneath, chevrons c2 running to the tip.',
  params: { shaft: 0.26, head: 0.62, wing: 0.7, bands: 3, scroll: 3, bloom: 1 },
  thin: '',
  glsl: `${ARROW}
vec4 shape(vec2 uv) {
  float d = arrowD(uv);
  float lit = clamp(0.5 + 0.5 * uv.y / max(p_wing * 0.92, 0.1), 0.0, 1.0);
  vec3 body = mix(c1, c0, 0.25 + 0.75 * smoothstep(0.1, 0.85, lit)) * (0.88 + 0.18 * lit * lit);
  // Chevrons: bands that bend back from the tip, running forward.
  float run = fract((uv.x - abs(uv.y) * 1.05) * max(p_bands, 1.0) * 0.55 - U * p_scroll);
  float chev = step(0.62, run) * step(0.5, p_bands) * fillw(d + 0.05, 0.3);
  body = mix(body, c2, chev * 0.92);
  float a = max(fill(d), EDGE * 0.45 * p_bloom * halo(max(d, 0.0), 0.16));
  return vec4(inked(body, d), a);
}`,
});

/** The same arrow as a line of `width` (a share of the quad), for the echoes that fly forward off each beat. */
export const goArrowLine = defineShape({
  name: 'go-arrow-line',
  about: 'The go arrow as an outline: a band of the given width inside its edge, c0 at the edge toward c1 inside.',
  params: { shaft: 0.26, head: 0.62, wing: 0.7, width: 0.14, bloom: 1 },
  glsl: `${ARROW}
vec4 shape(vec2 uv) {
  float d = arrowD(uv);
  float band = abs(d + p_width * 0.5) - p_width * 0.5;
  float a = max(fill(band), EDGE * 0.48 * p_bloom * halo(max(band, 0.0), min(p_width * 0.65 + 0.02, 0.14)));
  vec3 col = mix(c0, c1, clamp(-d / max(p_width, 0.001), 0.0, 1.0));
  return vec4(col, a);
}`,
});
