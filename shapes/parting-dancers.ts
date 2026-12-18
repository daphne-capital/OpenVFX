import { defineShape } from '../core/index.ts';

// A mirrored pair shares one drawing and one beat. Local y is up, x points out of the aisle.
export const partingDancers = defineShape({
  name: 'parting-dancers',
  about: 'Two dancers in flared dresses, stepping out with a high curved arm and a trailing toe.',
  params: { lane: 0.4, row: 0, height: 0.3, step: 0, reach: 1, flare: 1, lean: 0 },
  glsl: `
float dancerLimb(vec2 q, vec2 a, vec2 b, float base, float tip) {
  vec2 v = b-a;
  float t = clamp(dot(q-a,v)/max(dot(v,v),0.0001),0.0,1.0);
  return length(q-a-v*t)-mix(base,tip,t);
}
vec4 shape(vec2 uv) {
  if (p_height < 0.001) return vec4(c0,0.0);
  float h = p_height;
  vec2 q = (vec2(abs(uv.x),uv.y)-vec2(p_lane,p_row))/h;
  if (abs(q.x)>1.15 || abs(q.y)>1.2) return vec4(c0,0.0);
  float beat = p_step;
  float tilt = p_lean + 0.19*(PLAY-0.5);
  float line = max(0.068,0.52*PIXEL/h);
  vec2 hip = vec2(0.0,-0.065);
  vec2 chest = vec2(tilt,0.355);
  vec2 face = chest+vec2(tilt*0.35+0.026,0.277);
  float head = length((q-face)*vec2(1.04,0.92))-0.145;
  float bun = length(q-face-vec2(-0.108,0.114))-0.091;
  float neck = dancerLimb(q,chest,face,0.071,0.053);
  float body = dancerLimb(q,hip,chest,0.105,0.155);
  vec2 elbow = chest+vec2(0.34,0.03+0.23*beat)*p_reach;
  vec2 hand = elbow+vec2(0.245-0.31*beat,0.06+0.265*beat)*p_reach;
  vec2 back = chest+vec2(-0.32,-0.21+0.245*beat)*p_reach;
  vec2 wrist = back+vec2(-0.32,0.09-0.2*beat)*p_reach;
  float arms = min(dancerLimb(q,chest,elbow,line*1.42,line),dancerLimb(q,elbow,hand,line,line*0.67));
  arms = min(arms,min(dancerLimb(q,chest,back,line*1.42,line),dancerLimb(q,back,wrist,line,line*0.67)));
  float hands = min(length(q-hand),length(q-wrist))-line;
  vec2 knee = vec2(0.1+0.155*beat,-0.45);
  vec2 ankle = vec2(0.105+0.08*beat,-0.86);
  vec2 toe = ankle+vec2(0.145,-0.048);
  vec2 lifted = vec2(-0.14-0.475*beat,-0.84+0.41*beat);
  float legs = min(dancerLimb(q,hip,knee,line*1.6,line),dancerLimb(q,knee,ankle,line*1.1,line*0.66));
  legs = min(legs,dancerLimb(q,ankle,toe,line*0.82,line*0.45));
  legs = min(legs,dancerLimb(q,hip,lifted,line*1.65,line*0.7));
  legs = min(legs,dancerLimb(q,lifted,lifted-vec2(0.108,0.065),line*0.79,line*0.43));
  vec2 skirt = q-hip;
  skirt.y -= 0.16*skirt.x*tilt-0.28*beat*skirt.x;
  float hem = length(skirt*vec2(0.7,1.0))-0.34*p_flare;
  float dress = max(hem,(abs(skirt.x)+1.08*skirt.y-0.11)*0.67);
  float bodice = min(body,dress);
  float skin = min(min(min(arms,legs),hands),min(head,neck));
  float d = min(min(skin,bodice),bun);
  vec3 col = mix(c1,c0,smoothstep(-0.34,0.04,skirt.y+skirt.x*0.34));
  if (skin<0.0 && bodice>0.0) col = c2;
  if (bun<0.0 && head>0.0) col = c0;
  if (dress<0.0 && hem>-0.048) col = c0;
  if (abs(skirt.y-0.033)<0.036 && bodice<0.0) col = c2;
  return vec4(inked(col,d*1.55),fillw(d*h,0.12*h));
}`,
});
