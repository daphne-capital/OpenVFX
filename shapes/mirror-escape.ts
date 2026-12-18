import { defineShape } from '../core/index.ts';

// The pane, its rim, and the light on the front of the glass share one ellipse.
const oval = `
vec2 pane(vec2 uv) {
  return (uv + vec2(0.29, 0.0)) / vec2(p_breadth, 0.75);
}`;

export const lookingGlass = defineShape({
  name: 'mirror-escape-glass',
  about: 'Silvered oval with a low horizon and bands of reflected sky.',
  params: { breadth: 0.42, slide: 0 },
  glsl: `${oval}
vec4 shape(vec2 uv) {
  vec2 q = pane(uv);
  float r = length(q);
  float horizon = q.y + 0.17 * q.x + 0.04 * sin(q.x * 4.0 + p_slide);
  float sky = smoothstep(-0.65, 0.95, horizon);
  float line = q.x - 0.65 * q.y + 0.24 * p_slide;
  float shaft = smoothstep(0.42, 0.45, line) - smoothstep(0.74, 0.77, line);
  vec3 col = mix(c1, c0, 0.17 + 0.7 * sky);
  col = mix(col, c2, 0.26 * shaft + 0.16 * sky + 0.22 * (1.0 - r));
  col *= 1.0 - 0.35 * smoothstep(0.65, 1.0, r);
  float d = (r - 1.02) * p_breadth;
  return vec4(inked(col, d), fillw(d, 0.14));
}`,
});

export const mirrorBezel = defineShape({
  name: 'mirror-escape-bezel',
  about: 'Faceted double lip with paired pointed finials and inset stones.',
  params: { breadth: 0.42, rim: 0.12, turn: 0 },
  glsl: `${oval}
vec4 shape(vec2 uv) {
  vec2 q = pane(uv);
  float r = length(q);
  float band = (r - 0.97) / p_rim;
  float frame = (abs(band - 0.5) - 0.5) * p_rim * p_breadth;
  float lightSide = dot(q, vec2(-0.62, 0.76));
  float bevel = smoothstep(0.0, 0.32, band) - smoothstep(0.38, 0.49, band);
  float lip = smoothstep(0.66, 0.74, band) - smoothstep(0.82, 0.91, band);
  float gleam = pow(abs(sin(4.0 * lightSide + p_turn)), 8.0);
  vec3 col = mix(c1 * 0.56, c0, 0.32 + 0.24 * lightSide + 0.42 * bevel);
  col = mix(col, c2, lip * 0.76 + bevel * gleam * 0.59);
  vec2 gem = abs(vec2(q.x * p_breadth, (abs(q.y) - 0.97 - p_rim * 0.59) * 0.75));
  float cut = gem.x + 0.73 * gem.y;
  float finial = cut - 0.077;
  col = mix(col, mix(c0, c2, step(0.0, q.x * q.y) * 0.64), fillw(finial, 0.05));
  col = mix(col, c1, fillw(cut - 0.044, 0.03));
  col = mix(col, c2, fillw(cut - 0.027, 0.02));
  float d = min(frame, finial);
  return vec4(inked(col, d * 4.0), fillw(d, 0.055));
}`,
});

export const escapingShade = defineShape({
  name: 'mirror-escape-shade',
  about: 'A bowed head and hunched shoulders pulling a torn train out of the glass.',
  params: { travel: 0, release: 0, reach: 0.8, breadth: 0.42, bulk: 1, phase: 0, folds: 4, gaze: 1 },
  glsl: `${oval}
vec4 shape(vec2 uv) {
  float t = p_travel;
  vec2 head = vec2(-0.29 + p_reach * t, 0.22 + 0.13 * sin(t * 3.14) + 0.06 * t);
  float scale = (0.71 + 0.29 * t) * p_bulk;
  vec2 a = (uv - head) / scale;
  // The hem lags behind the head. Each fold follows its own bend back to the pane.
  float down = -a.y;
  float drag = smoothstep(0.14, 1.04, down);
  float curl = sin(down * 8.0 + p_phase + PLAY * 6.28);
  float axis = a.x + drag * (t - p_release) * p_reach / scale + 0.046 * curl * drag + 0.06 * t * smoothstep(0.0, 0.34, down);
  vec2 face = vec2(a.x + 0.21 * a.y, a.y);
  float skull = (length(face * vec2(1.27, 1.0)) - 0.188) * 0.82;
  float throat = max(abs(axis) - 0.078, abs(down - 0.17) - 0.114);
  float shoulder = (length(vec2(axis, (down - 0.36) * 1.45)) - 0.292) * 0.72;
  float width = 0.281 - 0.16 * drag + 0.023 * curl;
  float wave = cos(p_folds * 3.14159 * (axis / width + 1.0) + 0.9 * curl);
  float hem = 0.95 + 0.118 * wave + 0.065 * sin(axis * 15.0 + p_phase);
  float cloak = max(abs(axis) - width, max(0.36 - down, down - hem));
  float d = min(min(skull, throat), min(shoulder, cloak)) * scale;
  d = max(d, (length(pane(uv)) - 0.965 - 2.9 * t) * 0.33);
  float rim = 1.0 - smoothstep(0.012, 0.048, -d);
  float pleat = smoothstep(0.32, 0.96, down) * smoothstep(0.04, 0.95, -wave);
  vec3 shade = mix(c0 * 0.105, c1 * 0.54, 0.13 + 0.55 * pleat + 0.24 * drag);
  shade = mix(shade, mix(c1, c2, 0.24), rim * (0.69 - 0.23 * sin(9.0 * a.x + 3.0 * down)));
  vec2 eye = vec2(abs(face.x - 0.026 * t) - 0.058, face.y + 0.034 - 0.27 * abs(face.x - 0.026 * t));
  float slit = abs(eye.x) * 0.51 + abs(eye.y) - 0.022 * p_gaze;
  shade = mix(shade, c2, fillw(slit, 0.025));
  return vec4(inked(shade, d * 3.0), fillw(d, 0.083));
}`,
});

export const mirrorSweep = defineShape({
  name: 'mirror-escape-sweep',
  about: 'A pair of oblique reflections slipping across the front of the pane.',
  params: { breadth: 0.42, slide: 0, shine: 0.08 },
  glsl: `${oval}
vec4 shape(vec2 uv) {
  vec2 q = pane(uv);
  float x = q.x - q.y * 0.71 - p_slide;
  float stripe = min(abs(x) - p_shine, abs(x + 2.1 * p_shine) - 0.34 * p_shine);
  float d = max(stripe, length(q) - 0.91) * p_breadth;
  return vec4(mix(c0, c1, smoothstep(-0.72, 0.3, q.y)), fillw(d, 0.052));
}`,
});
