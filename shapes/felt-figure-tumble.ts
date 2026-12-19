import { defineShape } from '../core/define.ts';

export const feltFriend = defineShape({
  name: 'felt-friend',
  about: 'Stuffed wool animals with blanket stitching, contrasting paw pads and appliqué bibs.',
  params: { animal: 0, press: 0, turn: 0, stitch: 1, nap: 1 },
  glsl: `float ovalFelt(vec2 q, vec2 radius) {
  return (length(q / radius) - 1.0) * min(radius.x, radius.y);
}
float sewn(vec2 q, vec2 radius, float stitches) {
  vec2 v = q / radius;
  float a = atan(v.y, v.x + 0.00001);
  float dash = abs(fract(a * stitches / 6.2831853 + 0.5) - 0.5);
  return fillw(max(abs(length(v) - 1.0) * radius.y - 0.017, (dash - 0.30) * 0.15), 0.04);
}
vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(1.0 + 0.14 * p_press, 1.0 - 0.26 * p_press);
  float co = cos(p_turn), si = sin(p_turn);
  vec2 v = vec2(co*q.x + si*q.y, co*q.y - si*q.x);
  vec2 m = vec2(abs(v.x), v.y);
  float bunny = step(0.5,p_animal) * (1.0-step(1.5,p_animal));
  float cat = step(1.5,p_animal);
  vec2 ear = m - vec2(0.265 - 0.092*bunny,0.543 + 0.093*bunny);
  ear.x -= 0.24 * ear.y;
  vec2 earR = vec2(0.142 - 0.047*bunny, 0.15 + 0.145*bunny);
  float earD = mix(ovalFelt(ear,earR),max(abs(ear.x) + ear.y*0.54 - 0.103, -ear.y - 0.136),cat);
  vec2 face = v - vec2(0.0,0.302);
  vec2 torso = v - vec2(0.0,-0.234);
  vec2 paw = m - vec2(0.198,-0.551);
  vec2 arm = m - vec2(0.353,-0.16);
  vec2 sleeve = vec2(arm.x*0.82 + arm.y*0.572, arm.y*0.82 - arm.x*0.572);
  float head = ovalFelt(face,vec2(0.435,0.328));
  float belly = ovalFelt(torso,vec2(0.335,0.371));
  float hand = ovalFelt(sleeve,vec2(0.221,0.126));
  float foot = ovalFelt(paw,vec2(0.158,0.19));
  float d = min(min(earD, head),min(belly,min(hand,foot)));
  float fibre = hash21(floor(v*92.0 + SEED*17.0));
  float wool = vnoise(v*39.0 + vec2(SEED*9.0));
  d += (fibre - 0.5) * 0.021 * p_nap;
  vec3 thread = c2;
  vec3 cloth = c0;
  vec3 floss = c1;
  vec3 col = mix(cloth, floss, fillw(earD + 0.058,0.12));
  col = mix(col,cloth,fillw(min(hand,belly),0.2));
  float bib = ovalFelt(torso,vec2(0.207,0.241));
  col = mix(col,floss,fillw(bib,0.16));
  col = mix(col,thread,sewn(torso,vec2(0.173,0.203),floor(12.0*p_stitch)));
  col = mix(col,cloth * 0.84,fillw(foot,0.155));
  col = mix(col,floss,fillw(ovalFelt(paw,vec2(0.086,0.106)),0.09));
  col *= 1.0 - 0.36*fillw(head-0.036,0.18);
  col = mix(col,cloth*(0.80 + 0.2*smoothstep(-0.31,0.04,face.y)),fillw(head,0.25));
  col = mix(col,thread,sewn(face,vec2(0.381,0.275),floor(22.0*p_stitch)));
  vec2 snout = m - vec2(0.0,0.218);
  col = mix(col,thread,fillw(ovalFelt(snout,vec2(0.144,0.102)),0.10));
  vec2 eye = m - vec2(0.192,0.326);
  float mouth = abs(length(snout - vec2(0.041,0.0)) - 0.042) - 0.011;
  float nose = ovalFelt(snout-vec2(0.0,0.038),vec2(0.052,0.033));
  float details = min(min(length(eye)-0.049,nose),max(mouth,snout.y));
  col = mix(col,cloth*0.048,fillw(details,0.048));
  col = mix(col,thread,fillw(length(eye-vec2(-0.012,0.015))-0.013,0.023));
  col *= (0.62 + 0.38*smoothstep(0.0,0.09,-d)) * (1.0 + p_nap*(0.31*(fibre-0.5)+0.22*(wool-0.5)));
  return vec4(inked(col,d*1.7),fillw(d,0.2));
}`,
});

export const toyTable = defineShape({
  name: 'toy-table',
  about: 'Foreshortened craft table with a bevelled lip, short legs and whorls in the grain.',
  params: { grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x),uv.y);
  float leg = max(abs(q.x - 0.748 + 0.054*q.y) - 0.064 - 0.02*q.y,abs(q.y+0.535)-0.39);
  float board = max(q.x-0.951+0.126*max(0.0,q.y+0.26), abs(q.y-0.092)-0.403);
  float lip = max(q.x-0.951, abs(q.y+0.368)-0.105);
  float dist = min(board,min(leg,lip));
  float bend = sin(uv.x*7.3 + PLAY*5.0 + uv.y*4.0);
  float lines = (uv.y + 0.024*bend + 0.04*vnoise(uv*vec2(5.0,9.0))) * 54.0*p_grain;
  float grain = 0.5 + 0.5*sin(lines+sin(lines*0.4));
  vec3 col = c0*(0.28 + 0.17*step(q.x,0.748));
  col = mix(col,c0*0.55,fillw(lip,0.15));
  col = mix(col,mix(c0,c1,0.2 + 0.16*grain)*(0.63 + 0.17*grain),fillw(board,0.3));
  float seam = abs(fract((q.y+0.311)*3.72+0.5)-0.5);
  col *= 1.0 - 0.32 * fillw(seam-0.029,0.08)*fillw(board,0.3);
  col = mix(col,c2,0.69 * fillw(abs(q.y+0.306)-0.016,0.05));
  return vec4(inked(col,dist*2.1),fillw(dist,0.15));
}`,
});
