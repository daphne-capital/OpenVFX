// A sword seen from the side, for a swing: grip, guard and a pointed blade with a band of light that slides along it.
import { defineShape } from '../core/define.ts';

/**
 * A straight sword lying along the quad's x axis, hilt at the left end and point at the right. `band` is where the
 * band of light is along the blade (0 at the guard, 1 at the point; outside 0 to 1 it is off the steel), `sw` its width
 * in the same units and `edge` how much the cutting edge (the lower side) shines. `c0` is the steel, `c1` the band of
 * light and `c2` the guard, grip and the line along the edge.
 */
export const steelBlade = defineShape({
  name: 'steel-blade',
  about: 'A sword in side view with a band of light that slides from the guard to the point.',
  params: { band: -0.3, sw: 0.18, edge: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // Drawn a little inside the quad, so no part of the sword is cut off by its edge.
  uv *= 1.08;
  float t = uv.x * 0.5 + 0.5;
  // The blade: as wide as half the quad's height along most of its length, narrowing to a point over the last fifth.
  float hw = 0.5 * (1.0 - 0.25 * t) * mix(1.0, 0.0, clamp((t - 0.78) / 0.22, 0.0, 1.0));
  float dBlade = max(abs(uv.y) - hw, (0.14 - t) * 2.0);
  // The guard across the blade's foot and the grip behind it.
  float dGuard = max(abs(uv.x - (-1.0 + 0.22)) - 0.07, abs(uv.y) - 0.95);
  float dGrip = max(abs(uv.y) - 0.24, max((t - 0.09) * 2.0, -t * 2.0));
  float cover = max(fill(dBlade), max(fill(dGuard), fill(dGrip)));
  // Steel: lighter above the fuller, darker below it, with a thin darker groove down the middle.
  float shade = mix(0.72, 1.0, smoothstep(-0.5, 0.5, uv.y));
  float groove = (1.0 - smoothstep(0.03, 0.08, abs(uv.y - 0.04))) * step(0.22, t) * step(t, 0.78);
  vec3 steel = c0 * shade * (1.0 - 0.22 * groove);
  // The cutting edge: a line of the guard colour along the lower side of the blade.
  float lowEdge = (1.0 - smoothstep(0.0, 0.22, uv.y + hw)) * step(0.0, uv.y + hw + 0.04) * step(0.16, t);
  steel = mix(steel, c2, clamp(lowEdge * 0.9 * p_edge, 0.0, 1.0));
  // The band of light: slanted a little, so it reads as a reflection rather than a stripe, brightest at the middle.
  float bx = (t + 0.1 * uv.y - p_band) / max(p_sw, 0.02);
  float band = exp(-bx * bx) * step(0.14, t);
  vec3 rgb = mix(steel, c1, clamp(band * 1.15, 0.0, 1.0));
  float onBlade = fill(dBlade);
  vec3 metal = c2 * mix(0.7, 1.0, smoothstep(-0.9, 0.9, uv.y));
  rgb = mix(metal, rgb, onBlade);
  return vec4(rgb, cover);
}`,
});
