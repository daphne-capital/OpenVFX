import { defineShape } from '../core/define.ts';

export const paperCrane = defineShape({
  name: 'origami-lamp-crane',
  about: 'A folded crane with a bent bill, two hinged wings and a long pointed tail.',
  params: { yaw: 1, bank: 0, beat: 0 },
  glsl: `
float crease(vec2 a, vec2 b, vec2 q) {
  vec2 e = b - a;
  return dot(vec2(-e.y, e.x), q - a) / max(length(e), 0.001);
}
float panel(vec2 q, vec2 a, vec2 b, vec2 c) {
  float altitude = crease(a, b, c);
  if (abs(altitude) < 0.001) return 1.0;
  float side = altitude < 0.0 ? 1.0 : -1.0;
  return max(side * crease(a,b,q), max(side * crease(b,c,q), side * crease(c,a,q)));
}
vec4 shape(vec2 uv) {
  float x = p_yaw;
  float z = p_bank;
  vec2 q = uv + vec2(0.0, 0.14);
  // The shoulder folds open across the viewer as the neck foreshortens.
  float front = 1.0 - abs(x);
  vec2 rump = vec2(-0.39*x - 0.19*front, -0.02 + 0.19*front);
  vec2 keel = vec2(0.02*x, -0.27);
  vec2 chest = vec2(0.38*x + 0.19*front, 0.03 - 0.13*front);
  vec2 hinge = vec2(-0.05*x, 0.105);
  vec2 tail = vec2(-0.94*x, 0.29);
  vec2 head = vec2(0.60*x, 0.61);
  vec2 bill = vec2(0.94*x, 0.33);
  vec2 farTip = vec2(0.1*x + 0.81*z, 0.77 - 0.15*p_beat);
  vec2 tip = vec2(-0.46*x - 0.73*z, 0.52 + 0.37*p_beat);
  float farWing = panel(q, rump, farTip, chest);
  float train = panel(q, tail, keel, hinge);
  vec2 nape = vec2(0.39*x,0.46);
  float throat = min(panel(q, vec2(0.02*x,-0.14), chest, head),
                     panel(q, vec2(0.02*x,-0.14), head, nape));
  float beak = panel(q, head, nape, bill);
  float breast = panel(q, rump, keel, chest);
  float wing = panel(q, rump, tip, chest);
  float pleat = panel(q, rump, tip, vec2(-0.12*x,0.0));
  float d = min(min(train, farWing), min(min(throat, beak), min(breast, wing)));
  vec3 paper = mix(c1,c0,0.45);
  paper = mix(paper, c0, fillw(train, 0.15));
  paper = mix(paper, c2, fillw(min(throat,beak), 0.12));
  paper = mix(paper, c0, fillw(breast, 0.22));
  paper = mix(paper, c2, fillw(wing, 0.3));
  paper = mix(paper, mix(c0,c1,0.24), fillw(pleat, 0.2));
  return vec4(inked(paper, d*1.65), fillw(d,0.22));
}`,
});

export const readingLamp = defineShape({
  name: 'origami-lamp-shade',
  about: 'A pleated flared shade over a lit bulb and a turned pedestal with a wide foot.',
  params: { width: 1, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float width = (0.565 - 0.34*y) * p_width;
  float shade = max(x-width, max(0.015 - y - 0.045*x*x, y-0.6+0.15*x*x));
  float bulb = length(uv - vec2(0.0,0.02)) - 0.164;
  float stem = max(x-0.057, abs(y+0.35)-0.4);
  float neck = length(uv - vec2(0.0,-0.24)) - 0.105;
  float foot = max(x-0.385, max(-0.87-y, y+0.6+0.48*x));
  float finial = length(uv - vec2(0.0,0.63)) - 0.066;
  float metal = min(min(stem,neck),min(foot,finial));
  vec3 color = mix(c1,c0,0.4*fillw(abs(uv.x+0.03)-0.017,0.07));
  color = mix(color, c0, fillw(abs(y+0.79)-0.022,0.1));
  color = mix(color, c2, fillw(bulb,0.2));
  float pleat = abs(fract(2.5*uv.x/max(width,0.1)+0.5)-0.5);
  vec3 cloth = mix(c0,c2,clamp((0.74 - y - 0.62*x - 0.58*pleat)*p_heat,0.0,1.0));
  cloth = mix(cloth,c1,0.32*smoothstep(0.31,0.49,pleat));
  float hem = min(y-0.015+0.045*x*x, 0.6-y-0.15*x*x);
  cloth = mix(cloth,c1,fillw(hem-0.045,0.12));
  color = mix(color,cloth,fillw(shade,0.35));
  float d = min(shade,min(bulb,metal));
  return vec4(inked(color,d*1.5), fillw(d,0.24));
}`,
});

export const lampShine = defineShape({
  name: 'origami-lamp-shine',
  about: 'A warm pool of light with short radial slivers in flat styles.',
  params: { flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y,uv.x+0.00001);
  float spokes = abs(sin(a*8.0));
  float ray = max(spokes*0.105-0.021, abs(r-0.62)-0.095-0.049*cos(a*8.0));
  float soft = pow(max(0.0,1.0-r),2.1);
  return vec4(mix(c0,c1,soft), mix(soft,fillw(ray,0.1),p_flat));
}`,
});
