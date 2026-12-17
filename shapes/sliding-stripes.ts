import { defineShape } from '../core/index.ts';

// One projector aperture, sampled by the shadow, afterglow and bright passes.
export const slidingStripes = defineShape({
  name: 'sliding-stripes',
  about: 'Slatted light crossing a foreshortened patch or bending around the folds of a shirt.',
  params: { count: 4, tilt: 0.3, phase: 0, beam: 0.43, smear: 0.2, fabric: 0, aperture: 1, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y;
    float x = uv.x - 0.13 * y * (1.0 - p_fabric);
    float side = abs(x);
    float field = max(side - 0.82 + 0.06 * y, abs(y + 0.11 * x) - 0.61);
    float shoulder = abs(uv.x);
    float torso = max(shoulder - 0.47 + 0.045 * cos(4.0 * y), abs(y) - 0.77);
    vec2 arm = vec2(shoulder - 0.566, y - 0.405);
    float sleeve = max(abs(arm.x * 0.86 + arm.y * 0.51) - 0.229,
                       abs(arm.y * 0.86 - arm.x * 0.51) - 0.29);
    float shirt = max(min(torso, sleeve), 0.214 - length(vec2(uv.x, y - 0.8)));
    shirt = max(shirt, y - 0.78 + 0.32 * max(shoulder - 0.24, 0.0));
    float border = mix(field, shirt, p_fabric);
    float fold = sin(22.0 * uv.x + 1.7 * y) + 0.45 * sin(37.0 * uv.x - 3.0 * y);
    float projected = (uv.x - y * p_tilt + p_fabric * 0.048 * fold) / (1.0 - 0.09 * y);
    float pitch = 1.8 / p_count;
    float cycle = projected / pitch - p_phase + 0.16 * (PLAY - 0.5);
    float trail = fract(0.5 * p_beam - cycle);
    float across = fract(cycle + 0.5) - 0.5;
    float halfBeam = 0.5 * p_beam;
    float edge = abs(across) - halfBeam;
    float room = 1.0 - p_beam;
    float soft = smoothstep(0.0, 0.22, -border);
    float open = p_aperture * mix(0.5 + 0.5 * soft, 1.0, p_fabric);
    float d = edge + halfBeam * (1.0 - open);
    vec3 paint = c0;
    float light = 1.0;
    if (p_pass < 0.5) {
      d = -edge + 0.5 * room * (1.0 - open);
      float bounce = smoothstep(0.06, 0.47, abs(across));
      paint = c0 * (0.22 + 0.23 * bounce + 0.08 * (0.6 - y));
      light = 0.84;
    } else if (p_pass < 1.5) {
      float lengthTail = room * p_smear * (0.96 + 0.04 * sin(32.0 * y));
      float behind = trail - p_beam * (0.5 + 0.5 * open);
      float reach = lengthTail * open;
      float overlap = halfBeam * 0.28;
      d = abs(behind - (reach - overlap) * 0.5) - (reach + overlap) * 0.5;
      float heat = pow(clamp(1.0 - behind / max(reach, 0.001), 0.0, 1.0), 2.0);
      paint = mix(c1 * 0.3, c0, heat);
      light = 0.18 + 0.81 * sqrt(heat);
    } else {
      float t = clamp(across / p_beam + 0.5, 0.0, 1.0);
      float lip = smoothstep(0.74, 0.91, t);
      float line = 1.0 - smoothstep(0.022, 0.055, abs(t - 0.67));
      paint = mix(c0, c1, 0.64 * (1.0 - smoothstep(0.0, 0.52, t)));
      paint = mix(paint, c2, 0.82 * lip + 0.36 * line);
      light = 0.91;
    }
    float dist = max(border, d * pitch);
    float relief = mix(1.0, 0.77 + 0.19 * cos(22.0 * uv.x + 1.7 * y), p_fabric);
    float feather = mix(0.37 + 0.63 * soft, 1.0, p_fabric);
    float coverage = fillw(dist, min(0.21, pitch * 0.41));
    if (EDGE > 0.2) coverage *= light * feather;
    return vec4(inked(paint * relief, dist * 3.5), coverage);
  }`,
});
