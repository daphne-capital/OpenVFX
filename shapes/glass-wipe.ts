import { defineShape } from '../core/define.ts';

export const wipeGlass = defineShape({
  name: 'wipe-glass',
  about: 'A glazier’s bevel, corner joints and paired glints in the glass.',
  params: { height: 0.73, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.91, p_height);
  float d = length(max(q + 0.06, 0.0)) + min(max(q.x, q.y) + 0.06, 0.0) - 0.06;
  float rim = abs(d + 0.039) - 0.039;
  float shine = smoothstep(-0.65, 0.5, uv.y - uv.x * 0.6);
  vec3 metal = mix(c1, c0, 0.15 + 0.73 * shine);
  metal = mix(metal, c2, fillw(abs(d + 0.016) - 0.009, 0.04));
  metal = mix(metal, c1, fillw(abs(q.x - q.y) - 0.009, 0.04));
  float slope = uv.x - uv.y * 0.58 - p_gleam;
  float streak = min(abs(slope) - 0.029, abs(slope - 0.084) - 0.01);
  float glass = max(streak, max(d + 0.125, abs(uv.y + 0.08) - p_height * 0.61));
  float a = fillw(rim, 0.09);
  return vec4(mix(c2, metal, a), max(a, fillw(glass, 0.055) * (EDGE > 0.2 ? 0.38 : 1.0)));
}`,
});

export const glassFilm = defineShape({
  name: 'glass-film',
  about: 'Two overlapping sweeps through stippled mist, with a wet meniscus or dry crumbs on the lips.',
  params: { height: 0.73, progress: 0, bow: 0.1, band: 0.32, grain: 9, dry: 0, salt: 0, retreat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pt = vec2(uv.x, uv.y * 0.73 / p_height);
  float bow = p_bow * (1.0 - 2.16 * pt.x * pt.x);
  float y = pt.y - bow;
  float x1 = -0.68 + 1.36 * clamp(p_progress, 0.0, 1.0);
  float x2 = 0.68 - 1.36 * clamp(p_progress - 2.0, 0.0, 1.0);
  float y1 = 0.235 - 0.47 * clamp(p_progress - 1.0, 0.0, 1.0);
  // Distance to each completed stroke and the connecting turn, in unbent space.
  vec2 first = vec2(pt.x - clamp(pt.x, -0.68, x1), y - 0.235);
  vec2 turn = vec2(pt.x - 0.68, y - clamp(y, y1, 0.235));
  vec2 last = vec2(pt.x - clamp(pt.x, x2, 0.68), y + 0.235);
  float reach = p_band * smoothstep(-0.22, 0.0, p_progress);
  float cut = length(first) - reach;
  if (p_progress > 1.0) cut = min(cut, length(turn) - reach);
  if (p_progress > 2.0) cut = min(cut, length(last) - reach);
  vec2 st = pt + vec2(p_salt, PLAY) * 4.0;
  float mist = vnoise(st * 4.0) * 0.68 + vnoise(st * 13.0) * 0.32;
  float dust = hash21(floor(st * 85.0));
  cut += (mist - 0.5) * 0.058 + (dust - 0.5) * 0.013 - p_retreat;
  vec2 corner = abs(uv) - vec2(0.845, p_height - 0.065);
  float edge = max(corner.x, corner.y);
  float d = max(edge, -cut);
  vec3 fog = mix(c1, c0, clamp(0.18 + 0.68 * mist + 0.16 * pt.y, 0.0, 1.0));
  fog = mix(fog, c2, (0.1 + 0.48 * mist) * (1.0 - p_dry * 0.75));
  float lip = fillw(cut - 0.023, 0.04);
  fog = mix(fog, c2, lip * 0.78);
  vec2 grid = st * p_grain;
  vec2 cell = floor(grid);
  float r = hash21(cell);
  vec2 bead = fract(grid) - 0.5 + 0.42 * (vec2(hash21(cell + 9.0), hash21(cell + 5.0)) - 0.5);
  bead.y *= mix(0.72, 1.0, p_dry);
  float rad = (0.065 + 0.195 * r * r) * (1.0 - 0.41 * p_dry);
  float b = mix(length(bead), max(abs(bead.x), abs(bead.y)), p_dry) - rad;
  float fleck = fillw(b / p_grain, 0.016);
  float catchLight = fillw((length(bead - vec2(-0.32, 0.44) * rad) - 0.34 * rad) / p_grain, 0.008);
  float rim = fillw((abs(b + 0.19 * rad) - 0.14 * rad) / p_grain, 0.01) * step(bead.y, 0.0);
  vec3 wet = mix(c1, c0, rim + 0.22 * smoothstep(0.0, rad, -bead.y));
  wet = mix(wet, c2, catchLight);
  fog = mix(fog, mix(wet, mix(c1, c2, step(0.55, r)), p_dry), fleck);
  float a = EDGE > 0.2 ? min(1.0, 0.38 + 0.48 * mist + 0.14 * dust + 0.44 * fleck + lip) : 1.0;
  return vec4(fog, a * fillw(d, 0.09));
}`,
});

export const wipingCloth = defineShape({
  name: 'wiping-cloth',
  about: 'A folded cleaning rag with a rolled underlayer, striped hem and turned corner.',
  params: { fold: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.06 * sin(uv.y * 4.5), p_fold * sin(uv.x * 3.8));
  vec2 lower = abs(q - vec2(0.05, -0.09)) - vec2(0.51, 0.6);
  float base = length(max(lower, 0.0)) + min(max(lower.x, lower.y), 0.0) - 0.16;
  vec2 top = abs(q + vec2(0.06, -0.06)) - vec2(0.49, 0.54);
  float face = length(max(top, 0.0)) + min(max(top.x, top.y), 0.0) - 0.18;
  float d = min(base, face);
  float seam = min(abs(q.y + 0.43) - 0.048, abs(q.y + 0.285) - 0.022);
  vec3 rag = mix(c0, c2, fillw(seam, 0.08));
  rag = mix(rag, c1, 0.42 * fillw(q.x * 0.54 - q.y + 0.57, 0.08));
  rag = mix(rag, c2, 0.55 * fillw(abs(face + 0.09) - 0.018, 0.05));
  return vec4(inked(mix(c1, rag, fillw(face, 0.12)), d), fillw(d, 0.18));
}`,
});
