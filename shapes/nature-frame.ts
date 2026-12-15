// A hive frame seen flat: a wooden rectangle (top bar with its two lugs, two side bars, a bottom bar) holding a pale
// sheet of wax foundation printed with a faint hexagon pattern, with a glint that can run along the top bar.
//
// Nothing here reads T or SEED, so the same age always draws the same frame.
import { defineShape } from '../core/define.ts';

export const natureFrame = defineShape({
  name: 'nature-frame',
  about:
    'A wooden hive frame: c0 the wood, c1 the pale foundation sheet and the glint, c2 the hexagon cells printed on it. ' +
    'Stretch it with the layer size: it fills its quad, with the top bar and its lugs reaching the sides.',
  params: {
    /** Thickness of the bars, as a share of the quad's half-size. */
    bar: 0.12,
    /** Thickness of the top bar over the others. */
    top: 1.5,
    /** Hexagons across the sheet. */
    cells: 7,
    /** Strength of the cells printed on the sheet, 0 for a blank sheet. */
    print: 1,
    /** 0 draws the frame and its sheet; 1 draws only the honey in it (c0 the honey, c1 its bright top edge). */
    mode: 0,
    /** Honey filling the sheet from the bottom, 0 empty to 1 full: drawn in c2. */
    fillup: 0,
    /** Where the glint is on the top bar, 0 at the left end to 1 at the right; outside 0..1 there is none. */
    glint: -1,
    /** Strength of the glint, 0 for none. */
    shine: 1,
  },
  glsl: `
float frameHex(vec2 p) {
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 a = mod(p, r) - r * 0.5;
  vec2 b = mod(p - r * 0.5, r) - r * 0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 q = abs(g);
  return 0.5 - max(dot(q, vec2(0.5, 0.8660254)), q.x);
}
vec4 shape(vec2 uv0) {
  // The frame fills 0.9 of its quad, so its edge and the ink outline are never cut by the quad.
  vec2 uv = uv0 * 1.1;
  float b = p_bar;
  float bt = b * p_top;
  // The top bar runs the whole width and reaches past the body with two lugs; the body is a little narrower.
  float dTop = max(abs(uv.x) - 1.0, abs(uv.y - (1.0 - bt)) - bt);
  vec2 body = vec2(abs(uv.x) - (1.0 - 0.1), abs(uv.y + bt * 0.5) - (1.0 - bt * 0.5));
  float dBody = max(body.x, body.y);
  float dFrame = min(dTop, dBody);
  // The window inside the body, where the sheet is.
  vec2 win = vec2(abs(uv.x) - (0.9 - b), abs(uv.y + bt * 0.5 - b * 0.5 + 0.0) - (1.0 - bt - b));
  float dWin = max(win.x, win.y);
  float dWood = max(dFrame, -dWin);

  // Wood grain along the bars.
  float grain = 0.5 + 0.5 * sin(uv.y * 38.0 + sin(uv.x * 9.0) * 1.5) * step(0.5, abs(uv.x)) ;
  float grainT = 0.5 + 0.5 * sin(uv.x * 30.0 + sin(uv.y * 7.0) * 2.0);
  float g = mix(grain, grainT, step(1.0 - 2.0 * bt, uv.y));
  vec3 wood = mix(c0 * 0.78, c0, g);
  wood = mix(wood, c0 * 1.12, step(1.0 - 2.0 * bt, uv.y) * 0.25);

  // The sheet: pale foundation printed with cells, honey rising from the bottom.
  float sheetA = fill(dWin);
  float cellD = frameHex(uv * p_cells * 0.5);
  float line = 1.0 - smoothstep(0.0, 0.1, cellD);
  vec3 sheet = mix(c1, c2, clamp(line * 0.55 * p_print, 0.0, 1.0));
  float level = -1.0 + 2.0 * p_fillup * (1.0 - bt);
  float honey = fill(uv.y - level);
  if (p_mode > 0.5) {
    float top = 1.0 - smoothstep(0.0, 0.07, abs(uv.y - level));
    vec3 hc = mix(c0, c1, top * 0.8 + 0.15 * (0.5 + 0.5 * sin(uv.x * 9.0)));
    return vec4(inked(hc, dWin), sheetA * honey * step(0.001, p_fillup));
  }

  float woodA = fill(dWood);
  vec3 col = mix(sheet, wood, woodA);
  float a = max(woodA, sheetA);

  // The glint: a bright diagonal flash on the top bar with a star at its centre.
  float gx = mix(-0.92, 0.92, p_glint);
  float on = step(-0.001, p_glint) * step(p_glint, 1.001);
  vec2 d = uv - vec2(gx, 1.0 - bt);
  float streak = 1.0 - smoothstep(0.0, 0.14, abs(d.x + d.y * 0.6));
  streak *= 1.0 - smoothstep(0.0, bt * 1.6, abs(d.y));
  float star = EDGE * halo(length(d * vec2(0.8, 2.2)), 0.22);
  float shine = on * p_shine * clamp(streak + star, 0.0, 1.0) * fill(dTop + 0.0);
  col = mix(col, c1, clamp(shine, 0.0, 1.0));

  // Sheet and wood share one outline.
  return vec4(inked(col, dFrame), a);
}`,
});
