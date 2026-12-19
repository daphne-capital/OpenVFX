import { defineShape } from '../core/define.ts';

/** The glass, winding and transmitted light share a silhouette and a cylindrical fabric coordinate. */
export const wrappedFlask = defineShape({
  name: 'cloth-wrapped-flask',
  about: 'A stoppered flask with wound linen, dark turned hems and light escaping along the bias.',
  params: { layer: 0, folds: 4, slant: 0.18, gap: 0.04, offset: 0, pulse: 1, focus: 0, transmission: 1 },
  glsl: `float flaskBox(vec2 q, vec2 b, float r) {
  vec2 a = abs(q) - b + r;
  return min(max(a.x, a.y), 0.0) + length(max(a, 0.0)) - r;
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float ax = abs(x);
  float shoulder = smoothstep(0.02, 0.45, y);
  float side = 0.555 - 0.375 * shoulder - 0.037 * pow(abs(y + 0.29), 2.0);
  float body = max(flaskBox(uv - vec2(0.0, -0.075), vec2(0.56, 0.735), 0.16), ax - side);
  float lip = flaskBox(uv - vec2(0.0, 0.655), vec2(0.242, 0.084), 0.038);
  float cork = flaskBox(uv - vec2(0.0, 0.763), vec2(0.162 + 0.14 * (y - 0.76), 0.103), 0.025);
  float glass = min(body, lip);
  float edge = min(glass, cork);
  float radial = x / max(0.13, side);
  float rim = smoothstep(0.69, 1.0, abs(radial));
  if (p_layer < 0.5) {
    float soft = 1.0 - smoothstep(0.05, 0.65, abs(x + 0.19));
    vec3 tint = mix(c1, c0, 0.12 + 0.71 * smoothstep(0.31, 0.66, abs(radial)));
    tint *= 0.53 + 0.35 * soft - 0.24 * rim;
    float beam = stroke(radial + 0.62, 0.16) * smoothstep(0.08, 0.31, y);
    float heel = stroke(y + 0.743 - x*x*0.21, 0.034) * (1.0 - smoothstep(0.26, 0.47, ax));
    tint = mix(tint, c2, max(beam, heel) * 0.83);
    float shine = stroke(y - 0.691 - x*x*0.19, 0.031);
    vec3 collar = mix(c1 * 0.5, c0, smoothstep(0.58, 0.68, y));
    tint = mix(tint, mix(collar, c2, shine * 0.83), fillw(lip, 0.1));
    float grain = vnoise(vec2(x * 38.0, y * 62.0));
    vec3 plug = mix(c1, c0, 0.25) * (0.36 + 0.33 * grain + 0.32 * smoothstep(0.81, 0.84, y));
    tint = mix(tint, plug, fillw(cork, 0.1) * (1.0 - fillw(lip, 0.1)));
    return vec4(inked(tint, edge * 1.5), fillw(edge, 0.22));
  }

  // The bias changes at the tucked-over top flap; the courses bow around the belly.
  float bend = x*x * 0.31 + 0.016 * sin(8.0*x + p_offset);
  float top = 0.228 + bend - x*p_slant;
  float bottom = -0.694 + 0.16*x*x + 0.052*x;
  float along = y - bend - x*p_slant + 0.02 * sin(6.0*y + p_offset + 3.0*x);
  float winding = (along + 0.65) * p_folds + 0.045 * p_offset;
  float course = fract(winding);
  float flap = top - 0.218 - y;
  float fold = min(course, 1.0 - course) / p_folds;
  float seam = min(max(fold, -flap), abs(flap));
  float ridge = 0.019 * sin(6.283185 * course) + 0.011 * sin(23.0*y + p_offset);
  float cloth = max(max(y - top, bottom - y), ax - side - 0.042 - ridge);
  float horizontal = x - p_focus + 0.065 * sin(8.0*y + p_offset);
  float hot = length(vec2(horizontal * 1.38, (y + 0.24) * 1.14));
  float radiance = (1.0 - smoothstep(0.0, 0.42 + 0.42*p_pulse, hot)) * p_transmission * p_pulse;
  if (p_layer < 1.5) {
    float roll = mix(0.42 + 0.58 * sin(3.14159 * course), 0.89 + 0.10 * sin(30.0*flap), 1.0 - smoothstep(-0.02, 0.0, flap));
    float weave = sin(156.0*along) * sin(144.0*x + 9.0*along);
    float shade = (0.37 + 0.52 * roll) * (1.0 - 0.48 * smoothstep(0.28, 0.63, ax)) + 0.043 * weave;
    // The exposed nap catches a second dye on the rounded face of each turn.
    float nap = smoothstep(0.64, 0.98, roll) * (0.66 - 0.29 * abs(radial));
    vec3 dye = mix(c0, c2, nap);
    vec3 clothColor = dye * shade;
    clothColor *= 0.41 + 0.59 * smoothstep(0.0, 0.056, seam);
    float hem = stroke(top - y - 0.037, 0.018) + stroke(y - bottom - 0.031, 0.015);
    float thread = stroke(top - y - 0.066, 0.021) * smoothstep(-0.3, 0.25, cos(69.0*x + 8.0*y));
    clothColor = mix(clothColor, c2, min(1.0, 0.39 * hem + 0.84 * thread));
    clothColor = mix(clothColor, c1, 0.36 * radiance);
    return vec4(inked(clothColor, cloth * 1.6), fillw(cloth, 0.18));
  }
  float distanceToGap = seam - p_gap * (0.42 + 0.37 * radiance + 0.17 * sin(9.0*x + 5.0*y));
  float core = fillw(max(distanceToGap, cloth + 0.021), 0.046);
  float diffused = halo(max(0.0, distanceToGap), 0.078) * fillw(cloth, 0.15);
  float strength = radiance * (0.56 * diffused + 0.69 * core);
  vec3 lightColor = mix(c0, c1, smoothstep(0.09, 0.68, radiance));
  lightColor = mix(lightColor, c2, core * smoothstep(0.36, 1.0, radiance));
  if (EDGE < 0.2) return vec4(lightColor, core * smoothstep(0.025, 0.15, radiance));
  return vec4(lightColor, min(1.0, strength));
}`,
});

export const flaskAura = defineShape({
  name: 'cloth-flask-aura', about: 'Light collecting around the fabric before feathering into the air.',
  params: { pulse: 1, focus: 0, transmission: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_focus * 0.5, -0.115);
  float d = length(q * vec2(1.0, 1.14));
  float reach = 0.54 + 0.31*p_pulse;
  float a = 1.0 - smoothstep(0.08, reach, d);
  vec3 tint = mix(c1, c0, a);
  if (EDGE < 0.2) {
    // Short crescents keep the surrounding light distinct from the solid cloth in flat styles.
    float arc = length(q * vec2(1.0, 1.24)) - reach * 0.77;
    float taper = 1.0 - smoothstep(0.01, 0.34, abs(q.y - 0.07*q.x));
    float band = abs(arc) - 0.066 * taper * p_transmission;
    return vec4(mix(c0, c1, 0.52 - 0.42*taper), fillw(max(band, 0.06 - taper), 0.08));
  }
  return vec4(tint, a * (0.32 + 0.51*p_pulse) * p_transmission);
}`,
});
