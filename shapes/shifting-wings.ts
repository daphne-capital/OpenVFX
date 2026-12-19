import { defineShape } from '../core/define.ts';

/** Both silhouettes share a wing root, wrist and tip so the contour never dissolves. */
export const shiftingWings = defineShape({
  name: 'shifting-wings',
  about: 'Swept bird wings open into paired scalloped moth wings with crescent markings.',
  params: { change: 0, beat: 0, breadth: 1, tone: 1 },
  glsl: `float wingOval(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
vec4 shape(vec2 uv) {
  float m = p_change;
  float b = p_beat;
  vec2 q = vec2(abs(uv.x), uv.y);
  float reach = 0.94 - (0.07 + 0.12*m)*b*b;
  float x = clamp(q.x/reach, 0.0, 1.0);
  float lift = x*b*mix(0.34, 0.13, m);
  float arch = sin(3.14159*pow(x, 0.79));
  float back = 0.28*arch + 0.10*x - 0.06;
  float feathers = smoothstep(0.36, 0.76, x)*abs(sin(24.0*x));
  float birdTop = back + (1.0-x)*(0.13+0.09*arch);
  float birdBase = back - (1.0-x)*(0.13 + 0.09*arch - 0.09*feathers);
  float broad = sqrt(max(0.0, 1.0-pow(x, 6.0)));
  float mothTop = 0.13 + 0.55*x + 0.09*arch;
  float mothBase = mothTop - p_breadth*broad*(0.37 + 0.51*arch + 0.035*cos(32.0*x));
  float high = mix(birdTop, mothTop, m) + lift;
  float low = mix(birdBase, mothBase, m) + lift;
  float wing = max(q.x-reach, max(q.y-high, low-q.y));
  vec2 h = vec2(x - 0.345, (q.y-lift+0.03)/p_breadth + 0.27*m);
  float hind = wingOval(h, vec2(0.285, 0.39)*max(0.001,m)) + 0.018*m*cos(25.0*x);
  float body = wingOval(q-vec2(0.0,-0.04),vec2(mix(0.115,0.077,m),0.30+0.12*m));
  float tail = max(abs(q.y+0.31)-0.15*(1.0-m), max(q.x-0.01+0.36*q.y, -0.35-q.y-q.x));
  body = min(body, tail + m*0.22);
  float head = wingOval(q-vec2(0.0,0.21), vec2(0.09,0.105));
  float bill = max(q.y-0.42, max(0.24-q.y, q.x+0.39*(q.y-0.42)))+0.15*m;
  float feeler = max(abs(q.y-0.437), abs(q.x-0.043-1.22*pow(max(0.0,q.y-0.24),1.7))+0.137)-0.176*m;
  float d = min(min(wing,hind), min(min(body,head),min(bill,feeler)));
  float edge = 1.0-smoothstep(0.015,0.072,-d);
  float lune = wingOval(vec2(x-0.57,q.y-lift-0.20),vec2(0.105,0.13));
  float crescent = max(lune, -wingOval(vec2(x-0.60,q.y-lift-0.24),vec2(0.092,0.11)));
  float band = abs(q.y-low-0.12) - 0.023;
  float marks = fillw(min(crescent,max(band,abs(x-0.766)-0.12)),0.12)*smoothstep(0.45,0.95,m);
  vec3 shade = mix(c0,c1,0.26+0.38*x)*p_tone;
  vec3 paint = mix(shade,c1,edge*0.66);
  paint = mix(paint,c2,marks*0.86);
  return vec4(inked(paint,d),fillw(d,0.34));
}`,
});
