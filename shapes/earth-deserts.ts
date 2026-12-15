// Shapes for earth.deserts: a migrating dune seen from the side, wind blowing toward +x.
import { defineShape } from '../core/define.ts';

/**
 * A dune in profile: a long windward slope that climbs to a sharp crest and a short, steep slip face on its far side,
 * standing on a strip of ground. All of its numbers are shares of the quad's half-size (the quad is square, so uv is
 * the same scale on both axes): x0 where the windward slope begins, crest where it tops out, slip the width of the
 * slip face, height the height of the crest over the ground at `base`. The effect draws the same profile in code
 * (see duneTop in effects/earth/deserts.ts) so its grains ride the surface.
 *
 * c0 is the sunlit windward sand, c1 the shaded slip face and the depth of the body, c2 the sunlit crest line and the
 * wind ripples along the windward slope. `scroll` slides the ripples toward the crest (whole numbers match: it is
 * a phase in ripple spacings).
 */
export const dune = defineShape({
  name: 'dune',
  about: 'A dune in profile: sunlit windward slope c0, shaded steep slip face c1, crest line and wind ripples c2, on a strip of ground. All sizes are shares of the quad half-size.',
  params: { x0: -0.87, crest: 0.2, slip: 0.4, height: 0.5, base: -0.4, ripples: 8, scroll: 0 },
  glsl: `float duneTop(float x) {
  float t = clamp((x - p_x0) / max(p_crest - p_x0, 0.01), 0.0, 1.0);
  float u = clamp((x - p_crest) / max(p_slip, 0.01), 0.0, 1.0);
  float h = x > p_crest ? pow(1.0 - u, 1.25) : pow(t, 1.6);
  return p_base + p_height * h;
}
vec4 shape(vec2 uv) {
  float top = duneTop(uv.x);
  float e = 0.01;
  float slope = (duneTop(uv.x + e) - duneTop(uv.x - e)) / (2.0 * e);
  float dy = uv.y - top;
  float d = dy / sqrt(1.0 + slope * slope);
  // Under the ground line only a thin strip of ground is kept, fading toward the quad's sides.
  float strip = p_base - 0.05;
  float dd = max(d, strip - uv.y);
  float edgeFade = 1.0 - smoothstep(0.78, 0.98, abs(uv.x));
  float cover = fill(dd) * edgeFade;
  float depth = max(-d, 0.0);
  // The slip face is in shade; the windward slope darkens a little with depth.
  float face = smoothstep(p_crest - 0.02, p_crest + 0.03, uv.x);
  vec3 rgb = mix(c0, c1, face);
  rgb = mix(rgb, c1, smoothstep(0.0, 0.45, depth) * 0.3 * (1.0 - face));
  // Ground below the dune is the shaded colour.
  rgb = mix(rgb, c1, step(uv.y, p_base) * 0.6);
  // Wind ripples: thin stripes in a band under the windward surface, sliding toward the crest.
  float band = (1.0 - face) * smoothstep(0.0, 0.015, depth) * (1.0 - smoothstep(0.05, 0.2, depth));
  float ph = abs(fract(uv.x * p_ripples * 0.5 - p_scroll) - 0.5);
  float rip = stroke(ph / max(p_ripples * 0.5, 1.0), 0.018) * band;
  rgb = mix(rgb, c2, (1.0 - smoothstep(0.0, 0.2, depth)) * 0.65 * (1.0 - face));
  rgb = mix(rgb, c2, rip * 0.75);
  // The crest: a sunlit line along the top of the windward slope and over the crest, gone down the slip face.
  float crestLine = stroke(d, 0.03 + 0.5 * PIXEL) * (1.0 - face);
  rgb = mix(rgb, c2, crestLine);
  return vec4(inked(rgb, dd), cover);
}`,
});
