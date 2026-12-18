import { defineShape } from '../core/index.ts';

// The two pairs of hooves sweep in opposition. Fold the recovering leg at the
// hock so that even in profile there is daylight between the two shins.
export const chargingBull = defineShape({
  name: 'charging-bull',
  about: 'A low running bull with a bank of muscle over the shoulder and two upswept horns.',
  params: { stride: 0, reach: 1, horn: 1 },
  glsl: `float bullOval(vec2 v, vec2 at, vec2 radius) {
  return (length((v - at) / radius) - 1.0) * min(radius.x, radius.y);
}
float bullBand(vec2 v, vec2 a, vec2 b, float r, float endR) {
  vec2 ab = b-a;
  float h = clamp(dot(v-a, ab) / dot(ab,ab), 0.0, 1.0);
  return length(v-a-ab*h) - mix(r,endR,h);
}
float bullLeg(vec2 v, float side, float phase) {
  float swing = cos(phase) * p_reach;
  float lift = max(0.0, sin(phase));
  vec2 hip = vec2(-0.086 + 0.292*side, 0.025);
  vec2 knee = hip + vec2(0.139*swing + 0.075*side, -0.233 + 0.058*lift);
  vec2 hoof = hip + vec2(0.267*swing - 0.046*lift, -0.466 + 0.158*lift);
  float d = bullBand(v,hip,knee,0.129,0.055);
  d = min(d,bullBand(v,knee,hoof,0.053,0.032));
  return min(d,bullBand(v,hoof,hoof+vec2(0.053,-0.036),0.044,0.038));
}
float bullHorn(vec2 v, vec2 base, float span) {
  vec2 bend = base + vec2(0.154,0.038)*span;
  vec2 tip = base + vec2(0.262,0.217)*span;
  return min(bullBand(v,base,bend,0.07,0.046),bullBand(v,bend,tip,0.046,0.004));
}
vec4 shape(vec2 uv) {
  vec2 v = uv;
  float phase = p_stride;
  float legs = min(bullLeg(v,1.0,phase), bullLeg(v,-1.0,phase+3.14));
  float farLegs = min(bullLeg(v,1.0,phase+2.3), bullLeg(v,-1.0,phase+5.44));
  float flank = bullOval(v,vec2(-0.136,0.098),vec2(0.468,0.212));
  float rump = bullOval(v,vec2(-0.398,0.117),vec2(0.222,0.211));
  float shoulder = bullOval(v,vec2(0.142,0.137),vec2(0.301,0.322));
  float body = min(min(flank,rump),shoulder);
  float mane = bullBand(v,vec2(0.095,0.334),vec2(-0.218,0.404),0.124,0.006);
  mane = min(mane,bullBand(v,vec2(0.176,0.157),vec2(0.037,-0.236),0.197,0.004));
  body = min(body,mane);
  vec2 curl = vec2(-0.754,0.284 + 0.092*sin(phase));
  vec2 tuft = curl + vec2(-0.128,0.064*cos(phase));
  float tail = bullBand(v,vec2(-0.49,0.204),curl,0.035,0.022);
  tail = min(tail,bullBand(v,curl,tuft,0.025,0.051));
  tail = min(tail,bullBand(v,tuft,tuft+vec2(-0.09,0.06),0.052,0.002));
  vec2 q = v - vec2(0.0,0.03*cos(phase));
  float skull = bullBand(q,vec2(0.366,0.124),vec2(0.649,-0.13),0.196,0.104);
  float muzzle = bullOval(q,vec2(0.641,-0.128),vec2(0.132,0.098));
  float ear = bullBand(q,vec2(0.345,0.174),vec2(0.169,0.277),0.065,0.007);
  float horn = bullHorn(q,vec2(0.43,0.175),p_horn);
  float farHorn = bullHorn(q,vec2(0.543,0.101),p_horn*1.07);
  float d = min(min(body,legs),min(farLegs,tail));
  d = min(d,min(min(skull,muzzle),min(horn,farHorn)));
  vec3 paint = c1;
  float nearSide = min(legs,body);
  paint = mix(paint,c0,fillw(nearSide,0.095));
  float shade = min(bullOval(v,vec2(-0.119,-0.052),vec2(0.256,0.146)),
                    bullBand(v,vec2(0.195,0.123),vec2(0.041,-0.22),0.109,0.005));
  paint = mix(paint,c1,fillw(shade,0.08));
  float crest = bullBand(v,vec2(0.166,0.371),vec2(-0.175,0.4),0.074,0.004);
  crest = min(crest,bullBand(v,vec2(0.149,0.298),vec2(-0.125,0.155),0.048,0.005));
  crest = min(crest,bullBand(v,vec2(-0.323,0.231),vec2(-0.507,0.131),0.052,0.002));
  paint = mix(paint,c2,fillw(crest,0.07));
  paint = mix(paint,c1,fillw(min(skull,ear),0.08));
  paint = mix(paint,c0,fillw(muzzle,0.08));
  paint = mix(paint,c1,fillw(length(q-vec2(0.701,-0.112))-0.032,0.04));
  float eye = bullBand(q,vec2(0.437,0.085),vec2(0.554,0.028),0.036,0.012);
  paint = mix(paint,c2,fillw(min(eye,min(horn,farHorn)),0.052));
  return vec4(inked(paint,d*1.8),fillw(d,0.072));
}`,
});
