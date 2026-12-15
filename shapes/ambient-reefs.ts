// Shapes for the coral spawning effect (ambient.reefs).
import { defineShape } from '../core/define.ts';

/**
 * A row of coral polyps seen from above, lying on the reef flat. Each is a round body with a crown of petal-like
 * tentacles that swell and then open round a mouth where a pink bundle shows. gap and radius are in units, not
 * fractions: the row keeps its real spacing at any quad size. c0 is the body, c1 the bundle in the mouth and c2 the
 * pale tips of the tentacles.
 */
export const polypRow = defineShape({
  name: 'polyp-row',
  about: 'A row of coral polyps from above: round bodies whose tentacles open round a mouth. grow swells them, open opens them.',
  params: { gap: 0.9, radius: 0.32, grow: 1, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float cell = floor(p.x / p_gap + 0.5);
  float dBody = 1e3;
  vec3 rgb = c0;
  float tip = 0.0;
  float mouth = 0.0;
  float bundle = 0.0;
  for (int k = -1; k <= 1; k++) {
    float id = cell + float(k);
    float h = hash21(vec2(id, 7.0 + floor(PLAY * 40.0)));
    float h2 = hash21(vec2(id, 31.0));
    vec2 c = vec2((id + (h - 0.5) * 0.35) * p_gap, (h2 - 0.5) * 0.4 * SIZE.y);
    float r0 = p_radius * (0.75 + 0.5 * h2) * p_grow;
    // A polyp too near the end of the quad is left out, so none is cut off by its edge.
    float room = step(abs(c.x) + r0 * 1.9 + 0.2, SIZE.x);
    vec2 q = p - c;
    float ang = atan(q.y, q.x) + h * 6.2831853;
    float crown = 0.5 + 0.5 * cos(ang * 6.0);
    float reach = r0 * (1.0 + 0.55 * p_open * crown);
    float d = (length(q) - reach) * 0.8 + (1.0 - room) * 1e3;
    if (d < dBody) {
      dBody = d;
      tip = smoothstep(0.55, 1.0, crown) * p_open * smoothstep(0.35 * r0, reach, length(q));
      mouth = 1.0 - smoothstep(0.0, 1.0, (length(q) - r0 * 0.32 * p_open) / max(r0 * 0.12, 0.02));
      bundle = 1.0 - smoothstep(0.0, 1.0, (length(q) - r0 * 0.2 * p_open) / max(r0 * 0.1, 0.02));
    }
  }
  vec3 body = mix(c0, c2, clamp(tip, 0.0, 1.0));
  body = mix(body, c0 * 0.55, mouth * 0.7);
  body = mix(body, c1, bundle * step(0.05, p_open));
  // The distance so far is in units: the shape's helpers want it in uv units.
  float du = dBody / SIZE.y;
  float a = max(fill(du), EDGE * 0.4 * halo(max(du, 0.0), 0.12));
  // A polyp swelled down to nothing leaves nothing, not the glow or ink of a point.
  a *= smoothstep(0.02, 0.12, p_grow);
  return vec4(inked(body, du), a);
}`,
});
