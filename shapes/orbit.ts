// Orbital ring shapes for tilted crossing paths around a character or relic.
import { defineShape } from '../core/define.ts';

/**
 * One to five tilted elliptical rings crossing around the centre, with front/back depth splitting (`half`: -1 back,
 * +1 front, 0 both) so a central glow or body can sit between the far and near arcs.
 *
 * In soft themes the far arcs dim smoothly and carry a gentle halo; in flat themes (`flat > 0.5`) everything stays
 * solid at full alpha and dims the back arcs by colour (`c1`) and thickness, cutting cleanly to nothing once `width`
 * thins below the disappear threshold.
 */
export const orbitRings = defineShape({
  name: 'orbit-rings',
  about: 'Tilted crossing elliptical orbit paths with front/back depth split so a centre glow sits between the arcs.',
  params: {
    rings: 3,
    opening: 0.28,
    radius: 0.72,
    tilt: 0.38,
    width: 0.02,
    half: 0,
    dim: 0.3,
    bloom: 1,
    roll: 0,
    shimmer: 1,
    flat: 0,
  },
  glsl: `float sdEllipse(vec2 q, float a, float b) {
  vec2 ab = vec2(a, b);
  vec2 k0 = q / ab;
  float len0 = length(k0);
  if (len0 < 1e-4) return -min(a, b);
  vec2 k1 = q / (ab * ab);
  float len1 = length(k1);
  return len0 * (len0 - 1.0) / max(len1, 1e-4);
}

vec4 shape(vec2 uv) {
  if (p_rings < 0.5 || p_width <= 0.0005) return vec4(0.0);
  // In flat/pixel themes, cut cleanly to nothing once close.p.width has thinned below a sliver so no stray dots remain.
  if (p_flat > 0.5 && p_width < 0.005) return vec4(0.0);

  float edgeFade = 1.0 - smoothstep(0.86, 0.98, length(uv));
  float outA = 0.0;
  vec3 outRgb = vec3(0.0);
  float rgbW = 0.0;
  float count = clamp(floor(p_rings + 0.5), 1.0, 5.0);
  // Follow the motes' expansion on the part clock, including through a live retime.
  float back = clamp(T / p_opening, 0.0, 1.0) - 1.0;
  float scale = 1.0 + 0.85 * back * back * (2.70158 * back + 1.70158);
  float halfWBase = p_width * 0.5;
  float cell = max(PIXEL, 0.7071 * length(fwidth(uv)));

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi, count - 0.5);
    float ang = p_roll + 0.42 + fi * (3.14159265 / count);
    float rScale = 1.0 + 0.06 * cos(fi * 1.9);
    float tScale = clamp(p_tilt * (1.0 + 0.14 * sin(fi * 2.3 + 1.0)), 0.14, 0.85);
    float a = p_radius * rScale * scale;
    float b = a * tScale;

    // rot2 rotates sample coordinates clockwise, the inverse of the mote projection.
    vec2 q = rot2(ang) * uv;
    float d = sdEllipse(q, a, b);
    float zVal = clamp(-q.y / max(b, 0.001), -1.0, 1.0);

    float mask = on;
    if (p_half < -0.5) {
      mask *= p_flat > 0.5 ? step(zVal, 0.02) : (1.0 - smoothstep(-0.02, 0.05, zVal));
    } else if (p_half > 0.5) {
      mask *= p_flat > 0.5 ? step(-0.02, zVal) : smoothstep(-0.05, 0.02, zVal);
    }

    float w = halfWBase * (zVal < 0.0 ? 0.72 : 1.0);
    if (p_flat > 0.5) {
      // In pixel themes, guarantee at least 0.65 art-pixel half-width so thin ellipses stay unbroken lines.
      // Thin rings are coloured cleanly without ink outlines (which would turn a narrow band into dark speckles).
      float pw = max(w, 0.74 * cell);
      float cov = stroke(d, pw) * mask;
      if (cov > 0.001) {
        vec3 col = zVal < 0.0 ? c1 : mix(c0, c2, 0.46 * smoothstep(0.24, 0.88, zVal));
        outRgb = outA <= 0.001 ? col : mix(outRgb, col, cov);
        outA = max(outA, cov);
        rgbW = 1.0;
      }
    } else {
      float depthFade = mix(p_dim, 1.0, smoothstep(-0.65, 0.65, zVal));
      float th = atan(q.y / max(b, 0.001), q.x / max(a, 0.001));
      float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
      float wave = mix(1.0, 0.76 + 0.24 * sin(th * 2.0 + dir * U * 6.2831853 + fi * 1.7), p_shimmer);

      float line = stroke(d, w);
      float glowA = EDGE * p_bloom * 0.42 * halo(max(abs(d) - w, 0.0), w * 4.0 + 0.04) * edgeFade;
      // Keep the rings graceful and translucent so the orbiting motes and their comet tails read as the focus.
      float ra = max(line * 0.72, glowA) * depthFade * wave * mask;
      if (ra > 0.001) {
        float hot = line * smoothstep(-0.1, 0.85, zVal);
        vec3 baseCol = mix(c1, c0, smoothstep(-0.65, 0.45, zVal));
        vec3 col = mix(baseCol, c2, hot * 0.54);
        outRgb += col * ra;
        rgbW += ra;
        outA = 1.0 - (1.0 - outA) * (1.0 - ra);
      }
    }
  }

  if (outA <= 0.001) return vec4(0.0);
  if (p_flat > 0.5) return vec4(outRgb, outA);
  return vec4(outRgb / max(rgbW, 0.001), outA);
}`,
});
