// A stone arcade carrying a water channel, seen from the side and a little above (see `mode`).
import { defineShape } from '../core/define.ts';

/**
 * A row of stone arches under a channel. Everything is measured against the quad, so it scales and stretches with
 * it: `fx` and `fy` are the scene's half-width and half-height as a share of the quad's, `deck` the share of the
 * scene's height taken by the channel's top face (the rest is the arcade).
 *
 * mode 0: the stone: piers, arch rings, the channel's rim. c0 stone, c1 its shade.
 * mode 1: the water on the channel's top face, crossed by the piers' slanted shadows that slide along it.
 *         c0 water, c1 shadow, c2 sunlit ripples.
 */
export const arcade = defineShape({
  name: 'arcade',
  about: 'A row of stone arches carrying a water channel; its water is crossed by slanted shadow bands that slide along it.',
  params: {
    n: 5, fx: 0.9, fy: 0.9, deck: 0.25, pier: 0.28, slant: 0.5, band: 0.3, drift: 1, shadow: 0.7, rise: 1, mode: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float hx = p_fx * SIZE.x;
  float hy = p_fy * SIZE.y;
  float rise = max(p_rise, 0.02);
  float yq = (q.y + hy) / rise - hy;
  float N = max(1.0, floor(p_n + 0.5));
  float pitch = 2.0 * hx / N;
  float pxu = PIXEL * SIZE.y;
  float ya = hy - p_deck * 2.0 * hy;
  float elevH = ya + hy;

  if (p_mode > 0.5) {
    float depth = hy - ya;
    float lip = max(0.1 * depth, 1.5 * pxu);
    float y0 = ya + lip;
    float y1 = hy - lip;
    float dW = max(abs(q.x) - (hx - lip), max(yq - y1, y0 - yq)) / SIZE.y;
    float ty = clamp((yq - y0) / max(y1 - y0, 0.001), 0.0, 1.0);
    vec3 col = mix(c0 * 0.8, mix(c0, c2, 0.12), ty);
    float pf = fract((q.x - p_slant * (yq - ya) + hx) / pitch - p_drift * U);
    float dd = min(pf, 1.0 - pf);
    float aa = max(fwidth(dd) * 0.75, 0.012 + 0.05 * EDGE);
    float mask = 1.0 - smoothstep(0.5 * p_band - aa, 0.5 * p_band + aa, dd);
    float lam = max(0.35, pitch * 0.4);
    float ripple = sin(6.2831853 * (q.x / lam - 3.0 * U) + 1.8 * sin(6.2831853 * (yq - ya) / max(depth * 0.6, 0.05)));
    float streak = smoothstep(0.84, 0.95, ripple) * (1.0 - mask);
    col = mix(col, c2, streak * 0.38);
    col = mix(col, c1 * 0.7, mask * p_shadow);
    return vec4(col, fill(dW));
  }

  float cx = -hx + (clamp(floor((q.x + hx) / pitch), 0.0, N - 1.0) + 0.5) * pitch;
  float dx = q.x - cx;
  float cornice = 0.16 * elevH;
  float openTop = ya - cornice;
  float rA = pitch * (1.0 - p_pier) * 0.5;
  float rv = min(rA, 0.62 * (openTop + hy));
  float ys = openTop - rv;
  float dRect = max(abs(dx) - rA, yq - ys);
  float dEll = (length(vec2(dx / rA, (yq - ys) / rv)) - 1.0) * min(rA, rv);
  float dOpen = min(dRect, dEll);
  float dBox = max(abs(q.x) - hx, max(yq - hy, -hy - yq));
  float dWall = max(dBox, -dOpen);
  float aaw = fwidth(yq) + 0.002;
  vec3 col = c0;
  // courses: horizontal joints, and vertical joints staggered from row to row
  float rows = max(2.0, floor(elevH / 0.2 + 0.5));
  float ch = elevH / rows;
  float ry = (yq + hy) / ch;
  float row = floor(ry);
  float jw = max(0.013, 0.9 * pxu);
  float lineY = min(fract(ry), 1.0 - fract(ry)) * ch;
  float bw = 0.46;
  float xs = q.x / bw + 0.5 * mod(row, 2.0);
  float lineX = min(fract(xs), 1.0 - fract(xs)) * bw;
  float joint = 1.0 - smoothstep(jw * 0.6, jw * 1.4 + aaw, min(lineY, lineX));
  float body = step(yq, ya);
  col = mix(col, c1, 0.32 * joint * body);
  // the channel's top face is sunlit and plain
  col = mix(col, min(c0 * 1.12, vec3(1.0)), 1.0 - body);
  // the dark ring round each opening, and a shadow line under the cornice
  float ringW = max(0.07, 1.5 * pxu);
  float ring = (1.0 - smoothstep(ringW, ringW + aaw, dOpen)) * body;
  col = mix(col, c1, 0.6 * ring);
  float under = (1.0 - smoothstep(0.015, 0.03 + aaw, abs(yq - openTop))) * step(yq, ya);
  col = mix(col, c1, 0.35 * under);
  return vec4(inked(col, dWall * 0.6), fillw(dWall / SIZE.y, 0.1));
}`,
});
