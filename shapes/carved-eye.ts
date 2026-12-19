import { defineShape } from '../core/define.ts';

export const eyeStone = defineShape({
  name: 'eye-stone',
  about: 'A chipped piece of slate, lit along the top fracture and split at the corners.',
  params: { grain: 0, wear: 1, tint: 0.4, stoneHeight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  uv.y /= p_stoneHeight;
  vec2 q = uv + vec2(p_grain * 6.0, 2.3);
  float grit = vnoise(q * 42.0);
  float strata = vnoise(q * vec2(5.0, 12.0));
  float chip = p_wear * (0.07 * (strata - 0.5) + 0.026 * (grit - 0.5));
  vec2 a = abs(uv);
  float side = a.x - 0.898 + uv.y * 0.09;
  float end = a.y - 0.64 + uv.x * 0.055;
  float corner = dot(a, vec2(0.63, 0.78)) - 0.815 + uv.x * uv.y * 0.09;
  float d = max(max(side, end), corner) + chip;
  float bevel = smoothstep(-0.092, -0.069, d + chip);
  float face = 0.45 + 0.16 * uv.y + p_wear * (0.19 * (strata - 0.5) + 0.12 * (grit - 0.5));
  float facet = side > max(end, corner) ? -sign(uv.x) * 0.5 : sign(uv.y);
  float value = mix(face, 0.38 + 0.24 * facet + chip * 2.0, bevel);
  float split = abs(a.x - 0.24 - 0.55 * a.y + 0.075 * sin(uv.y * 19.0 + p_grain * 4.0) + chip);
  float fissure = max(split - 0.014 * p_wear, 0.45 + uv.x * 0.06 - a.y);
  value *= 1.0 - 0.65 * fillw(fissure, 0.04);
  vec3 rock = mix(c0, c1, 0.12 + 0.14 * strata);
  rock = mix(rock, c2, 0.06 + 0.62 * bevel);
  float grey = (rock.r + rock.g + rock.b) / 3.0;
  rock = mix(vec3(grey), rock, p_tint);
  float polish = smoothstep(0.4, 1.0, p_tint);
  return vec4(inked(rock * mix(value, sqrt(max(value, 0.0)), polish), d), fillw(d, 0.25));
}`,
});

// Both sides of the cut and its filament use the same chisel path. The short
// strokes outside the lids fan away from the centre, like stamped sun rays.
const engraving = `
float eyeCut(vec2 v) {
  vec2 a = abs(v);
  float x = a.x / 0.735;
  float y = p_arch * (1.0 - x*x);
  float lid = max((a.y - y) / sqrt(1.0 + 7.4 * p_arch * p_arch * x*x), a.x - 0.735);
  float cut = abs(lid);
  float slot = floor(a.x / 0.199 + 0.5);
  float f = slot * 0.199;
  float h = a.y - p_arch * (1.0 - f*f / 0.54) - 0.097;
  float notch = abs(a.x - f - h * f * 1.2) + 0.14 * h;
  float ray = max(notch, max(-h, p_ray * (0.72 + 0.28 * cos(slot * 3.14159)) * -1.0 + h));
  return min(cut, max(ray, slot - 2.5));
}`;

export const eyeRecess = defineShape({
  name: 'eye-recess',
  about: 'A V-cut with a light-catching lower lip and a shadow under the upper lip.',
  params: { arch: 0.31, ray: 0.11, width: 0.04, grain: 0 },
  glsl: `${engraving}
vec4 shape(vec2 uv) {
  float cut = eyeCut(uv);
  float d = cut - 1.6 * p_width;
  float light = smoothstep(-0.02, 0.02, eyeCut(uv - vec2(-0.01, 0.019)) - cut);
  float tool = vnoise(uv * 55.0 + p_grain * 3.0);
  vec3 wall = mix(c0 * 0.18, mix(c1, c2, 0.3) * (0.48 + 0.23 * tool), light);
  vec3 shade = mix(c0 * 0.12, wall, smoothstep(0.46, 1.04, cut / p_width));
  return vec4(inked(shade, d * 4.0), fillw(d, 0.08));
}`,
});

export const eyeThread = defineShape({
  name: 'eye-thread',
  about: 'A hairline of light running out from the iris along both lids.',
  params: { arch: 0.31, ray: 0.11, width: 0.04, power: 1, crest: 0.5 },
  glsl: `${engraving}
vec4 shape(vec2 uv) {
  float d = eyeCut(uv);
  float crest = halo(abs(abs(uv.x) - p_crest), 0.16);
  float heat = p_power * (0.71 + 0.29 * crest);
  float w = p_width * (0.58 + 0.58 * heat);
  float line = stroke(d, max(w, PIXEL * 1.22));
  float spill = EDGE * 0.56 * halo(d, 0.118);
  vec3 hue = mix(c0, c1, smoothstep(0.35, 0.59, abs(uv.x)));
  vec3 fire = mix(hue, c2, 0.34 * crest);
  return vec4(fire * (0.48 + 0.5 * heat), max(line, spill * heat));
}`,
});

export const eyeIris = defineShape({
  name: 'eye-iris',
  about: 'A fluted circular inlay with a tapered vertical pupil and a concentric cut rim.',
  params: { pupil: 0.28, count: 16, power: 0.7, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.81;
  float angle = atan(uv.y, uv.x + 0.00001);
  float flute = 0.5 + 0.5 * cos(angle * p_count + p_grain * 6.28);
  float pupil = abs(uv.x) / p_pupil + pow(abs(uv.y) / 0.61, 1.55) - 1.0;
  float ring = stroke(r - 0.724, 0.065);
  float ribs = smoothstep(0.25, 0.5, r) * smoothstep(0.36, 0.77, flute);
  vec3 body = mix(c0, c1, 0.12 + 0.77 * ribs);
  body *= (0.44 + p_power * 0.55) * (1.0 - 0.38 * ribs) * (1.0 - 0.79 * smoothstep(0.58, 0.7, r));
  body = mix(body, c2 * (0.54 + 0.45 * p_power), ring);
  body = mix(body, c2, stroke(pupil * p_pupil, 0.04));
  body = mix(body, c1 * 0.09, fillw(pupil * p_pupil, 0.23));
  return vec4(inked(body, d), fillw(d, 0.3));
}`,
});
