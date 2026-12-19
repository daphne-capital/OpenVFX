import { defineShape } from '../core/define.ts';

/** A mottled photosphere with a ragged limb and a pair of diffraction spikes. */
export const transferStar = defineShape({
  name: 'transfer-star',
  about: 'Boiling stellar surface seen through a fluted corona.',
  params: { phase: 0, rays: 0.5, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 axis = uv / max(0.001, r);
  vec2 drift = vec2(cos(p_phase), sin(p_phase));
  float jets = vnoise(9.0 * axis + 0.8 * drift + p_grain);
  float knot = vnoise(uv * 8.0 + drift + p_grain);
  float cells = vnoise(uv * 19.0 - drift + p_grain);
  float heat = 0.65 * knot + 0.35 * cells;
  float d = r - 0.50 - (heat - 0.5) * 0.058;
  float rim = d - p_rays * (0.04 + jets * jets * 0.19);
  vec2 q = abs(uv);
  float spike = min(q.x, q.y) - (0.015 + 0.09 * pow(max(0.0, 1.0-r), 2.0)) * p_rays;
  spike = max(spike, r - 0.49 - 0.47 * p_rays);
  float outline = min(rim, spike);
  float body = smoothstep(0.04, 0.52, r + 0.44 * (heat-0.5));
  vec3 surface = mix(c2, c0, body);
  surface = mix(surface, c1, 0.5 * smoothstep(0.39, 0.52, r + 0.15 * (cells-0.5)));
  vec3 light = mix(c1, c2, fillw(spike, 0.12));
  vec3 rgb = mix(light, surface, fillw(d, 0.37));
  float veil = halo(max(d, 0.0), 0.31) * 0.68 * (1.0-smoothstep(0.8,1.0,r));
  float a = max(fillw(outline, 0.24), EDGE * veil);
  return vec4(inked(rgb, outline * 2.3), a);
}`,
});
