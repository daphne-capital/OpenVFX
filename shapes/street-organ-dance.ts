import { defineShape } from '../core/define.ts';

// The pool of lamplight reveals a broken border of fan-laid paving stones.
export const organPool = defineShape({
  name: 'organ-pool', about: 'An oval of light with a scalloped cobble border and an inner lane for dancing feet.',
  params: { lane: 0.68, aspect: 1, pulse: 0, offset: 0, border: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + p_offset;
  float facet = abs(fract(a * 5.729578 + 0.5) - 0.5);
  float edge = r - 0.936 + 0.06 * facet * facet;
  float stone = max(abs(r - 0.867) - 0.052, (facet - 0.41) * 0.15);
  float track = abs(length(uv * vec2(1.0,p_aspect)) - p_lane) - 0.012;
  vec3 light = mix(c2, c0, smoothstep(0.06, 0.84, r) * 0.84 + 0.08 * p_pulse);
  light = mix(light, c1, 0.55 * smoothstep(0.66, 0.93, r));
  light = mix(light, c1 * 0.29, 0.67 * smoothstep(0.785,0.828,r));
  if (p_border > 0.5) {
    vec3 rock = mix(c0,c2,0.25+0.16*cos(12.0*a));
    return vec4(inked(rock,stone*3.0),fillw(stone,0.035));
  }
  light = mix(light, c1 * 0.36, 0.34 * fillw(track, 0.018));
  float rim = smoothstep(0.78, 0.943, r);
  return vec4(inked(light * p_power * (0.94 - 0.45 * rim), edge * 2.8), fillw(edge, 0.45));
}`,
});

export const barrelOrgan = defineShape({
  name: 'barrel-organ', about: 'A pair of wheels, a painted barrel chest, brass pipes and a moving crank.',
  params: { turn: 0, swell: 0 },
  glsl: `float chestBox(vec2 q, vec2 b) {
  vec2 d = abs(q) - b;
  return min(max(d.x, d.y), 0.0) + length(max(d, vec2(0.0)));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float wheel = length(q - vec2(0.405,-0.559));
  float body = chestBox(uv + vec2(0.0,0.19), vec2(0.61,0.29)) - 0.035;
  float rail = chestBox(vec2(uv.x, abs(uv.y+0.19)-0.29), vec2(0.697,0.047)) - 0.013;
  float col = floor(q.x / 0.166 + 0.5);
  float top = 0.76 - col * 0.12 + 0.055 * p_swell;
  vec2 pipePos = vec2(q.x - col * 0.166, q.y);
  float tube = max(chestBox(pipePos - vec2(0.0, top*0.5), vec2(0.067,top*0.5)), q.x-0.57);
  float lip = abs(pipePos.y - top + 0.09) - 0.028;
  vec2 pin = vec2(0.81,-0.18 + 0.19 * sin(p_turn));
  float handle = min(chestBox(uv-vec2(0.72,-0.18),vec2(0.1,0.036)),
    chestBox(uv - vec2(0.81, (pin.y-0.18)*0.5), vec2(0.03,abs(pin.y+0.18)*0.5)));
  handle = min(handle, length(uv-pin)-0.076);
  float d = min(min(body, rail),min(min(tube, wheel-0.157),handle));
  vec3 wood = c0 * 0.22;
  vec3 paint = mix(wood, c1, fillw(wheel - 0.097,0.1));
  paint = mix(paint, wood, fillw(wheel - 0.045,0.05));
  vec3 brass = mix(wood, c1, 0.32 + 0.24*cos(39.0*pipePos.x + 0.65));
  paint = mix(paint, brass, fillw(tube,0.09));
  paint = mix(paint, c2, fillw(max(tube,lip),0.04));
  paint = mix(paint, wood, fillw(min(body,handle),0.12));
  float panel = abs(chestBox(uv + vec2(0.0,0.19),vec2(0.54,0.163))) - 0.023;
  float flower = abs(length(uv+vec2(0.0,0.19))-0.08) - 0.038;
  paint = mix(paint,c2,fillw(min(panel,rail),0.06));
  paint = mix(paint,c1,fillw(min(flower,length(uv-pin)-0.064),0.1));
  return vec4(inked(paint, d*2.1),fillw(d,0.12));
}`,
});

export const dancingShade = defineShape({
  name: 'organ-dancing-shade', about: 'A hinged shadow cutout in a swinging skirt or top hat, with a lifted heel and waving hands.',
  params: { beat: 0, lift: 0.3, skirt: 0, reach: 1, lean: 0, facing: 1 },
  glsl: `float shadeLimb(vec2 p, vec2 a, vec2 b, float w) {
  vec2 v = b - a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0))-w;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * p_facing, uv.y);
  p.x -= p_lean * (p.y + 0.35);
  float s = sin(p_beat);
  float c = cos(p_beat);
  float hop = p_lift * s*s * 0.22;
  p.y -= hop;
  float head = length(p - vec2(0.035,0.446)) - 0.159;
  float neck = shadeLimb(p,vec2(0.0,0.21),vec2(0.03,0.4),0.065);
  float chest = shadeLimb(p,vec2(0.0,0.17),vec2(0.0,-0.125),0.13 + 0.07*p.y);
  float d = min(min(head,neck),chest);
  if (p_skirt > 0.5) {
    float hem = p.y + 0.36 + p.x * s * 0.29 - 0.53*p.x*p.x;
    d = min(d,max(max(-hem,p.y+0.055),abs(p.x)-0.072+p.y*0.83));
    d = min(d,length(p - vec2(-0.095,0.582))-0.091);
  } else {
    d = min(d,shadeLimb(p,vec2(-0.175,0.53),vec2(0.244,0.56),0.035));
    d = min(d,max(abs(p.x-0.03)-0.125,abs(p.y-0.602)-0.095));
  }
  for(int i=0; i<2; i++) {
    float h = float(i)*2.0-1.0;
    float kick = max(0.0,h*s) * p_lift;
    vec2 knee = vec2(h*(0.155+kick*0.37), -0.414+kick*0.52);
    vec2 ankle = vec2(h*(0.24+kick*0.72+0.09*c),-0.713+kick*0.97);
    d = min(d,shadeLimb(p,vec2(h*0.064,-0.129),knee,0.086));
    d = min(d,shadeLimb(p,knee,ankle,0.071));
    d = min(d,shadeLimb(p,ankle,ankle+vec2(0.115*h,-0.026),0.062));
    vec2 elbow = vec2(h*0.365,0.16+0.19*c*h*p_reach);
    vec2 hand = elbow + vec2(h*(0.21-0.075*c*h),p_reach*(0.16+0.20*c*h));
    d = min(d,shadeLimb(p,vec2(h*0.08,0.191),elbow,0.072));
    d = min(d,shadeLimb(p,elbow,hand,0.063));
    d = min(d,length(p-hand)-0.074);
  }
  vec3 shade = mix(c0,c1,0.2+0.17*p.y)*0.16;
  vec3 fringe = mix(c1,c2,smoothstep(-0.6,0.6,p.y));
  shade = mix(shade,fringe,0.46*smoothstep(-0.046,0.018,d));
  return vec4(inked(shade,d*2.5),fillw(d,0.12));
}`,
});
