// Shapes for the docking corridor: the corridor itself (ribs, rails, lamps and the lit port mouth, in one
// perspective drawing) and the small hull that drifts in it. Colours come only from c0, c1 and c2.
import { defineShape } from '../core/define.ts';

/**
 * A square docking corridor seen straight down its length, narrowing to a lit port mouth at the centre. Ribs and four
 * rails give its walls, rows of lamps line it, and the lamps on the side the ship has drifted toward flicker in c2.
 * shift is how many lamp spacings it has flown; a whole number of them looks unchanged, so a looping layer closes.
 * ribs, lamps and mouth each switch one of the three parts on (1) or off (0), so one shape can be three named parts.
 */
export const dockCorridor = defineShape({
  name: 'dock-corridor',
  about:
    'A docking corridor in perspective: c0 ribs and rails (fading to c1 far away), c1 pale lamps, c2 the amber flicker. ' +
    'The mouth is c0 in the middle to c1 at its rim. shift flies it forward, lean drifts the view sideways.',
  params: {
    count: 5, shift: 0, far: 0.3, lean: 0, alert: 0, beat: 0, lamps: 1, ribs: 1, mouth: 1, lampSize: 1, line: 1,
  },
  glsl: `
// Distance to the segment a to b.
float dockSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float n = clamp(p_count, 3.0, 8.0);
  float zFar = 1.0 / p_far;
  float shiftX = -p_lean * 0.15;
  vec3 col = c0;
  float cover = 0.0;

  // Rails from the corners of the mouth out to the corners of the nearest rib.
  float rails = 0.0;
  for (int k = 0; k < 4; k++) {
    float sideK = mod(float(k), 2.0) < 0.5 ? -1.0 : 1.0;
    float rowK = float(k) < 2.0 ? 1.0 : -1.0;
    vec2 dirK = vec2(shiftX + sideK * 0.8, rowK * 0.8);
    float dR = dockSeg(uv, dirK * p_far, dirK) - 0.011 * p_line;
    rails = max(rails, fillw(dR, 0.03));
  }
  float railA = rails * p_ribs;
  if (railA > cover) {
    cover = railA;
    col = mix(c1, c0, 0.5);
  }

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < n) {
      float kk = fract((fi + p_shift) / n);
      float sc = 1.0 / mix(zFar, 1.0, kk);
      float vis = smoothstep(0.0, 0.12, kk) * (1.0 - smoothstep(0.86, 1.0, kk));
      float cx = shiftX * sc;
      float hw = 0.8 * sc;
      float hh = 0.8 * sc;

      float dRib = abs(max(abs(uv.x - cx) - hw, abs(uv.y) - hh)) - (0.008 + 0.014 * sc) * p_line;
      float ribA = fillw(dRib, 0.03) * vis * p_ribs;
      if (ribA > cover) {
        cover = ribA;
        col = mix(c1, c0, sc);
      }

      for (int q = 0; q < 4; q++) {
        float side = mod(float(q), 2.0) < 0.5 ? -1.0 : 1.0;
        float row = float(q) < 2.0 ? 1.0 : -1.0;
        vec2 lp = vec2(cx + side * hw * 0.78, row * hh * 0.86);
        float onSide = step(0.0, side * p_lean) * p_alert;
        float flick = step(0.5, fract(p_beat + 0.37 * fi + 0.21 * float(q)));
        float amber = onSide * flick;
        vec3 lampCol = mix(c1, c2, amber);
        float r = p_lampSize * (0.045 + 0.06 * sc) * vis;
        float d = length(uv - lp) - r;
        float lampCover = fillw(d, 0.05) * vis;
        float bloom = EDGE * 0.55 * halo(max(d, 0.0), r * 3.0 + 0.02) * vis * (1.0 + 0.6 * amber);
        float a = max(lampCover, bloom) * p_lamps;
        if (a > cover) {
          cover = a;
          col = mix(c0, lampCol, row > 0.0 ? 1.0 : 0.7);
        }
      }
    }
  }

  // The port mouth: the rib at the far end, lit.
  vec2 mc = vec2(shiftX * p_far, 0.0);
  float mw = 0.8 * p_far;
  float mh = 0.8 * p_far;
  float dM = max(abs(uv.x - mc.x) - mw, abs(uv.y - mc.y) - mh);
  float lit = 1.0 - clamp(length((uv - mc) / vec2(mw, mh)), 0.0, 1.0);
  vec3 mouthCol = mix(c0, c1, lit);
  mouthCol = mix(mouthCol, c2, p_alert * 0.35);
  float mouthA = max(fill(dM), EDGE * 0.6 * halo(max(dM, 0.0), 0.3)) * p_mouth;
  if (mouthA > cover) {
    cover = mouthA;
    col = mix(c1, inked(mouthCol, dM), step(dM, 0.0));
  }
  return vec4(col, cover);
}`,
});

/**
 * A small delta-winged hull seen from behind, with an engine glow that turns c2 as alert rises.
 */
export const driftHull = defineShape({
  name: 'drift-hull',
  about: 'A small ship seen from behind: c0 hull, c1 its stripe and engine, c2 the warning tint of the engine.',
  params: { alert: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float wing = max(abs(uv.x) * 1.15 + uv.y * 0.55 - 0.5, -uv.y - 0.55);
  float stripe = 1.0 - smoothstep(0.0, 0.06, abs(uv.x) - 0.05 * (0.6 - uv.y));
  float engine = length(uv - vec2(0.0, -0.62)) - 0.16;
  vec3 hull = mix(c0, c1, stripe * 0.7 * step(-0.2, uv.y));
  vec3 eng = mix(c1, c2, p_alert);
  float dAll = min(wing, engine);
  vec3 col = mix(hull, eng, step(engine, 0.0));
  return vec4(inked(col, dAll), fill(dAll));
}`,
});
