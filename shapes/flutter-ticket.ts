import { defineShape } from '../core/define.ts';

/** A single bent admission slip. All print is in the paper's unrolled coordinates. */
export const flutterTicket = defineShape({
  name: 'flutter-ticket',
  about: 'Scalloped ticket with a star punch, a perforated tear line and a striped stub.',
  params: { bend: 0.2, twist: 0.1, face: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float arc = p_bend * (1.6 * x*x - 0.5) + p_twist * sin(3.5*x);
  float depth = p_face * (1.0 + p_twist * x);
  vec2 q = vec2(x, (uv.y - arc) / depth);
  float h = 0.4;
  float rim = abs(q.y) - h;
  float d = max(abs(x)-0.88, rim);
  float notch = length(vec2(x-0.39, rim));
  d = max(d, 0.105 - notch);
  float teeth = length(vec2(abs(x)-0.89, mod(q.y+0.1,0.2)-0.1));
  d = max(d, 0.064 - teeth);
  float stub = smoothstep(0.38,0.4,x);
  vec3 paper = mix(c0, c2, stub);
  float trim = abs(max(abs(x+0.245)-0.52, abs(q.y)-0.297));
  float border = stroke(trim,0.035);
  vec2 star = q + vec2(0.245,0.0);
  float a = atan(star.y,star.x+0.00001) - 1.5708;
  float ray = abs(mod(a+0.62832,1.25664)-0.62832);
  float stamp = fillw(length(star)*sin(ray+0.423)-0.101,0.22);
  float bars = max(abs(x-0.63)-0.107,abs(q.y)-0.235);
  float serial = fillw(max(bars,abs(mod(q.y+0.06,0.12)-0.06)-0.031),0.09);
  float perf = max(abs(x-0.39)-0.023,abs(mod(q.y+0.065,0.13)-0.065)-0.038);
  float printMask = max(max(border, stamp),max(serial,fillw(perf,0.08)));
  float slope = 3.2*p_bend*x + 3.5*p_twist*cos(3.5*x);
  float shade = clamp(0.88 - 0.34*slope + 0.12*q.y,0.49,1.0);
  vec3 paint = mix(paper, c1*0.33, printMask) * shade;
  paint = mix(paint, c1*0.32, 0.78*(1.0-fillw(d+0.032,0.06)));
  return vec4(inked(paint, d*depth), fillw(d*depth,0.32));
}`,
});
