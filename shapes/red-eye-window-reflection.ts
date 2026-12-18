import { defineShape } from '../core/index.ts';

export const nightPane = defineShape({
  name: 'night-pane',
  about: 'Broken bevels and a narrow transom on a dark window, revealed from the middle out.',
  params: { reveal: 1, bevel: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    vec2 edge = q - vec2(0.93, 0.68);
    float box = max(edge.x, edge.y);
    float front = q.x * 0.42 + q.y - p_reveal * 1.1;
    float frame = stroke(box, p_bevel);
    float lip = stroke(box + 0.047, p_bevel * 0.45) * step(0.08, abs(uv.x - uv.y));
    float rail = stroke(uv.y - 0.43, p_bevel * 1.45) * fillw(edge.x, 0.1);
    float divider = stroke(uv.x + 0.28, p_bevel) * step(0.43, uv.y) * fillw(edge.y, 0.1);
    float bars = max(max(frame, lip), max(rail, divider));
    vec3 trim = mix(c0, c1, 0.5 + 0.4 * uv.y - 0.1 * uv.x);
    float tint = EDGE > 0.2 ? 0.27 * fillw(box, 0.1) : 0.0;
    return vec4(mix(c0 * 0.22, trim, bars), max(tint, bars) * fillw(front, 0.12));
  }`,
});

export const reflectedGaze = defineShape({
  name: 'reflected-gaze',
  about: 'Luminous almond with a moving slit pupil, reflected catchlights and a displaced back-surface rim.',
  params: { open: 1, lean: 0.18, slit: 0.12, gaze: 0, split: 0.1, flare: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y - uv.x * p_lean);
    float arch = 1.0 - pow(min(abs(q.x) / 0.78, 1.0), 1.7);
    float lid = (0.31 * p_open) * arch;
    float d = max(abs(q.x) - 0.78, abs(q.y + 0.05 * arch * p_open) - lid);
    float iris = length(vec2(q.x - p_gaze, q.y + 0.035));
    float pupil = length(vec2((q.x - p_gaze) / p_slit, (q.y + 0.045) / 0.31)) - 1.0;
    float eye = fillw(d, 0.14);
    float rim = stroke(iris - 0.274, 0.033);
    vec3 red = c0 * (0.65 + 0.58 * arch);
    vec3 body = mix(red, c0 * 0.42, rim * 0.76);
    body = mix(body, c1 * 0.105, fillw(pupil * p_slit, 0.1));
    float glint = fillw(length(q - vec2(p_gaze - 0.105, 0.092)) - 0.065, 0.08);
    glint = max(glint, fillw(length(q - vec2(p_gaze + 0.082, 0.035)) - 0.026, 0.04));
    body = mix(body, c2, glint);
    float echo = stroke(q.y + lid + p_split * (0.4 + 0.6 * p_open), 0.052 * p_open) * fillw(abs(q.x) - 0.65, 0.1);
    float fog = halo(max(d, 0.0), 0.29) * 0.52 * p_flare * p_open;
    float outer = EDGE > 0.2 ? max(fog, echo * 0.5) : echo;
    return vec4(mix(c0, inked(body, d), eye), max(eye, outer));
  }`,
});

export const paneSheen = defineShape({
  name: 'pane-sheen',
  about: 'Two oblique pairs of reflected highlights clipped to the glass.',
  params: { shift: 0, breadth: 0.08, slope: 0.48, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x - p_slope * uv.y - p_shift;
    float band = min(abs(x + 0.57), abs(x - 0.65));
    float edge = min(abs(x + 0.45), abs(x - 0.78));
    float box = max(abs(uv.x) - 0.87, abs(uv.y) - 0.62);
    float mask = fillw(box, 0.12) * fillw(0.12 - abs(uv.y + 0.12 * uv.x), 0.15);
    mask *= fillw(abs(uv.x) * 0.42 + abs(uv.y) - p_reveal * 1.04, 0.08);
    float wide = stroke(band, p_breadth);
    float fine = stroke(edge, p_breadth * 0.24);
    return vec4(mix(c0, c1, fine), mask * max(wide, fine));
  }`,
});
