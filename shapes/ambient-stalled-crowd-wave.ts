import { defineShape } from '../core/index.ts';

export const crowdSection = defineShape({
  name: 'crowd-section',
  about: 'A staggered row of seated fans with hinged arms, lifted lamps and a travelling crown of cheer marks.',
  params: {
    seats: 9, row: 0, front: 0, widthBand: 0.38, lift: 0.65, drop: 1,
    spacing: 0.95, lamps: 0, marks: 0, calm: 1, reach: 0.64, open: 1,
  },
  glsl: `
float crowdLine(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / max(dot(v, v), 0.0001), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float unit = 0.5 * (p_seats + 0.4);
  vec2 q = uv * unit;
  float n = p_seats - p_row;
  float seat = clamp(floor(q.x + 0.5 * n), 0.0, n - 1.0);
  float x = seat - 0.5 * (n - 1.0);
  float noise = hash21(vec2(seat + 17.0 * PLAY, p_row + 3.0));
  float pos = seat / (n - 1.0) + 0.033 * p_row + 0.033 * (noise - 0.5);
  float lag = p_front - pos;
  float crest = smoothstep(-0.17, 0.025, lag) * (1.0 - smoothstep(p_widthBand * 0.35, p_widthBand, lag));
  float up = crest * p_drop * (1.0 - smoothstep(p_reach, p_reach + 0.08, pos));
  float raise = up * p_calm;
  float base = -1.38 + p_row * p_spacing + 0.14 * x * x / (unit * unit);
  q -= vec2(x, base);
  float show = max(0.001, p_open);
  q /= show;
  float stand = raise * p_lift * (0.90 + 0.18 * noise);
  q.y -= stand;
  float lean = (noise - 0.5) * 0.095 + 0.035 * raise;
  q.x -= lean * q.y;
  float h = 0.62 + 0.13 * (noise - 0.5);
  vec2 side = vec2(abs(q.x), q.y);
  vec2 shoulder = vec2(0.165, h - 0.29);
  vec2 elbow = vec2(0.325 + 0.04 * raise, h - 0.49 + 0.52 * raise);
  vec2 hand = vec2(0.315 + (0.047 - 0.13 * p_lamps) * raise, h - 0.57 + 1.06 * raise);
  float lamp = p_lamps * up;
  float endY = max(h + 0.205, hand.y + 0.09 + 0.25 * lamp);
  float edgeScale = show / unit;
  vec2 bulb = q - vec2(hand.x, hand.y + 0.19 * lamp);
  float shade = length(bulb * vec2(1.08, 0.88)) - 0.19 * lamp;
  if (p_marks > 0.5) {
    vec2 tip = vec2(0.0, endY + 0.12);
    float ray = crowdLine(side, tip + vec2(0.15, 0.0), tip + vec2(0.27, 0.16) * up);
    ray = min(ray, crowdLine(side, tip + vec2(0.0, 0.072), tip + vec2(0.0, 0.31) * up));
    float d = (ray - 0.043 * up) * edgeScale;
    float light = fillw((shade + 0.086 * lamp) * edgeScale, 0.05) * lamp;
    if (EDGE > 0.2) light = max(light, 0.52 * lamp * halo(max(shade, 0.0), 0.25));
    return vec4(mix(c0, c1, noise * (1.0 - lamp)), max(light, fillw(d, 0.06) * smoothstep(0.15, 0.61, up)));
  }
  float arm = min(crowdLine(side, shoulder, elbow), crowdLine(side, elbow, hand)) - 0.065;
  float palm = length(side - hand) - 0.082;
  vec2 face = q - vec2(0.0, h);
  float head = length(face * vec2(1.04, 0.93)) - 0.179;
  float shirt = max(length(vec2(max(side.x - 0.15, 0.0), max(q.y - h + 0.36, 0.0))) - 0.136, -q.y - 0.36 * stand);
  float legs = max(abs(side.x - 0.125) - 0.091, max(-q.y - stand, q.y + 0.29 * stand));
  float neck = crowdLine(q, vec2(0.0, h - 0.27), vec2(0.0, h - 0.13)) - 0.082;
  float body = min(min(head, neck), min(min(legs, shirt), min(arm, palm)));
  vec3 jersey = mix(c0, c1, step(0.55, noise) * 0.72);
  vec3 paint = mix(jersey, c2, 0.12 * up);
  if (legs < 0.0) paint = c1;
  float sash = abs(q.y - h + 0.375 - 0.33 * side.x) - 0.035;
  if (shirt < 0.0 && sash < 0.0) paint = c2;
  if (min(head, min(neck, palm)) <= 0.0) paint = mix(c2, c0, 0.22 * noise);
  if (head < 0.0 && face.y > 0.07 - 0.22 * face.x) paint = c1;
  if (shade < 0.0) paint = mix(c2, c0, smoothstep(0.06, 0.18, abs(bulb.x)));
  if (p_lamps > 0.0 && lamp > 0.02) {
    body = min(body, shade);
    if (abs(bulb.x) < 0.085 * lamp && abs(bulb.y) > 0.125 * lamp && shade < 0.0) paint = c1;
  }
  float d = body * edgeScale;
  return vec4(inked(paint, d * 4.0), fillw(d, 0.08));
}`,
});
