import { defineShape } from '../core/index.ts';

// Joint positions are measured from the hip. Each pair of keys describes
// the same instant from opposite sides of the stride.
export const stridePrint = defineShape({
  name: 'stride-print',
  about: 'A frozen running gait with separately shaded far limbs, singlet and shoes.',
  params: { phase: 0, stride: 1, lean: 0.14, weight: 1 },
  glsl: `float boneD(vec2 q, vec2 a, vec2 b, float ra, float rb) {
  vec2 span = b - a;
  float s = clamp(dot(q-a, span) / dot(span, span), 0.0, 1.0);
  // Keep even the tapered ends at least one sample across on a coarse grid.
  float radius = mix(ra, rb, s) * p_weight;
  float sampleRadius = min(0.15, 0.56 * PIXEL / min(p_stride, 1.0));
  return length(q-a-s*span) - max(radius, sampleRadius * (0.7 + 0.3*p_weight));
}
float legD(vec2 q, vec2 knee, vec2 heel, vec2 toe) {
  return min(boneD(q, vec2(0.0), knee, 0.097, 0.064),
    min(boneD(q, knee, heel, 0.068, 0.037), boneD(q, heel, toe, 0.049, 0.035)));
}
float armD(vec2 q, vec2 shoulder, vec2 elbow, vec2 hand) {
  return min(boneD(q, shoulder, elbow, 0.075, 0.055),
    min(boneD(q, elbow, hand, 0.057, 0.041), length(q-hand)-0.059*p_weight));
}
vec4 shape(vec2 uv) {
  vec2 ka = vec2(0.28,-0.31), ha = vec2(0.41,-0.72), ta = vec2(0.55,-0.74);
  vec2 kb = vec2(-0.22,-0.33), hb = vec2(-0.60,-0.48), tb = vec2(-0.55,-0.61);
  float phase = mod(p_phase,4.0);
  float coarse = smoothstep(0.07, 0.19, PIXEL);
  float swing = 0.85;
  if (phase > 0.5) {
    ka = mix(vec2(0.23,-0.32),vec2(0.32,-0.34),coarse);
    ha = vec2(0.05,-0.68); ta = vec2(0.19,-0.70);
    kb = mix(vec2(-0.08,-0.39),vec2(-0.19,-0.40),coarse);
    hb = mix(vec2(-0.46,-0.24),vec2(-0.56,-0.23),coarse);
    tb = hb + vec2(-0.02,-0.13);
    swing = 0.43;
  }
  if (phase > 1.5) {
    ka = mix(vec2(-0.06,-0.39),vec2(-0.15,-0.39),coarse);
    ha = vec2(-0.30,-0.71); ta = vec2(-0.18,-0.79);
    kb = mix(vec2(0.33,-0.22),vec2(0.43,-0.24),coarse);
    hb = mix(vec2(-0.06,-0.37),vec2(0.19,-0.54),coarse);
    tb = hb + vec2(0.07,-0.13);
    swing = -0.52;
  }
  if (phase > 2.5) {
    ka = vec2(-0.26,-0.30); ha = vec2(-0.59,-0.56); ta = vec2(-0.53,-0.69);
    kb = vec2(0.40,-0.08); hb = vec2(0.33,-0.50); tb = vec2(0.47,-0.55);
    swing = -1.0;
  }
  if (p_phase >= 4.0) {
    vec2 k = ka, h = ha, t = ta;
    ka = kb; ha = hb; ta = tb;
    kb = k; hb = h; tb = t;
    swing = -swing;
  }
  vec2 q = uv / vec2(p_stride, 1.0);
  vec2 shoulder = vec2(p_lean, 0.39);
  vec2 head = shoulder + vec2(0.075,0.237+0.10*coarse);
  // Make room for a column of air between wrist and vest at sprite scale.
  float pump = abs(swing);
  float reach = 0.12 + 0.19*pump;
  float drop = -0.30 + 0.16*pump;
  vec2 back = shoulder + mix(vec2(-reach,drop),vec2(-0.37-0.12*pump,-0.20+0.12*pump),coarse);
  vec2 front = shoulder + mix(vec2(reach,drop),vec2(0.22+0.10*pump,-0.25+0.12*pump),coarse);
  vec2 low = back + mix(vec2(0.15-0.07*pump,-0.25*pump),vec2(0.08,-0.18),coarse);
  vec2 high = front + mix(vec2(0.15-0.07*pump,0.25*pump),vec2(0.13,0.16+0.13*pump),coarse);
  float nearLeg = legD(q,ka,ha,ta);
  float farLeg = legD(q,kb,hb,tb);
  float rear = armD(q,shoulder,back,low);
  float lead = armD(q,shoulder,front,high);
  float farArm = swing > 0.0 ? lead : rear;
  float nearArm = swing > 0.0 ? rear : lead;
  float chest = boneD(q,vec2(0.0,0.02),shoulder,0.089,0.121);
  float neck = boneD(q,shoulder,head,0.065,0.055);
  float skull = length((q-head)*vec2(1.06,0.91))-(0.115+0.03*coarse)*p_weight;
  float face = boneD(q,head+vec2(0.083,0.0),head+vec2(0.079,-0.077),0.042,0.030);
  float body = min(min(chest,neck),min(skull,face));
  float d = min(min(nearArm,farArm),min(body,min(nearLeg,farLeg)));
  vec3 paint = c1;
  if (body < 0.0 || nearLeg < 0.0) paint = c0;
  if (chest < 0.0 && q.y > 0.095 && q.y < 0.33) paint = c2;
  if (nearArm < 0.0) paint = c0;
  if (boneD(q,ha,ta,0.049,0.035) < 0.0 || boneD(q,hb,tb,0.049,0.035) < 0.0) paint = c2;
  return vec4(inked(paint, d*1.9), fillw(d,0.10));
}`,
});
