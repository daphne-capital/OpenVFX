import { defineShape } from '../core/define.ts';

/** The rolled rim, flared sides and foot are behind the cutaway water column. */
export const washBasin = defineShape({
  name: 'wash-basin',
  about: 'An oval washbasin with a thick rolled lip and two polished shoulders.',
  params: { gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y;
    float side = 0.886 + 0.155 * (y - 0.48) - 0.35 * pow(max(0.0, -y - 0.31), 2.0);
    float shell = max(x - side, max(-0.86 - y, y - 0.48));
    float rim = (length(vec2(uv.x, (y - 0.48) * 3.7)) - 0.91) * 0.48;
    float foot = length(vec2(max(x - 0.44, 0.0), (y + 0.86) * 0.98)) - 0.083;
    float d = min(foot, min(shell, rim - 0.022));
    float flute = smoothstep(0.01, 0.05, side - x) - smoothstep(0.07, 0.145, side - x);
    vec3 col = mix(c1 * 0.46, c0, 0.15 + 0.62 * flute);
    col = mix(col, c2, 0.76 * fillw(abs(side - x - 0.065) - 0.022, 0.1));
    col = mix(col, c0, 0.67 * fillw(foot, 0.1));
    float inner = smoothstep(0.08, 0.15, side - x) * smoothstep(-0.82, -0.72, y);
    col = mix(col, mix(c1, c2, 0.32 + 0.26 * (y + 0.72)), inner);
    col = mix(col, c1 * 0.62, fillw(rim, 0.25));
    vec3 glaze = mix(c0, c2, 0.5 + 0.5 * cos(uv.x * 6.0 + 0.8));
    float shine = fillw(abs(uv.x + 0.47 - p_gleam) - 0.12, 0.1);
    col = mix(col, glaze + c2 * shine * 0.35, fillw(abs(rim + 0.012) - 0.038, 0.12));
    return vec4(inked(col, d * 2.1), fillw(d, 0.23));
  }`,
});

export const risingBasinWater = defineShape({
  name: 'rising-basin-water',
  about: 'A widening lens of water over a shaded column, with a bright curved meniscus.',
  params: { level: 0, wave: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y;
    float x = uv.x;
    float w = 0.78 + 0.155 * (p_level - 0.48);
    float bend = sin(x * 9.0 + p_phase) * p_wave * max(0.0, 1.0 - x*x / (w*w));
    float dy = y - p_level - bend;
    float lens = (length(vec2(x, dy * 4.15)) - w) * 0.43;
    float wall = abs(x) - 0.78 - 0.155 * (y - 0.48) + 0.38 * pow(max(0.0, -y - 0.31), 2.0);
    float bottom = -0.76 - y + 0.12 * x*x;
    float d = min(lens, max(wall, max(dy, bottom)));
    float deep = clamp(-dy * 0.93 + 0.42 * x*x, 0.0, 1.0);
    vec3 col = mix(c0, c1 * 0.52, 0.18 + 0.81 * deep);
    float band = abs(x + 0.34 - y * 0.14 + 0.016 * sin(16.0 * y + p_phase));
    col = mix(col, c0, 0.71 * fillw(band - 0.054, 0.12));
    col = mix(col, c2, 0.54 * fillw(abs(wall + 0.048) - 0.013, 0.08));
    vec3 top = mix(c0, c2, clamp(0.48 + dy * 2.0 + x * 0.31, 0.0, 1.0));
    float arc = fillw(abs(lens + 0.055) - 0.012, 0.065) * smoothstep(0.18, 0.38, abs(x));
    top = mix(top, c2, arc);
    col = mix(col, top, fillw(lens, 0.15));
    col = mix(col, c1 * 0.49, fillw(abs(lens) - 0.027, 0.095));
    col = mix(col, c2, fillw(abs(lens + 0.009) - 0.014, 0.07));
    return vec4(col, fillw(d, 0.15));
  }`,
});

export const basinBead = defineShape({
  name: 'basin-bead',
  about: 'A pendant water bead with a rounded belly, a tapered tail and a reflected crescent.',
  params: { pull: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y;
    float taper = 1.0 - p_pull * 0.85 * max(y + 0.22, 0.0);
    vec2 q = vec2(uv.x / max(0.12, taper), y + 0.08);
    float d = length(q) - 0.84;
    vec3 col = mix(c1, c0, smoothstep(-0.7, 0.7, q.y - q.x * 0.45));
    float crescent = fillw(abs(length(q - vec2(-0.09, 0.14)) - 0.78) - 0.074, 0.17);
    col = mix(col, c2, crescent * smoothstep(0.08, 0.48, -q.y));
    col = mix(col, c2, fillw(length((q - vec2(-0.31, 0.16)) * vec2(1.0, 0.8)) - 0.23, 0.2));
    return vec4(inked(col, d), fillw(d, 0.28));
  }`,
});
