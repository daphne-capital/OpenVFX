import { defineShape } from '../core/define.ts';

/** Side view. The two wrists lead the tips, so a change of stroke folds the wing. */
export const flutterFinch = defineShape({
  name: 'flutter-finch',
  about: 'A round-breasted finch with a short bill, forked tail and two folding wings.',
  params: { side: 1, wrist: 0.75, tip: 0.6 },
  glsl: `float finchOval(vec2 q, vec2 radii) {
    return (length(q / radii) - 1.0) * min(radii.x, radii.y);
  }
  float finchPlume(vec2 q, vec2 a, vec2 b, float breadth) {
    vec2 v = b - a;
    float t = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0);
    return length(q - a - t * v) - breadth * (1.0 - t * t);
  }
  vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * p_side, uv.y);
    float body = finchOval(vec2(q.x, q.y - 0.16 * q.x), vec2(0.43, 0.235));
    vec2 h = q - vec2(0.32, 0.15);
    float head = length(h) - 0.204;
    float bill = finchPlume(q, vec2(0.47, 0.14), vec2(0.71, 0.11), 0.079);
    float tail = min(finchPlume(q, vec2(-0.26,-0.04), vec2(-0.86,-0.08), 0.104),
                     finchPlume(q, vec2(-0.26,-0.07), vec2(-0.79,-0.34), 0.116));
    vec2 farTip = vec2(0.09 - 0.27 * (1.0 - abs(p_tip)), 0.22 + 0.62 * p_tip);
    float farWing = finchPlume(q, vec2(-0.09,0.035), farTip, 0.185);
    float d = min(min(body, head), min(tail, farWing));
    vec3 col = mix(c1, c0, fillw(min(body, head), 0.32));
    float bib = finchOval(q - vec2(0.214,-0.097), vec2(0.252,0.176));
    col = mix(col, c2, fillw(bib, 0.19));
    col = mix(col, c2, fillw(bill, 0.1));
    d = min(d, bill);
    vec2 eye = h - vec2(0.044, 0.033);
    col = mix(col, c2, fillw(length(eye) - 0.077, 0.11));
    col = mix(col, c1 * 0.16, fillw(length(eye) - max(0.047,0.42*PIXEL), 0.07));
    float fold = 1.0 - abs(p_tip);
    vec2 wrist = vec2(-0.187 - 0.138 * fold, 0.11 + 0.317 * p_wrist);
    vec2 endPt = vec2(-0.53 - 0.29 * fold, 0.071 + 0.81 * p_tip);
    vec2 fan = vec2(-0.14 * p_tip, -0.17);
    float flight = min(finchPlume(q, wrist, endPt, 0.148),
                       finchPlume(q, wrist, endPt + fan, 0.15));
    flight = min(flight, finchPlume(q, wrist, endPt * 0.82 + 1.8 * fan, 0.125));
    float shoulder = finchPlume(q, vec2(0.017,0.022), wrist, 0.176);
    float wing = min(flight, shoulder);
    vec3 coverts = mix(c1, c2, fillw(length(q - wrist) - 0.14, 0.22));
    coverts = mix(coverts, c0, fillw(shoulder + 0.034, 0.17));
    col = mix(col, coverts, fillw(wing, 0.28));
    d = min(d, wing);
    return vec4(inked(col, d * 1.35), fillw(d, 0.32));
  }`,
});

export const finchQuill = defineShape({
  name: 'finch-quill',
  about: 'A curved shaft with two split vanes, foreshortened as the feather turns.',
  params: { turn: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = (uv.y + 0.58) / 1.44;
    float x = uv.x - 0.23 * uv.y * uv.y + 0.07;
    float vane = sqrt(max(0.0, 4.0 * t * (1.0 - t))) * (0.42 - 0.14 * t) * p_turn;
    float split = min(abs(uv.y - 0.54 * abs(x) - 0.13), abs(uv.y - 0.54 * abs(x) + 0.31));
    float d = max(abs(x) - vane, max(uv.y - 0.86, -0.58 - uv.y));
    d = max(d, min(0.057 - split, abs(x) - 0.066));
    float shaft = max(abs(x) - 0.032, abs(uv.y + 0.096) - 0.79);
    vec3 col = mix(c0, c1, step(0.0,x));
    col = mix(col, c2, fillw(shaft, 0.1));
    d = min(d, shaft);
    return vec4(inked(col, d * 1.7), fillw(d, 0.29));
  }`,
});
