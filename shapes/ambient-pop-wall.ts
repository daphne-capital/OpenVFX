// A printed wall: a rounded panel covered in a halftone grid of round dots, seen at a slant. One shape draws four
// things, chosen by `mode`: the plain panel, the dots, a second plate of dots printed a little off, and the
// crescent of grazing light on the rim of each dot. The effect lays them as separate named parts.
import { defineShape } from '../core/define.ts';

export const popWall = defineShape({
  name: 'pop-wall',
  about:
    'A slanted printed wall. mode 2 is the panel (c0 paper, c1 a lit tint), mode 0 the dots (c0 ink, c1 the paper they flatten into), '
    + 'mode 3 a second plate of dots (c0 ink, c1 paper) and mode 1 the grazing light on each dot rim (c2). Dots are in cells; cell is a cell in units.',
  params: {
    mode: 0, cell: 0.7, dot: 0.4, angle: 45, tilt: 0.3, tone: 1, rim: 1, rimW: 1, light: 2.3, grade: 0.6,
    shiftX: 0, shiftY: 0, spread: 0.4,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float k = 1.0 / SIZE.y;
  vec2 pos = uv * SIZE;
  // Near edge of the wall is bigger: a slant about the vertical axis.
  float w = 1.0 + p_tilt * 0.28 * uv.x;
  // The panel: a rounded plate whose far edge is lower, in units.
  float hy = 0.92 * w / (1.0 + 0.28 * abs(p_tilt));
  vec2 e = vec2((abs(uv.x) - 0.94) * SIZE.x, (abs(uv.y) - hy) * SIZE.y) + vec2(0.16);
  float dPanel = (length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.16) * k;
  vec2 L = vec2(cos(p_light), sin(p_light));
  if (p_mode > 1.5 && p_mode < 2.5) {
    float lit = 0.5 + 0.5 * dot(normalize(uv + vec2(0.0001)), L);
    vec3 col = mix(c0, c1, 0.2 * lit);
    return vec4(inked(col, dPanel), fillw(dPanel, 0.25));
  }
  // The printing grid: turned by its angle, squeezed sideways by the slant, one cell wide in units.
  mat2 m = rot2(radians(p_angle));
  vec2 q = vec2(pos.x * (1.0 + 0.4 * abs(p_tilt)), pos.y) / w;
  vec2 gq = m * q / p_cell + vec2(p_shiftX, p_shiftY);
  vec2 cc = floor(gq) + 0.5;
  vec2 f = gq - cc;
  // Halftone shading: dots are larger where the wall is lit towards its middle.
  vec2 qs = (cc - vec2(p_shiftX, p_shiftY)) * p_cell * m;
  float g = 1.0 - length(qs / SIZE) * 0.7;
  float r = p_dot * (1.0 + p_grade * (g - 0.5) * 0.9);
  // Ink spread: the edge of each dot bleeds a little, a different amount round each dot.
  float wob = vnoise(f / max(length(f), 0.001) * 2.2 + hash21(cc) * 37.0 + PLAY * 11.0) - 0.5;
  r = clamp(r * (1.0 + p_spread * 0.2 * wob) + p_spread * 0.04, 0.02, 0.74);
  if (p_mode > 2.5) r = min(r * (1.0 + 0.08 * p_spread), 0.74);
  float scl = p_cell * w * k;
  float dd = (length(f) - r) * scl;
  if (p_mode > 0.5 && p_mode < 1.5) {
    // The lit side of the rim: the dot minus a copy of itself pushed away from the light.
    vec2 Lg = m * L;
    float rw = p_rimW * r * 0.3 * p_rim;
    float dc = max(dd, (r - length(f + Lg * rw)) * scl);
    dc = max(dc, dPanel + 0.03);
    return vec4(c2, fillw(dc, 0.06));
  }
  float d = max(dd, dPanel + 0.03);
  vec3 col = mix(c1, c0, p_tone);
  if (p_mode < 2.5) col = mix(col, inked(col, d), smoothstep(0.3, 0.7, p_tone));
  return vec4(col, fillw(d, 0.12));
}`,
});
