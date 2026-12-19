import { defineShape } from '../core/define.ts';

// The same lattice survives the phase change. Only the liquid side of the
// advancing front refracts the coordinates used to find the cell boundaries.
export const freezingWeb = defineShape({
  name: 'freezing-web',
  about: 'Rippling caustic ridges settle into straight seams between plates of ice.',
  params: { cells: 4, width: 0.06, clock: 0, ripple: 0.2, front: 0, radius: 0.9, salt: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float radius = length(uv);
    float edge = radius + 0.085 * (vnoise(uv * 8.0 + p_salt) - 0.5);
    float reach = edge - p_front;
    float ice = 1.0 - smoothstep(-0.07, 0.13, reach);
    vec2 q = uv * p_cells + vec2(p_salt, 0.31 * p_salt);
    vec2 wave = sin(q.yx * 1.85 + vec2(p_clock, -p_clock))
              + 0.43 * cos(q * 2.7 + vec2(-0.7, 1.2) * p_clock);
    q += wave * p_ripple * (1.0 - ice);
    vec2 base = floor(q);
    vec2 local = fract(q);
    float first = 9.0;
    float second = 9.0;
    float third = 9.0;
    vec2 facet = vec2(0.0);
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 stepCell = vec2(float(x), float(y));
        vec2 id = base + stepCell;
        vec2 site = vec2(hash21(id), hash21(id + vec2(9.3, 2.8)));
        vec2 offset = stepCell + 0.18 + 0.64 * site - local;
        float d = dot(offset, offset);
        if (d < first) { facet = offset; }
        third = min(third, max(d, second));
        second = min(second, max(d, first));
        first = min(first, d);
      }
    }
    float gap = (sqrt(second) - sqrt(first)) * 0.5;
    float node = 1.0 - smoothstep(0.01, 0.24, sqrt(third) - sqrt(first));
    float crest = 1.0 - smoothstep(0.0, 0.085, abs(reach));
    float span = p_width * (0.95 - 0.15 * ice + 0.68 * node + 0.63 * crest);
    float line = fillw((gap - max(PIXEL * p_cells * 0.48, span)) / p_cells, 0.035);
    float lens = 1.0 - smoothstep(0.0, 2.8 * span, gap);
    float bevel = clamp(0.5 + 0.62 * facet.y - 0.44 * facet.x, 0.0, 1.0);
    vec3 baseColor = mix(c1, c0, 0.18 + 0.5 * ice * bevel);
    vec3 ridge = mix(c0, c2, clamp(node + ice * 0.82 + crest, 0.0, 1.0));
    ridge = mix(ridge, c1, 0.84 * smoothstep(0.46, 0.79, bevel) * (1.0 - node));
    float body = EDGE > 0.2 ? (0.06 + 0.27 * ice * bevel + 0.42 * lens) : 0.0;
    float mask = fillw(edge - p_radius, 0.08);
    return vec4(mix(baseColor, ridge, line), mask * max(line, body));
  }`,
});

export const rimeFern = defineShape({
  name: 'rime-fern',
  about: 'Six growing ice spines with paired, swept-back rows of feather crystals.',
  params: { length: 0.7, width: 0.02, branches: 4, reach: 0.18, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y, uv.x) - p_angle;
    float sector = floor(a / 1.04719755 + 0.5);
    float axis = sector * 1.04719755 + p_angle;
    vec2 dir = vec2(cos(axis), sin(axis));
    float x = dot(uv, dir);
    float y = abs(dot(uv, vec2(-dir.y, dir.x)));
    float end = p_length * (0.86 + 0.13 * cos(2.0943951 * sector));
    float w = max(0.45 * PIXEL, p_width * (1.0 - 0.65 * x));
    float d = max(y - w, x - end);
    for (int i = 0; i < 6; i++) {
      if (float(i) < p_branches) {
        float t = (float(i) + 1.0) / (p_branches + 1.0);
        float root = 0.075 + t * 0.58;
        float height = min(p_reach * (1.15 - 0.6 * t), (end - root) * 0.72);
        float twig = max(abs((x - root) * 0.82 - y * 0.57) - 0.74 * w, y - height);
        d = min(d, twig);
      }
    }
    float bright = 1.0 - smoothstep(0.0, 0.16, abs(x - end));
    vec3 tint = mix(mix(c1, c0, 0.4 + 0.6 * x), c2, bright);
    return vec4(tint, max(fillw(d, 0.035), 0.42 * EDGE * halo(max(d, 0.0), 0.06)));
  }`,
});
