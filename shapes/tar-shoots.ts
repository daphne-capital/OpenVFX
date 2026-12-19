import { defineShape } from '../core/define.ts';

// A shallow slick seen edge-on, with broken reflections around its raised lip.
export const slick = defineShape({
  name: 'shoot-slick',
  about: 'A lobed pool with long streaks of reflected light on the meniscus.',
  params: { ripple: 0, tone: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float phase = PLAY * 6.28;
  float wave = sin(13.0*x + phase) + 0.47*sin(24.0*x - phase + p_ripple);
  float y = uv.y + 0.115*wave;
  float r = length(vec2(x*1.09, y*1.38)) - 0.052*sin(18.0*x + 3.0*y + phase);
  float d = r - 0.9;
  float shine = smoothstep(0.18,0.72,sin(11.0*x + 4.0*y + phase));
  float rim = fillw(abs(r-0.74)-0.058,0.26) * (0.28+0.58*shine);
  float streak = fillw(abs(y + 0.27 - 0.08*wave)-0.065,0.25) * smoothstep(0.05,0.74,cos(12.0*x - phase));
  float sheen = smoothstep(0.39,0.7,r) * (0.13+0.21*shine);
  vec3 base = mix(c0,c1,0.22+0.18*y) * p_tone * (0.74+0.55*r);
  vec3 col = mix(base,c2,max(sheen,max(rim,streak)*0.85));
  return vec4(inked(col,d),fillw(d,0.32));
}`,
});

export const pull = defineShape({
  name: 'shoot-pull',
  about: 'A bead of viscous liquid drawn to a neck, still joined to its base.',
  params: { tone: 0.1, tension: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp(0.53*(uv.y+0.94),0.0,1.0);
  float w = 0.21+0.69*pow(1.0-t,3.0) + 0.1*p_tension;
  float neck = max(abs(uv.x)-w,abs(uv.y+0.2)-0.69);
  float bead = length((uv-vec2(0.0,0.48))*vec2(1.0,0.85))-0.3;
  float d = min(bead,neck);
  float shine = max(fillw(abs(uv.x+0.6*w)-0.064,0.16)*(1.0-t), fillw(length(uv-vec2(-0.09,0.59))-0.105,0.15));
  return vec4(inked(mix(c0*p_tone,c1,shine*0.8),d),fillw(d,0.35));
}`,
});

export const pebble = defineShape({
  name: 'shoot-pebble',
  about: 'A staggered row of split stones rolling apart as the shoots emerge.',
  params: { shift: 0, row: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float grid = (uv.x*0.5+0.5)*9.0;
  float id = floor(grid);
  float h = hash21(vec2(id+PLAY,p_row+0.7));
  vec2 q = vec2((fract(grid)-0.5)*2.0, uv.y-0.21*(h-0.5));
  q.x -= (h-0.5)*p_shift*0.29;
  float a = (h-0.5)*(0.73+p_shift);
  q = cos(a)*q + sin(a)*vec2(-q.y,q.x);
  float d = max(max(abs(q.x+0.13*q.y)-0.74,abs(q.y-0.08*q.x)-0.62),
    max(abs(q.x+q.y*0.61)-0.86,abs(q.x-q.y*0.95)-0.87));
  d += 0.12*(0.6-h);
  d = max(d,max(abs(fract(grid)-0.5)*2.0-0.91,abs(uv.y)-0.88));
  vec3 col = mix(c0,c1,step(0.23,q.x+0.31*q.y));
  col = mix(col,c2,step(0.28,q.y-0.23*q.x));
  return vec4(inked(col*(0.76+0.24*h),d),fillw(d,0.22));
}`,
});
