// Bobbing poison droplet icon with a simple skull-like face cut into it (angled eye sockets and a skeletal grin).
// Built from an exact uneven-capsule SDF so edges, ink outlines, squash-and-stretch and pixel art stay crisp even at 96 px.
import { defineShape } from '../core/define.ts';

export const poisonDroplet = defineShape({
  name: 'poison-droplet',
  about:
    'A plump liquid droplet in c0 with c2 belly shading, a glossy c1 sheen and a dark skull-like face (angled ' +
    'eye sockets and a skeletal grin line) cut into its centre. Supports squash-and-stretch and flat themes.',
  params: {
    /** Area-preserving squash (> 0 widens and flattens; < 0 stretches taller). */
    squash: 0,
    /** Size of the cut-in skull eyes and grin line: 0 is a plain droplet, 1 normal, 1.4 bold. */
    face: 1,
    /** 1 for hard-edged themes (fx.look.solid > 0): crisp cel shading and no soft outer glow. */
    solid: 0,
  },
  glsl: `
float sdUnevenCapsule(vec2 p, float r1, float r2, float h) {
  p.x = abs(p.x);
  float b = (r1 - r2) / h;
  float a = sqrt(max(1.0 - b * b, 1e-4));
  float k = dot(p, vec2(-b, a));
  if (k < 0.0) return length(p) - r1;
  if (k > a * h) return length(p - vec2(0.0, h)) - r2;
  return dot(p, vec2(a, b)) - r1;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sq = clamp(p_squash, -0.25, 0.45);
  float sx = 1.0 + sq;
  float sy = max(0.55, 1.0 - sq * 0.72);
  // Squash around the lower belly so the droplet compresses convincingly before letting go a bubble.
  vec2 q = vec2(uv.x / sx, (uv.y + 0.16) / sy - 0.16);
  float d = sdUnevenCapsule(q - vec2(0.0, -0.22), 0.48, 0.055, 0.84) * min(sx, sy);

  float body = fill(d);
  float outer = (1.0 - S) * EDGE * 0.38 * halo(max(d, 0.0), 0.18) * (1.0 - smoothstep(0.86, 1.0, length(uv)));
  float cover = max(body, outer);
  if (cover < 0.001) return vec4(0.0);

  // Plump liquid shading: deeper c2 crescent along lower-right rim, bright c0 main body.
  float shadeAxis = dot(q - vec2(-0.08, 0.05), normalize(vec2(0.55, -0.82)));
  float shade = mix(smoothstep(0.08, 0.52, shadeAxis), step(0.28, shadeAxis), S * 0.7);
  vec3 base = mix(c0, c2, shade * 0.58);

  // Glossy liquid highlight on the upper-left curve plus a crisp toxic rim catch-light in c1 (accent).
  vec2 sp = rot2(-0.42) * (q - vec2(-0.19, 0.21));
  float dSpec = (length(sp / vec2(0.078, 0.18)) - 1.0) * 0.078;
  float spec = fillw(dSpec, 0.12) * body;
  // Upper-left bright rim band so the third colour (c1) visibly rims the droplet in every theme.
  float rimSide = smoothstep(-0.1, 0.55, dot(normalize(q + vec2(1e-4)), normalize(vec2(-0.55, 0.84))));
  float rimBand = (1.0 - smoothstep(-0.11, -0.02, -d)) * smoothstep(-0.12, -0.02, d) * rimSide * body;
  vec3 col = mix(base, c1, clamp(spec * mix(0.85, 0.95, S) + rimBand * mix(0.62, 0.72, S), 0.0, 1.0));

  // Cut-in skull-like face: two hollow menacing eye sockets (angled inner brow) and a flat toothed skeletal grin.
  float f = clamp(p_face, 0.0, 1.4);
  if (f > 0.05) {
    float eyeR = max(0.112 * f, S * 0.95 * PIXEL);
    vec2 eyeP = vec2(abs(q.x) - 0.172, q.y + 0.14);
    float dEyeBall = length(eyeP * vec2(0.95, 1.05)) - eyeR;
    // Slight inward-angled brow cut across the top-inner corner gives an unmistakable skull expression (not a happy smile).
    float browCut = (q.y + 0.14) - (0.042 * f + 0.34 * (abs(q.x) - 0.172));
    float dEyes = max(dEyeBall, browCut);

    // Straight skeletal grin line with three subtle vertical tooth ticks (stays a clean bold grin at 96 px & pixel).
    float grinW = 0.175 * f;
    float grinH = max(0.038 * f, S * 0.65 * PIXEL);
    float dBar = length(vec2(max(0.0, abs(q.x) - grinW), q.y + 0.395)) - grinH;
    // Vertical tooth cross-ticks at x = 0 and x = +-0.105 * f.
    float toothX = min(abs(q.x), abs(abs(q.x) - 0.105 * f));
    float dTicks = length(vec2(toothX, max(0.0, abs(q.y + 0.395) - 0.062 * f))) - max(0.022 * f, S * 0.45 * PIXEL);
    float dGrin = min(dBar, dTicks);

    float dFace = min(dEyes, dGrin);
    float faceA = fillw(dFace, 0.14) * body;
    vec3 cutCol = c2 * mix(0.12, 0.18, S);
    col = mix(col, cutCol, faceA);
  }

  vec3 solidRgb = inked(col, d);
  vec3 outCol = mix(c0, solidRgb, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});
