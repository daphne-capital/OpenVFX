import { defineShape } from '../core/index.ts';

// Fold the disc into one sector per blade. Bend the sector towards the
// trailing edge, leaving the root straight where it enters the bearing.
export const sweptRotor = defineShape({
  name: 'swept-rotor',
  about: 'Swept propeller blades with a bevel, safety bands and optional hollow scoops.',
  params: { blades: 3, chord: 0.19, sweep: 0.34, cup: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float stepA = 6.2831853 / p_blades;
    float bend = p_sweep * smoothstep(0.17, 0.98, r);
    float a = mod(atan(uv.y, uv.x + 0.00001) + bend + stepA * 0.5, stepA) - stepA * 0.5;
    vec2 q = r * vec2(cos(a), sin(a));
    float x = q.x;
    float y = q.y;
    float w = p_chord * (0.29 + 0.71 * smoothstep(0.12, 0.78, x));
    float tip = x - 0.914 + 0.23 * y + 1.8 * y * y;
    float edge = max(0.12 - x, abs(y) - w);
    float d = length(max(vec2(tip, edge) + 0.044, 0.0)) + min(max(tip, edge) + 0.044, 0.0) - 0.044;
    float ridge = y / max(w, 0.01) + 0.32 - 0.58 * x;
    vec3 face = mix(c1, c0, smoothstep(-0.06, 0.04, ridge));
    face = mix(face, c2, fillw(abs(tip + 0.124) - 0.047, 0.08));
    face = mix(face, c2, fillw(abs(tip + 0.044) - 0.014, 0.03));
    if (p_cup > 0.5) {
      float arm = max(abs(y) - 0.044, max(0.11 - x, x - 0.75));
      vec2 bowl = vec2((x - 0.715) * 0.94, y);
      float rad = p_chord * 1.19;
      float shell = max(length(bowl) - rad, y - rad * 0.26);
      float lip = length(vec2(bowl.x, (y - rad * 0.24) * 2.4)) - rad;
      d = min(arm, min(shell, lip));
      face = mix(c1, c0, fillw(shell, 0.16));
      face = mix(face, c2, fillw(lip, 0.12));
      face = mix(face, c1, fillw(lip + rad * 0.29, 0.1));
    }
    return vec4(inked(face, d * 1.7), fillw(d, 0.22));
  }`,
});

export const rotorBearing = defineShape({
  name: 'rotor-bearing',
  about: 'A stepped bearing with a hexagonal spindle and three recessed bolts.',
  params: { lock: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001);
    float nut = r * cos(mod(a + 0.523599, 1.047198) - 0.523599);
    vec3 col = mix(c1, c0, fillw(abs(r - 0.76) - 0.105, 0.19));
    col = mix(col, c2, fillw(nut - 0.46, 0.4));
    col = mix(col, mix(c1, c0, p_lock), fillw(r - 0.26, 0.2));
    float b = mod(a + 1.047198, 2.094395) - 1.047198;
    float bolt = length(r * vec2(cos(b), sin(b)) - vec2(0.755, 0.0));
    col = mix(col, c1, fillw(bolt - 0.083, 0.12));
    return vec4(inked(col, r - 0.94), fill(r - 0.94));
  }`,
});
