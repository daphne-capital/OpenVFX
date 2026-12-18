import { defineShape } from '../core/define.ts';

export const wellMouth = defineShape({
  name: 'well-mouth',
  about: 'Foreshortened stone coping, staggered courses inside the shaft and rippled water below.',
  params: { stones: 14, lip: 0.18, depth: 0.36, ripple: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(0.95, 0.86);
  float r = length(q);
  float inner = 1.0 - p_lip;
  float wall = sqrt(max(0.0, inner * inner - q.x*q.x));
  float fall = wall - q.y;
  float tier = fall * 4.6;
  float along = asin(clamp(q.x / inner, -1.0, 1.0)) / 6.2831853;
  float a = atan(q.y, q.x + 0.00001) / 6.2831853;
  bool rim = r >= inner;
  float block = rim ? a*p_stones + 0.31 : along*p_stones + 0.5*mod(floor(tier), 2.0);
  float id = floor(block);
  float edge = abs(fract(block) - 0.5);
  float band = rim ? (1.0-r)/p_lip : fract(tier);
  float joint = min((0.5-edge)*5.0/p_stones, min(band, 1.0-band)*0.2);
  float n = 0.5 + 0.5*sin(id*41.1 + (rim ? 0.0 : floor(tier)*19.9));
  vec3 stone = mix(c0, c2, 0.18 + n*0.44);
  stone = mix(stone, c1, 0.16 + 0.15*q.x);
  stone *= rim ? 0.96 - 0.12*q.x : 0.74 - 0.32*clamp(fall/p_depth,0.0,1.0);
  stone = mix(stone, c0, 0.43 * fillw(band - 0.14, 0.15));
  stone *= 1.0 - 0.72*fillw(joint - 0.011, 0.08);
  float d = r-0.986 + 0.015*pow(2.0*edge, 6.0);
  if (!rim && fall > p_depth) {
    float wave = q.y + 0.021*sin(q.x*13.0+p_ripple) + 0.013*sin(23.0*q.x-p_ripple);
    float streak = sin(41.0*wave)*0.5 + 0.5;
    float glint = smoothstep(0.88,0.99,streak)*smoothstep(0.38,0.88,sin(q.x*9.0+wave*15.0));
    stone = mix(c1, c0, 0.36 + 0.12*streak) * (0.74 + 0.17*q.y);
    stone = mix(stone, c2, 0.48*glint);
    stone *= 0.58 + 0.42*smoothstep(0.0,0.13,fall-p_depth);
  }
  return vec4(inked(stone, d*2.1), fillw(d, 0.28));
}`,
});

export const wellLine = defineShape({
  name: 'well-line',
  about: 'Twisted rope with a whipped binding and spliced eye, or the same outline projected across the well.',
  params: { swing: 0, bow: 0, cast: 0, shift: 0, width: 0.055, length: 1.24, turns: 12, shade: 1, ripple: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = 0.91 - uv.y - 0.16*p_shift;
  float t = clamp(y / p_length, 0.0, 1.25);
  float x = uv.x - t*p_swing - p_bow*sin(t*3.141593);
  x -= p_shift*(0.57 + 0.48*t);
  x += p_cast*0.012*smoothstep(0.38, 0.71, t)*sin(uv.y*41.0 + p_ripple);
  float w = p_width*(1.0 + 0.25*p_cast);
  float twist = fract(y*p_turns/p_length + 0.32*x/w);
  float ridge = smoothstep(0.0,0.19,twist) * (1.0-smoothstep(0.68,1.0,twist));
  float shaft = max(abs(x)-w*(0.91 + 0.09*ridge), max(-y,y-p_length));
  float h = y-p_length;
  float eye = abs(length(vec2(x, (h-0.131)*0.75))-0.097)-w*(0.61 + 0.14*p_cast);
  float tie = max(abs(x)-w*1.53, abs(h+0.013)-0.078);
  float d = min(min(eye, tie), shaft);
  vec3 col = mix(c1, c0, 0.15 + 0.85*ridge);
  col = mix(col, c2, 0.72*smoothstep(-0.3,0.8,x/w));
  if (eye < shaft) col = mix(c0,c2,0.5 + 0.48*sin(x*20.0));
  if (tie < 0.0) col = mix(c2,c1,0.7*smoothstep(0.41,0.5,abs(fract(h*19.0)-0.5)));
  if (p_cast > 0.5) {
    col = mix(mix(c1,c0,0.24),c2,0.19)*p_shade;
    float rim = length(uv / vec2(0.95, 0.86)) - 0.97;
    return vec4(col, fillw(max(d, rim), 0.23));
  }
  return vec4(inked(col, d*3.8), fillw(d, 0.12));
}`,
});
