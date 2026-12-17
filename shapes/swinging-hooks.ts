import { defineShape } from '../core/index.ts';

// Model coordinates run down the hanging chain, with the swivel eye at (0, 0).
export const swingingHook = defineShape({
  name: 'swinging-hook',
  about: 'Alternating chain links, a forged hook with a tapered horn and a glint on its polished bend.',
  params: { frame: 2.4, part: 0, anchor: 0, drop: 1, heft: 1, gauge: 1, swing: 0, side: 1, shine: 1, reach: 1, retract: 1 },
  glsl: `
float linkSegment(vec2 q, vec2 a, vec2 b, float ra, float rb) {
  vec2 ab = b - a;
  float t = clamp(dot(q-a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(q - a - t * ab) - mix(ra, rb, t);
}
vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x * p_frame - p_anchor, 1.55 - uv.y * p_frame);
  float sn = sin(p_swing), cs = cos(p_swing);
  vec2 q = vec2(v.x*cs - v.y*sn, v.y*cs + v.x*sn);
  float z = max(0.001, p_retract);
  q /= z;
  float d;
  float unit = z / p_frame;
  if (p_part < 0.5) {
    float pitch = p_drop / max(3.0, floor(p_drop / 0.23 + 0.5));
    float index = clamp(floor(q.y / pitch), 0.0, floor(p_drop / pitch + 0.5)-1.0);
    float r = mix(0.085, 0.028, mod(index, 2.0));
    vec2 link = vec2(q.x, max(0.0, abs(q.y - (index+0.5)*pitch) - (pitch*0.5-r+0.012)));
    float wire = max(0.046*p_gauge, 0.51*PIXEL/unit);
    d = abs(length(link)-r) - min(0.074, wire);
    float pin = length(q) - 0.119;
    vec3 steel = mix(c1, c0, smoothstep(-0.06, 0.045, -q.x));
    steel = mix(steel, c2, 0.85 * smoothstep(0.036, 0.07, q.x));
    if (pin < d) {
      steel = length(q) < 0.064 ? c2 : c1;
      d = pin;
    }
    return vec4(inked(steel, d*unit*4.0), fillw(d*unit, 0.035));
  }
  q = (q - vec2(0.0, p_drop)) / p_heft;
  q.x *= p_side;
  unit *= p_heft;
  if (p_part > 1.5) {
    vec2 a = abs(q - vec2(0.284, 1.01)) / max(0.01, p_reach * p_shine);
    float ray = min(a.x + 0.14*a.y, a.y + 0.11*a.x) + 1.65*a.x*a.y - 0.065;
    float star = fillw(ray * unit * p_reach * p_shine, 0.045);
    float mist = halo(length(a)*unit, 0.36*unit) * EDGE;
    vec3 shine = mix(c0, c2, smoothstep(0.05, 0.4, length(a)));
    return vec4(mix(shine, c1, mist*0.4), max(star, mist*0.8));
  }
  float g = p_gauge;
  float eye = abs(length(q) - 0.134) - 0.057*g;
  float stem = linkSegment(q, vec2(0.0,0.15), vec2(-0.035,0.35), 0.085*g, 0.10*g);
  float shoulder = linkSegment(q, vec2(-0.035,0.35), vec2(-0.285,0.57), 0.10*g, 0.12*g);
  vec2 b = q - vec2(0.0,0.79);
  float bend = abs(length(b)-0.36) - (0.128 - 0.043*clamp(b.x/0.36,-1.0,1.0))*g;
  if (b.y < 0.0) {
    bend = min(length(b - vec2(-0.36,0.0))-0.171*g, length(b - vec2(0.36,0.0))-0.085*g);
  }
  float back = linkSegment(q, vec2(-0.285,0.57), vec2(-0.36,0.79), 0.12*g, 0.171*g);
  float tip = linkSegment(q, vec2(0.36,0.79), vec2(0.29,0.39), 0.085*g, 0.004);
  float collar = max(abs(q.x)-0.156, abs(q.y-0.245)-0.052) - 0.019;
  d = min(min(eye, collar), min(min(stem, shoulder), min(back, min(bend, tip))));
  float ridge = smoothstep(-0.076*g, -0.019*g, d);
  float band = q.y + q.x*0.45 + p_swing*0.75;
  float facet = smoothstep(0.0, 0.08, sin(11.0*band));
  vec3 steel = mix(c1, c0, 0.36 + 0.64*facet);
  steel = mix(steel, c2, ridge*0.85);
  float streak = 1.0 - smoothstep(0.02, 0.11, abs(band - 1.08));
  steel = mix(steel, c2, streak * p_shine);
  steel *= mix(0.55, 1.0, smoothstep(0.0, 0.045, -d)) + 0.35*streak*p_shine;
  if (collar < 0.0) steel = q.y < 0.245 ? c2 : c1;
  return vec4(inked(steel, d*unit*2.0), fillw(d*unit, 0.10));
}`,
});
