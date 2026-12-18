import { defineShape } from '../core/index.ts';

// The moving glass and the cutout share the same rounded, raked profile.
export const sideWindow = defineShape({
  name: 'side-window',
  about: 'A car door with a swept front pillar, its matching pane, and the trace of the releasing seal.',
  params: { layer: 0, rake: 0.86, height: 0.236, kick: 0, turn: 0, sweep: 0, rim: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float h = p_height;
  float sill = -h;
  float facing = 1.0;
  if (p_layer > 1.5) {
    q *= 1.6;
    q -= vec2(-0.14, 0.713) * p_kick;
    float a = p_turn * 0.135;
    q = vec2(q.x*cos(a) + q.y*sin(a), q.y*cos(a) - q.x*sin(a));
    facing = 0.16 + 0.84 * abs(cos(p_turn));
    q.y /= facing;
    q.x -= 0.26 * sin(p_turn) * q.y;
    q /= 1.0 + 0.13 * p_kick;
  }
  float r = 0.056;
  float pillar = (q.x - 0.585 + p_rake * (q.y + h)) / sqrt(1.0 + p_rake*p_rake);
  vec2 sides = vec2(max(-0.585 - q.x, pillar), abs(q.y)-h) + r;
  float pane = length(max(sides, vec2(0.0))) + min(max(sides.x, sides.y), 0.0) - r;
  if (p_layer < 0.5) {
    // Folded metal below the opening, with a belt moulding and a recessed pull.
    vec2 b = q - vec2(0.0, sill - 0.217);
    vec2 box = vec2(abs(b.x - 0.015) - 0.642 - 0.08*b.y, abs(b.y)-0.22) + 0.055;
    float body = length(max(box, vec2(0.0))) + min(max(box.x,box.y),0.0) - 0.055;
    float frame = max(pane - p_rim, -pane - 0.008);
    float d = min(frame,body);
    vec3 paint = mix(c1, c0, 0.25 + 0.7 * smoothstep(-0.18,0.16,b.y));
    paint = mix(paint, c1, fillw(b.y + 0.11 + 0.05*b.x, 0.1));
    paint = mix(paint, c2, stroke(b.y - 0.095 - 0.042*b.x, 0.019));
    paint = mix(paint, c1, fillw(0.176 - b.y, 0.08));
    vec2 handle = b - vec2(-0.418,0.055);
    float pull = length(vec2(max(abs(handle.x)-0.072,0.0),handle.y));
    paint = mix(paint,c1,fillw(pull-0.046,0.12));
    paint = mix(paint,c2,fillw(pull-0.021,0.08));
    if (frame < body) { paint = mix(c1,c0,smoothstep(0.015,p_rim,pane)); }
    vec2 m = q - vec2(0.668, sill + 0.121);
    float stalk = length(m - vec2(-0.112,-0.103) * clamp(dot(m,vec2(-0.112,-0.103))/0.02315,0.0,1.0)) - 0.033;
    float mirror = length(vec2(m.x*0.62,m.y-0.14*m.x)) - 0.075;
    if (min(stalk,mirror) < d) {
      paint = mix(c1,c0,fillw(-m.y-0.014,0.09));
      paint = mix(paint,c2,stroke(m.y-0.14*m.x-0.022,0.018));
      d = min(stalk,mirror);
    }
    return vec4(inked(paint,d),fillw(d,0.18));
  }
  if (p_layer < 1.5) {
    return vec4(mix(c0,c1,smoothstep(-0.42,0.42,q.x)), stroke(pane - p_kick, p_rim));
  }
  // A moving pair of reflected light bars makes the changing angle visible.
  float ray = q.x - 0.58*q.y - p_sweep;
  float band = max(stroke(ray,0.138),stroke(ray+0.125,0.035));
  vec3 glass = mix(c1,c0,0.35 + 0.58*smoothstep(-h,h,q.y + 0.13*q.x));
  glass = mix(glass,c1,0.62*fillw(q.y+0.06+0.12*q.x,0.15));
  glass = mix(glass,c2,band*0.86);
  glass = mix(glass,c2,stroke(pane+0.023,0.024));
  float edge = pane * facing;
  return vec4(inked(glass,edge),fillw(edge,0.14));
}`,
});
