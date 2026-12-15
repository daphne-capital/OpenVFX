// Dual curved tyre skid marks on the road surface with tread grooves and heated wheel contact patches.
import { defineShape } from '../core/define.ts';

/**
 * Two parallel curved tyre tracks laid behind the rear wheels (wheel axle at uv.x = 0.72),
 * with dual longitudinal tread ribs, seamless rolling rubber grain and a rounded heated contact patch.
 * Flat themes (p_flat = 1) stay solid, scale ink distance to prevent all-ink hairlines,
 * and cut off cleanly below 1.15 art pixels so there are zero ghosts, broken dots or checkerboards.
 */
export const driftSkids = defineShape({
  name: 'drift-skids',
  about: 'Dual curved tyre skid marks on the ground plane with tread grooves and heated wheel contact patches.',
  params: { spacing: 0.28, trackW: 0.11, curve: 0.22, fade: 0.85, scroll: 6, heat: 0.85, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = PIXEL > 0.0 ? 1.15 * px : 0.75 * px;
  if (p_trackW <= minW || p_fade <= 0.04) return vec4(c0, 0.0);

  float wheelX = 0.72;
  float span = max(0.14, clamp(p_fade, 0.04, 1.0) * 1.52);
  float back = clamp(wheelX - uv.x, 0.0, span);
  float t = back / span;

  // Sweeping lateral powerslide curve behind the rear tyres.
  float bend = p_curve * t * t;
  // Seamless rolling rubber-grip texture aligned to integer cycles of U.
  float phase = (uv.x * 5.0 - U * p_scroll) * 6.2831853;
  float grain = 0.5 + 0.5 * sin(phase);

  // Clean parallel rubber edges that round off smoothly at the far tail.
  float tailRound = 1.0 - smoothstep(0.68, 1.0, t) * mix(0.35, 0.78, p_flat);
  float w = p_trackW * tailRound;
  float trackDist = abs(uv.y - bend) - p_spacing;
  float dy = abs(trackDist) - w;
  float dx = max(uv.x - wheelX, (wheelX - span) - uv.x);
  // True rounded-cap SDF so the wheel contact patch has smooth rounded corners and no boxy halo ahead of the tyres.
  float d = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0);

  // Dual longitudinal tyre tread ribs with subtle rolling road grain inside each rubber mark.
  float across = abs(trackDist) / max(w, 0.004);
  float rib = smoothstep(0.15, 0.34, abs(across - 0.44)) * (0.82 + 0.18 * grain);

  // Soft themes fade gently into the road; flat themes stay solid and cut off cleanly before hairline ink or dots.
  float tailFade = mix(1.0 - smoothstep(0.3, 1.0, t), step(minW, w), p_flat);
  float cov = fillw(d, 0.28) * tailFade;

  // Scale ink distance on thinning marks (as in solidRing) so toon tracks keep coloured centres instead of turning all ink.
  float inkD = d * max(1.0, 0.1 / max(w, 0.004));

  // Heated friction patch right under the rear tyres.
  float hot = (1.0 - smoothstep(0.0, 0.24, t)) * clamp(p_heat, 0.0, 1.0);
  vec3 treadRgb = mix(c0, c1, 0.38 * rib + 0.32 * (1.0 - t));
  vec3 rgb = mix(treadRgb, c2, hot * 0.82);

  // Soft contact glow stays tightly hugged to the wheel footprint instead of fanning forward past the axle.
  float frontMask = 1.0 - smoothstep(wheelX - 0.02, wheelX + 0.09, uv.x);
  float glowA = (1.0 - p_flat) * EDGE * 0.35 * hot * frontMask * halo(max(d, 0.0), p_trackW * 1.15 + 0.02);
  return vec4(inked(rgb, inkD), max(cov, glowA));
}`,
});
