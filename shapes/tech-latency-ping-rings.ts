// Custom WGSL-portable shapes for tech.latency-ping-rings:
// 1. glassBeaconTower: a faceted glass signal beacon on a tapered valley plinth whose internal core flashes on launch and reply.
// 2. pingWaveRing: a foreshortened 3D travelling ring of light with a directional leading crest and clean thin-to-zero echo decay.
import { defineShape } from '../core/define.ts';

export const glassBeaconTower = defineShape({
  name: 'latency-glass-beacon',
  about: 'A faceted glass signal beacon on a tapered plinth whose crystal core flashes as it sends or answers a ping.',
  thin: '',
  params: {
    scale: 1,
    flash: 0,
    side: -1,
  },
  glsl: `float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float sc = max(p_scale, 1e-4);
  vec2 p = uv / sc;

  // Tapered dark valley plinth / pedestal at the bottom of the beacon.
  float plinthW = mix(0.46, 0.3, clamp((p.y + 0.68) / 0.4, 0.0, 1.0));
  float plinthD = sdRoundedBox(p - vec2(0.0, -0.47), vec2(plinthW, 0.2), 0.045);

  // Broad faceted glass lantern chamber sitting atop the plinth.
  float glassD = sdRoundedBox(p - vec2(0.0, 0.08), vec2(0.3, 0.34), 0.08);

  // Pointed crystal crown cap atop the glass chamber.
  float capT = clamp((p.y - 0.4) / 0.24, 0.0, 1.0);
  float capW = mix(0.27, 0.03, capT);
  float capD = sdRoundedBox(p - vec2(0.0, 0.51), vec2(capW, 0.12), 0.03);

  float d = min(plinthD, min(glassD, capD));
  float aa = EDGE > 0.2 ? 0.02 : max(0.009, PIXEL * 0.85);

  // Separate regions cleanly: plinth (c2 secondary), glass chamber (c0 primary), active internal lens (c1 accent).
  float onGlass = 1.0 - smoothstep(-aa, aa, min(glassD, capD));
  float onPlinth = (1.0 - smoothstep(-aa, aa, plinthD)) * (1.0 - onGlass);

  // Pedestal shading with crisp metallic collar band right below the glass chamber.
  float collar = 1.0 - smoothstep(0.042, 0.042 + aa, abs(p.y + 0.25));
  vec3 plinthCol = mix(c2 * 0.72, c2, 0.42 + 0.4 * clamp((p.x * -p_side + 0.42) / 0.84, 0.0, 1.0));
  plinthCol = mix(plinthCol, c0, collar * 0.5);

  // Faceted crystal lantern body: bright bevel facing across the valley (-p_side), deeper facet on outer back.
  float facet = clamp((p.x * -p_side + 0.28) / 0.56, 0.0, 1.0);
  float rib = 1.0 - smoothstep(0.02, 0.02 + aa, abs(abs(p.x) - 0.14));
  vec3 glassCol = mix(mix(c2, c0, 0.48), c0, 0.32 + 0.68 * facet);
  glassCol = mix(glassCol, c2 * 0.84, rib * 0.35);

  // Internal crystal emitter core that swells dramatically and blazes in c1 (accent) when flashing.
  vec2 coreP = p - vec2(0.0, 0.1);
  float f = clamp(p_flash, 0.0, 1.0);
  float coreR = mix(0.11, 0.27, f);
  float coreD = length(vec2(coreP.x * 1.05, coreP.y * 0.88)) - coreR;
  float coreMask = 1.0 - smoothstep(-aa, aa + 0.04 * EDGE, coreD);
  glassCol = mix(glassCol, c1, coreMask * (0.65 + 0.35 * f));
  // Full-chamber active beacon illumination wash so flash turns unmistakably vivid in flat themes too.
  glassCol = mix(glassCol, c1, f * 0.58);

  vec3 col = mix(plinthCol, glassCol, onGlass);
  // Crown highlight intensifies sharply during flash.
  float capRim = (1.0 - smoothstep(-aa, aa, capD)) * (1.0 - onPlinth);
  col = mix(col, c1, capRim * (0.28 + 0.62 * f));

  float bodyA = fill(d * sc);
  if (EDGE > 0.2) {
    float flareHalo = halo(max(length(coreP * sc) - coreR * sc, 0.0), 0.2 + 0.2 * f) * EDGE * (0.16 + 0.64 * f);
    vec3 outCol = mix(c1, col, clamp(bodyA * 1.15, 0.0, 1.0));
    return vec4(outCol, clamp(max(bodyA, flareHalo), 0.0, 1.0));
  }
  return vec4(inked(col, d * sc), bodyA);
}`,
});

export const pingWaveRing = defineShape({
  name: 'latency-ping-wave-ring',
  about: 'A foreshortened upright ring of light travelling horizontally across a gap, with a bright directional crest.',
  thin: 'width',
  params: {
    radius: 0.68,
    width: 0.16,
    dir: 1,
    dim: 1,
    tilt: 0.48,
  },
  glsl: `vec4 shape(vec2 uv) {
  float rx = max(0.16, p_radius * p_tilt);
  float ry = max(0.22, p_radius);
  // Smooth ellipse distance approximation in uv units.
  vec2 q = vec2(uv.x / rx, uv.y / ry);
  float lenQ = max(length(q), 1e-4);
  float dEll = (lenQ - 1.0) * min(rx, ry);

  // Width scales cleanly with p_width and shrinks smoothly to zero only as p_dim approaches 0.
  float w = min(0.24, max(0.0, p_width * clamp(p_dim * 1.15, 0.0, 1.0)));
  float d = abs(dEll) - w * 0.5;

  // Directional leading rim facing the travel direction (+1 outbound right, -1 return left).
  float lead = clamp((uv.x * p_dir) / max(rx, 1e-4) * 0.5 + 0.5, 0.0, 1.0);
  float centerBand = 1.0 - smoothstep(0.0, max(w * 0.45, 0.02), abs(dEll));
  vec3 col = mix(c2, c0, 0.35 + 0.65 * lead);
  col = mix(col, c1, centerBand * (0.45 + 0.5 * lead));

  if (w < 0.005) return vec4(col, 0.0);

  float bodyA = fill(d);
  if (EDGE > 0.2) {
    float g = halo(max(d, 0.0), min(w * 0.9 + 0.03, 0.2)) * EDGE * 0.5 * clamp(p_dim, 0.0, 1.0);
    return vec4(col, clamp(max(bodyA, g) * clamp(0.25 + 0.75 * p_dim, 0.0, 1.0), 0.0, 1.0));
  }
  // Keep toon outline proportional so thin rings stay colourful rather than turning all ink.
  float inkD = d * max(1.0, 0.16 / max(w, 1e-4));
  return vec4(inked(col, inkD), bodyA);
}`,
});
