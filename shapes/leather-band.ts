import { defineShape } from '../core/index.ts';

// The top and bottom ellipses share a radius. Their vertical separation exposes
// the near cut edge and, through the hole, the far inner wall of the leather.
export const leatherBand = defineShape({
  name: 'leather-band',
  about: 'A pressed stack of hides, with a burnished face and a travelling saddle seam.',
  params: { layer: 0, tilt: 0.62, depth: 0.13, breadth: 0.26, angle: 0, count: 30, plies: 4, wear: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float outer = 0.78;
    float inner = outer - p_breadth;
    vec2 q = vec2(uv.x, (uv.y - p_depth * 0.5) / p_tilt);
    float r = length(q);
    float d = max(r - outer, inner - r);
    float a = atan(q.y, q.x + 0.00001) - p_angle - PLAY * 6.2831853;
    vec2 roll = vec2(cos(a), sin(a));
    float across = (r - inner) / p_breadth;
    if (p_layer < 0.5) {
      float y = uv.y + 0.5 * p_depth;
      float front = -sqrt(max(0.0, outer * outer - uv.x * uv.x)) * p_tilt;
      float back = sqrt(max(0.0, inner * inner - uv.x * uv.x)) * p_tilt;
      float high = mix(front, back, step(0.0, uv.y));
      float height = (y - high) / p_depth;
      float shell = length(vec2(uv.x, max(abs(uv.y) - p_depth * 0.5, 0.0) / p_tilt)) - outer;
      float hole = inner - length(vec2(uv.x, (abs(uv.y) + p_depth * 0.5) / p_tilt));
      float wall = max(shell, hole);
      float phase = atan(high / p_tilt, uv.x + 0.00001) - p_angle - PLAY * 6.2831853;
      vec2 fiber = vec2(cos(phase), sin(phase));
      float grade = vnoise(fiber * 9.0 + PLAY * 14.0);
      float ply = fract(height * p_plies + (grade - 0.5) * p_wear * 0.42);
      float crease = smoothstep(0.04, 0.24, ply) * (1.0 - smoothstep(0.76, 1.0, ply));
      vec3 edge = mix(c1, c0, 0.24 + 0.35 * grade);
      edge = mix(edge, c2, 0.42 * smoothstep(0.36, 0.76, ply));
      edge *= (0.38 + 0.59 * crease) * (0.96 - 0.22 * uv.x - 0.24 * step(0.0, uv.y));
      return vec4(inked(edge, wall), fillw(wall, 0.15));
    }
    if (p_layer < 1.5) {
      vec2 hide = roll * (r + 0.06 * sin(a * 4.0));
      float patches = vnoise(hide * 6.0 + PLAY * 16.0);
      float pores = vnoise(hide * 52.0);
      float grain = vnoise(roll * 12.0 + vec2(r * 41.0, r * 28.0));
      float rim = min(across, 1.0 - across);
      float lip = smoothstep(0.01, 0.13, rim);
      float score = 1.0 - smoothstep(0.012, 0.042, abs(rim - 0.13));
      float light = dot(q / max(0.001, r), vec2(-0.64, 0.76));
      float nap = clamp(0.28 + 0.28 * light + p_wear * (patches - 0.5), 0.0, 1.0);
      vec3 top = mix(c0, c1, nap);
      top = mix(top, c2, 0.08 + 0.21 * patches + 0.34 * (1.0 - lip));
      top *= (0.64 + 0.18 * lip - 0.36 * score + 0.14 * light + p_wear * (0.29 * (pores - 0.5) + 0.31 * (grain - 0.5)));
      return vec4(inked(top, d), fillw(d, 0.16));
    }
    // The thread bends slightly across the groove. The splice and its two
    // crossed laces give the eye a single landmark to follow for a full turn.
    float pitch = 6.2831853 / p_count;
    float along = (fract(a / pitch + 0.5) - 0.5) * pitch * r;
    float radial = r - (outer - p_breadth * 0.26);
    float thread = length(vec2(max(abs(along) - pitch * r * 0.26, 0.0), radial - along * 0.15));
    float thick = max(0.014, PIXEL * 0.43);
    float mark = thread - thick;
    vec2 joinPoint = vec2(roll.y * r, roll.x * r - (inner + outer) * 0.5);
    float strip = max(abs(joinPoint.x) - 0.096, abs(joinPoint.y) - p_breadth * 0.51);
    float lace = max(abs(abs(joinPoint.x) - abs(joinPoint.y) * 0.46) - thick, abs(joinPoint.y) - p_breadth * 0.36);
    float splice = fillw(strip, 0.1);
    vec3 cord = mix(c2, c0, 0.12);
    vec3 binding = mix(c1 * 0.55, c0, 0.38 * smoothstep(-0.085, 0.08, joinPoint.x));
    binding = mix(binding, cord, fillw(lace, 0.04));
    float groove = abs(radial) - thick * 1.75;
    vec3 sewn = mix(c1 * 0.34, cord, fillw(mark, 0.026));
    return vec4(mix(sewn, binding, splice), max(fillw(groove, 0.05), splice));
  }`,
});

export const leatherSoil = defineShape({
  name: 'leather-soil',
  about: 'A broken patch of earth with stationary grit and a contact shadow under the ring.',
  params: { tilt: 0.62, depth: 0.13, breadth: 0.26, soil: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y + 0.5 * p_depth) / p_tilt);
    float r = length(q);
    vec2 earth = q + PLAY * 9.0;
    float clods = vnoise(earth * 15.0);
    float fleck = vnoise(earth * 48.0);
    float grain = 0.7 * clods + 0.3 * fleck;
    float spread = 0.78 + 0.14 * p_soil;
    float border = r - spread + (0.5 - grain) * 0.15;
    float middle = (0.78 - p_breadth) * (1.0 - p_soil * 1.3) - r;
    float ground = max(border, middle);
    float shadow = smoothstep(0.0, 0.085, max(r - 0.77, 0.79 - p_breadth - r));
    vec3 dirt = mix(c1, c0, smoothstep(0.28, 0.72, grain));
    dirt = mix(dirt, c2, 0.64 * smoothstep(0.64, 0.79, fleck));
    return vec4(dirt * (0.24 + shadow * 0.54), fillw(ground, 0.12));
  }`,
});
