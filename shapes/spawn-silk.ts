// Shapes for a hanging chrysalis stage: a woven silk pad and a row of tiny hooks that curl round it.
import { defineShape } from '../core/define.ts';

/**
 * A mat of silk: a rounded, slightly uneven blob (stretch the quad for a flat pad) criss-crossed by fine woven strands.
 * `grow` spreads it from the middle outward, `weave` is how many strands run across it. c0 is the body of the silk and
 * c1 the strands and the rim.
 */
export const silkPad = defineShape({
  name: 'silk-pad',
  about: 'A woven mat of silk: an uneven oval of fine crossing strands that spreads out from its centre.',
  params: { grow: 1, weave: 7, rim: 0.12, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // An uneven edge, fixed for the whole play, so no two pads are the same shape.
  float wob = 0.05 * (vnoise(vec2(ang * 1.4 + PLAY * 17.0, PLAY * 5.0)) - 0.5) * 2.0;
  float d = r - (0.77 * p_grow + wob);
  // Two sets of crossing strands, turned a little off the quad's axes.
  vec2 a = rot2(0.5) * uv;
  vec2 b = rot2(-0.5) * uv;
  float sa = abs(sin(a.x * p_weave * 3.14159)) ;
  float sb = abs(sin(b.y * p_weave * 3.14159)) ;
  float strand = max(smoothstep(0.78, 0.97, sa), smoothstep(0.78, 0.97, sb));
  // Strands near the rim run thicker, the way a pad is edged.
  float band = 1.0 - smoothstep(0.0, p_rim, -d);
  float mixv = clamp(max(strand * 0.85, band), 0.0, 1.0);
  vec3 rgb = mix(c0, c1, mixv);
  float a0 = fill(d);
  float bloom = EDGE * 0.45 * p_bloom * halo(max(d, 0.0), 0.16);
  return vec4(inked(rgb, d), max(a0, bloom));
}`,
});

/**
 * A row of tiny hooks, side by side, each a short stem with a tip that curls over (the hooks at the tail of a
 * caterpillar closing round its silk). `curl` takes every tip from straight (0) to hooked right over (1). Hooks curl
 * toward the middle. `count` hooks share the row's width, so more hooks are finer and closer together.
 */
export const silkHooks = defineShape({
  name: 'silk-hooks',
  about: 'A row of tiny curling hooks: stems whose tips bend over as curl grows from 0 to 1.',
  params: { count: 6, span: 0.85, base: -0.4, len: 0.5, hook: 0.16, curl: 1, width: 0.07, asp: 0.5, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The quad is p_asp as tall as it is wide; the hooks are drawn in round coordinates, measured in half-widths.
  uv = vec2(uv.x, uv.y * p_asp);
  float n = max(floor(p_count + 0.5), 1.0);
  float sp = 2.0 * p_span / n;
  float k = clamp(floor(uv.x / sp + n * 0.5), 0.0, n - 1.0);
  float cx = (k + 0.5 - n * 0.5) * sp;
  float side = cx < 0.0 ? 1.0 : -1.0;
  // Hook radius: the asked one, kept inside the room the neighbours leave.
  float r = min(min(p_hook, sp * 0.4), 0.2);
  vec2 q = uv - vec2(cx, p_base);
  float h = p_len;
  // The stem rises straight, then the tip bends over it: an arc that starts at the stem's top, runs up, over and back.
  float stem = length(vec2(q.x, q.y - clamp(q.y, 0.0, h)));
  vec2 m = vec2((q.x - side * r) * side, q.y - h);
  float sweep = 4.2 * clamp(p_curl, 0.0, 1.0);
  float t = mod(3.14159265 - atan(m.y, m.x) + 6.2831853, 6.2831853);
  float onArc = abs(length(m) - r);
  vec2 tip = r * vec2(cos(3.14159265 - sweep), sin(3.14159265 - sweep));
  float offArc = min(length(m - tip), length(m - vec2(-r, 0.0)));
  float arc = t <= sweep ? onArc : offArc;
  float w = p_width * 0.5;
  float d = min(stem, arc) - w;
  // The tip is lit: c1 on the curled part, c0 on the stem.
  float lit = clamp(q.y / max(h, 0.001), 0.0, 1.0);
  vec3 rgb = mix(c0, c1, lit * lit);
  float cover = fillw(d, 0.1);
  float bloom = EDGE * 0.4 * p_bloom * halo(max(d, 0.0), 0.12);
  return vec4(rgb, max(cover, bloom));
}`,
});
