import { defineShape } from '../core/define.ts';

export const foldingBank = defineShape({
  name: 'glass-fold-bank',
  about: 'A travelling fog bank pinched into a reverse curve across a tilted pane.',
  params: { pane: 0.19, bend: 0.29, depth: 0.2, lane: 0.15, phase: 0, passes: 1, billows: 3, curl: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float q = x / p_pane;
  float pane = 1.0 - smoothstep(0.78, 1.12, abs(q));
  float pinch = 1.0 - 0.39 * pane;
  float fold = -p_bend * sin(2.46 * q) * exp(-q*q * 0.83);
  // Trace the same parcel on either side. A circle in noise space makes
  // the moving clouds join without a crossfade or a backwards drift.
  float a = 6.2831853 * (0.52*x - U*p_passes + p_phase);
  vec2 track = vec2(cos(a), sin(a));
  float roll = sin(a*2.0 + 2.7*p_phase) + 0.42*cos(5.0*a);
  float y = (uv.y - 0.24*x - fold) / pinch - p_lane - p_curl*roll;
  float skirt = 1.0 - smoothstep(0.49, 0.98, abs(x));
  vec2 field = track*(0.68*p_billows) + vec2(p_phase*8.0 + y*1.5, y*4.6);
  float swirl = fbm(field + 0.46*vec2(sin(y*9.0+a), cos(a*3.0)));
  float wisps = fbm(1.85*field + vec2(swirl, y*6.0));
  float reach = p_depth * (0.36 + 1.22*swirl + 0.32*wisps) * skirt;
  float d = abs(y + 0.085*(wisps-0.5)) - reach;
  d = max(d, max(abs(x)-0.968, abs(uv.y)-0.92));
  float light = clamp(0.45 + 0.29*y/p_depth + (wisps-0.5)*0.82, 0.0, 1.0);
  float gleam = pane * (0.08 + 0.36*wisps) + 0.54*smoothstep(0.56, 0.92, light);
  if (EDGE < 0.2) {
    light = 0.24 + 0.52*step(0.54, light);
    d += 0.04*(1.0-skirt);
    vec3 paint = mix(mix(c1, c0, light), c2, gleam);
    return vec4(inked(paint, d*2.7), fillw(d, 0.17));
  }
  float haze = (0.31 + 0.65*swirl) * (0.59 + 0.41*wisps);
  float veil = 1.0 - smoothstep(-0.76*p_depth, 0.81*p_depth, d);
  vec3 dye = mix(mix(c1, c0, light), c2, gleam);
  return vec4(dye, veil*haze*skirt*(1.0-smoothstep(0.79,0.98,abs(uv.y))));
}`,
});

export const mistPane = defineShape({
  name: 'glass-fold-pane',
  about: 'A transparent slab in three-quarter view with a polished lip and paired reflections.',
  params: { pane: 0.19, bevel: 0.016, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - 0.24*x;
  float h = 0.81 + 0.052*x/p_pane;
  vec2 border = vec2(abs(x)-p_pane, abs(y)-h);
  float d = max(border.x, border.y);
  float w = max(p_bevel, 0.42*PIXEL);
  float rim = stroke(d, w);
  float side = max(abs(x-p_pane+1.55*w)-0.52*w, border.y);
  float bevel = fillw(side, 0.045) * (1.0 - smoothstep(0.025, 0.05, PIXEL));
  float slant = x/p_pane - 1.38*y + p_drift;
  float streak = min(abs(slant+1.02)-0.14, abs(slant+0.69)-0.044);
  float glint = fillw(max(streak*p_pane, d+w), 0.11);
  float bright = clamp(0.38 - 0.43*x/p_pane + 0.49*y, 0.0, 1.0);
  vec3 edge = mix(c1, c2, bright);
  float polish = max(rim, bevel);
  if (EDGE < 0.2) return vec4(mix(c0, edge, polish), max(polish, glint));
  float film = fillw(d, 0.12)*(0.07 + 0.13*bright);
  return vec4(mix(c0, edge, polish), max(film + 0.27*glint, max(rim, 0.67*bevel)));
}`,
});
