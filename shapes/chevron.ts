// Upward chevron arrow shape for stat-up and buff effects.
import { defineShape } from '../core/define.ts';

/**
 * A crisp upward chevron arrow: c0 main body, c1 bright upper bevel and apex highlight.
 * width, slope and thick are in quad uv units (-1..1), leaving margin outside for a soft halo in glowing themes.
 */
export const chevron = defineShape({
  name: 'chevron',
  about: 'An upward chevron arrow with a bright upper bevel, soft halo in glowing themes and clean ink outline in flat themes.',
  params: { width: 0.72, slope: 0.66, thick: 0.3, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float span = p_width;
  float sl = p_slope;
  // Keep a complete step on each slope at small game sizes.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = max(p_thick * 0.5, min(0.32, px * 0.64));
  vec2 n = normalize(vec2(sl, 1.0));
  float yApex = 0.5 * sl * span;
  vec2 p = vec2(abs(uv.x), uv.y - yApex);
  float perp = dot(p, n);
  vec2 q = vec2(abs(perp) - hw, p.x - span);
  float d = min(max(q.x, q.y), 0.0) + length(max(q, 0.0));

  float vis = step(0.001, p_thick) * step(px, 0.72);

  float body = fillw(d, clamp(p_thick * 2.0, 0.25, 1.0)) * vis;
  float edgeFade = (1.0 - smoothstep(0.84, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.84, 1.0, abs(uv.y)));
  float glowA = EDGE * 0.5 * p_bloom * halo(max(d, 0.0), p_thick * 0.9 + 0.05) * edgeFade * vis;
  float a = max(body, glowA);

  float spine = clamp(perp / max(hw, 0.001), -1.0, 1.0);
  float topHi = smoothstep(-0.1, 0.72, spine);
  float tipHi = 1.0 - smoothstep(0.0, max(span * 0.85, 0.001), p.x);
  vec3 shade = mix(c0 * 0.78, c0, smoothstep(-0.9, 0.15, spine));
  vec3 lit = mix(shade, c1, clamp(topHi * (0.42 + 0.34 * EDGE) + tipHi * 0.22 * EDGE, 0.0, 0.88));

  float inkD = d * max(1.0, 0.15 / max(hw, 0.001));
  vec3 col = mix(c0, inked(lit, inkD), clamp(body / max(a, 0.0001), 0.0, 1.0));
  return vec4(col, a);
}`,
});
