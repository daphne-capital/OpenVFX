import { defineShape } from '../core/define.ts';

export const flagProjection = defineShape({
  name: 'flag-projection',
  about: 'A pool of light on joined boards, with a sheared cast silhouette and a soft outer penumbra.',
  params: {
    layer: 0, lamp: 0, boards: 5, span: 0.87, notch: 0.17, lean: 0.27,
    softness: 0.028, depth: 0.8, shift: 0, phase: 0, ripple: 0.083,
  },
  glsl: `vec4 shape(vec2 uv) {
    vec2 pt = vec2(uv.x, uv.y - uv.x * 0.075);
    float row = (pt.y / 1.52 + 0.5) * p_boards;
    float id = floor(row);
    float seed = hash21(vec2(id, PLAY * 13.0));
    float crossGrain = fract(row) - 0.5;
    float halfBoard = 0.76 / p_boards;
    float seam = max(0.005, 0.52 * PIXEL);
    vec2 border = vec2(abs(pt.x) - 0.91 + 0.08 * seed, abs(crossGrain) * 2.0 * halfBoard - halfBoard + seam);
    float edge = length(max(border + 0.018, 0.0)) + min(max(border.x, border.y) + 0.018, 0.0) - 0.018;
    edge = max(edge, abs(pt.y) - 0.76);
    float cover = fillw(edge, 0.07);
    float knot = length(vec2((pt.x - 1.25 * seed + 0.62) * 1.8, crossGrain - 0.1));
    float bend = 0.12 * sin(4.0 * pt.x + seed * 30.0) + 0.26 * exp(-8.0 * knot);
    float grain = sin((crossGrain + bend) * 34.0 + 3.0 * sin(2.0 * pt.x + seed));
    float cut = smoothstep(0.78, 1.0, grain) * (0.5 + 0.5 * sin(8.0 * pt.x + id));
    float sun = clamp(0.85 - length(pt * vec2(0.7, 1.1)) * 0.78 + 0.18 * seed, 0.0, 1.0);
    vec3 wood = mix(mix(c1, c0, 0.35 + 0.5 * seed), c2, sun * sun);
    wood *= 1.0 - 0.17 * cut - 0.26 * exp(-11.0 * knot);
    wood = mix(wood, c2, 0.5 * smoothstep(0.4, 0.49, crossGrain));
    wood *= 0.72 + 0.28 * smoothstep(-0.5, -0.39, crossGrain);
    if (p_layer < 0.5) return vec4(inked(wood, edge * 4.0), cover);

    float y = uv.y;
    float x = uv.x - p_shift - p_lean * y;
    float pole;
    float top;
    if (p_lamp > 0.5) {
      float foot = length(vec2(x * 0.39, y + 0.51)) - 0.105;
      float stem = max(abs(x) - 0.055, abs(y + 0.19) - 0.35);
      float neck = length(vec2(x, (y + 0.24) * 0.53)) - 0.12;
      pole = min(foot, min(stem, neck));
      float shade = max(abs(x) - p_span * (0.56 - 0.46 * y), abs(y - 0.31) - 0.24);
      float cap = length(vec2(x, y - 0.55)) - 0.055;
      float chain = max(abs(x - p_span * 0.32) - 0.012, abs(y + 0.03) - 0.12);
      top = min(min(shade, cap), min(chain, length(vec2(x - p_span * 0.32, y + 0.15)) - 0.035));
    } else {
      x += 0.38;
      pole = min(max(abs(x) - 0.032, abs(y + 0.1) - 0.73), length(vec2(x, y - 0.63)) - 0.058);
      float s = clamp(x / p_span, 0.0, 1.0);
      float wave = p_ripple * s * (sin(7.6 * s + p_phase) + 0.32 * sin(13.0 * s + 1.5 * p_phase));
      float h = 0.235 - 0.025 * s;
      float cloth = abs(y - 0.29 - wave + 0.07 * s);
      float tip = p_span * (1.0 - p_notch * max(0.0, 1.0 - cloth / h));
      top = max(max(-x, x - tip), cloth - h);
    }
    float d = p_layer < 1.5 ? pole : top;
    float blur = p_softness * (0.82 + 0.28 * y);
    float density = 1.0 - smoothstep(-blur, blur, d);
    vec3 shadeColor = mix(wood, c1 * 0.14, p_depth * (0.16 + 0.84 * density));
    return vec4(shadeColor, cover * fillw(d - 0.72 * blur, 0.08));
  }`,
});
