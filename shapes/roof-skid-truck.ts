import { defineShape } from '../core/define.ts';

/** Side view with the load bed and cab roof resting on the same line. */
export const roofSkidTruck = defineShape({
  name: 'roof-skid-truck',
  about: 'An overturned tipper with twin rear axles, ribbed box and a raked windscreen.',
  params: { spin: 0 },
  glsl: `float truckBox(vec2 q, vec2 b) {
  vec2 a = abs(q) - b;
  return length(max(a, 0.0)) + min(max(a.x, a.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.52);
  float bed = truckBox(q - vec2(-0.35, -0.124), vec2(0.526, 0.184)) - 0.012;
  float lip = truckBox(q - vec2(-0.36, -0.29), vec2(0.556, 0.03));
  float cab = truckBox(q - vec2(0.53, -0.107), vec2(0.275, 0.192)) - 0.021;
  cab = max(cab, q.x - 0.58*q.y - 0.822);
  float nose = truckBox(q - vec2(0.74, 0.014), vec2(0.15, 0.084)) - 0.017;
  float frame = truckBox(q - vec2(0.01, 0.113), vec2(0.919, 0.06));
  float shell = min(min(bed, lip), min(cab, min(nose, frame)));
  float glass = max(truckBox(q - vec2(0.526, -0.162), vec2(0.207, 0.096)), q.x - 0.58*q.y - 0.762);
  float rib = abs(mod(q.x + 0.81, 0.197) - 0.0985) - 0.022;
  float panel = max(bed + 0.046, max(-rib, -0.246-q.y));
  vec3 paint = mix(c0, c1, 0.32*fillw(bed, 0.07) + 0.4*fillw(panel, 0.06));
  paint = mix(paint, c1*0.35, fillw(frame, 0.05));
  paint = mix(paint, c1*0.23, fillw(glass, 0.06));
  paint = mix(paint, c2, fillw(max(glass, abs(q.x-0.52*q.y-0.665)-0.026), 0.028));
  paint = mix(paint, c2, fillw(truckBox(q-vec2(0.85, 0.003),vec2(0.046,0.033)), 0.04));
  float hubX = q.x < -0.522 ? -0.7 : (q.x < 0.1 ? -0.344 : 0.607);
  vec2 axle = q - vec2(hubX, 0.207);
  float radius = length(axle);
  float tyre = radius - 0.167;
  vec3 rubber = mix(c1*0.19, c2, fillw(radius - 0.094, 0.06));
  vec2 spoke = cos(p_spin)*axle + sin(p_spin)*vec2(-axle.y, axle.x);
  rubber = mix(rubber, c1*0.32, fillw(max(radius-0.079, min(abs(spoke.x),abs(spoke.y))-0.014), 0.035));
  rubber = mix(rubber, c0, fillw(radius-0.035, 0.035));
  float d = min(shell, tyre);
  return vec4(inked(mix(paint, rubber, fillw(tyre, 0.06)), d*1.8), fillw(d, 0.075));
}`,
});
