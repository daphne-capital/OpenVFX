import { defineShape } from '../core/define.ts';

/** A vinyl skin in material coordinates. The creases deform both the outline and the panel seams. */
export const vinylBall = defineShape({
  name: 'folding-vinyl-ball',
  about: 'Round inflatable with curved panels that buckle into pinched folds as pressure drops.',
  params: { slack: 0, folds: 5, depth: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.86;
    float k = p_slack * p_depth;
    float x = q.x;
    float y = q.y;
    // Gather material along the top. The lower rim stays pressed against the ground.
    float ripple = sin(x * p_folds * 3.14 + 1.5 * y + p_phase + 0.8 * sin(5.0*x));
    float crown = smoothstep(-0.45, 0.85, y);
    q.y += k * (crown * (0.38 * exp(-8.0*x*x) + 0.096 * ripple) + 0.024 * ripple);
    q.x += k * (0.068 * sin(7.0*y + x + p_phase) + 0.045 * sin(12.0*y - x));

    // Curved pleats run in from opposite edges and end at different depths.
    float valley = 0.0;
    float lip = 0.0;
    for (int i = 0; i < 8; i++) {
      float j = float(i);
      float side = 1.0 - 2.0 * mod(j, 2.0);
      float along = x * side;
      float root = (j + 0.5) / p_folds;
      float line = (root - 0.5) * 1.54 + 0.17 * sin(j * 4.7 + p_phase);
      float h = y - line - (0.26 + 0.15 * sin(j * 3.1 + p_phase)) * along * along
                + 0.12 * sin(3.5 * along + j) + 0.035 * ripple * k;
      float tip = 0.38 - 0.75 * p_slack + 0.23 * sin(j * 8.3 + p_phase);
      float span = smoothstep(tip, tip + 0.53, along) * step(j + 0.5, p_folds);
      float w = 0.035 + 0.095 * span;
      float pinch = span * (1.0 - smoothstep(0.0, w, abs(h)));
      valley = max(valley, pinch);
      lip = max(lip, span * (1.0 - smoothstep(0.0, 0.6*w, abs(h + 0.88*w))));
      q.x += side * 0.10 * k * pinch * (1.0 - crown);
      q.y += 0.045 * k * pinch * (1.0 - crown);
    }
    float r = length(q);
    float d = (r - 1.0) * 0.86;
    float z = sqrt(max(0.0, 1.0 - r*r));
    float sun = clamp(0.73*z - 0.38*q.x + 0.54*q.y + k*(0.32*lip - 0.75*valley), 0.0, 1.0);
    float lit = mix(smoothstep(0.0, 0.95, sun), smoothstep(0.33, 0.36, sun), step(EDGE, 0.2));
    float seam = q.x + 0.38*q.y + 0.29*z;
    float panel = 1.0 - smoothstep(0.34, 0.37, abs(seam));
    vec3 paint = mix(c0, c2, panel);
    vec3 rgb = mix(c1, paint, 0.3 + 0.7*lit);
    rgb *= 0.64 + 0.36*sun;
    rgb = mix(rgb, c1 * 0.32, min(1.0, 1.4*k*valley));
    rgb = mix(rgb, c2, min(1.0, k*lip));
    vec2 gleam = vec2(q.x + 0.61, q.y - 0.44);
    gleam.y -= gleam.x * 0.84;
    float shine = fillw(length(gleam * vec2(6.3, 11.0)) - 1.0, 0.1);
    float dotLight = fillw(length(gleam - vec2(0.23, -0.04)) - 0.047, 0.06);
    rgb = mix(rgb, 1.18 * mix(c2, c0, panel), (0.88 - 0.72*p_slack) * max(shine, dotLight));
    return vec4(inked(rgb, d), fillw(d, 0.22));
  }`,
});
