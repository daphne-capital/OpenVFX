import { defineShape } from '../core/define.ts';

// Dorsal view, facing right. The spine curls into the turn, with the beat
// strongest at the two tips of the caudal fin and zero at the nose.
export const nestFish = defineShape({
  name: 'nest-fish',
  about: 'A striped fish seen from above with paired paddling fins and a forked tail.',
  params: { beat: 0, curl: 0.3, paddle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float trail = smoothstep(-0.15, 0.92, -x);
  float y = uv.y - p_curl*x*x - trail*p_beat;
  float h = abs(y);
  float girth = 0.32 + 0.21*(x-0.12);
  float body = (length(vec2((x-0.12)/0.68, y/max(girth,0.1)))-1.0)*0.32;
  float fork = max(max(x+0.39,0.82*(x+0.45)+h-0.095),max(-0.68-x-0.82*h,-x-0.94+0.38*h*h));
  float fin = (length(vec2((x-0.17+0.72*h+p_paddle*h)/0.145,(h-0.345)/0.195))-1.0)*0.15;
  float d = min(body,min(fork,fin));
  vec3 fins = mix(c1,c0,smoothstep(0.25,0.51,h+0.28*trail));
  fins = mix(fins,c2,0.68*smoothstep(0.43,0.48,h+0.19*trail));
  float bands = abs(x-0.05-1.25*y*y);
  vec3 scales = mix(c0,c1,0.64*smoothstep(0.1,0.32,h));
  scales = mix(scales,c2,0.92*fillw(min(bands-0.075,abs(bands-0.245)-0.047),0.08));
  float eye = length(vec2(x-0.535,h-0.185));
  scales = mix(scales,c2,fillw(eye-0.097,0.09));
  scales = mix(scales,c1*0.18,fillw(eye-0.061,0.06));
  scales = mix(scales,c2,fillw(length(vec2(x-0.555,h-0.2))-0.02,0.02));
  vec3 paint = mix(fins,scales,fillw(body,0.18));
  return vec4(inked(paint,d),fillw(d,0.4));
}`,
});

export const nestStone = defineShape({
  name: 'nest-stone',
  about: 'A waterworn pebble with a chipped shoulder, shaded bevel and pale facet.',
  params: { slant: 0, depth: 0.75 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x + p_slant*uv.y,uv.y/p_depth);
  float d = max(length(q)-0.84,max(dot(q,vec2(0.6,0.8))-0.71,-q.x+0.3*q.y-0.79));
  float lip = length(q-vec2(-0.08,0.18))-0.77;
  vec3 stone = mix(c1,c0,fillw(lip,0.5));
  float chip = length((q-vec2(-0.24,0.4))*vec2(0.78,1.45))-0.24;
  stone = mix(stone,c2,0.88*fillw(chip,0.23));
  return vec4(inked(stone,d*0.69),fill(d));
}`,
});
