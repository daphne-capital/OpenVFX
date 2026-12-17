import { defineShape } from '../core/define.ts';

export const halite = defineShape({
  name: 'halite',
  about: 'Three cleavage planes with square inclusions and a backlit rim, or a front-facing pane.',
  params: { light: 1, pitch: 0.36, grain: 8, pane: 0, salt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float h = p_pitch;
  float top = 0.49 - h + h*x/0.8;
  float bottom = -0.49 - h + h*x/0.8;
  float d = max(x-0.8, max(bottom-uv.y, uv.y-0.49-h+h*x/0.8));
  vec2 face = vec2(x/0.8, (uv.y-bottom)/0.98);
  float split = uv.y-top;
  vec3 col = mix(c0, c1, smoothstep(-0.014, 0.014, uv.x));
  if (split > 0.0) {
    float v = (uv.y-0.49)/h;
    face = vec2(v+uv.x/0.8, v-uv.x/0.8)*0.5+0.5;
    col = mix(c2, c0, 0.34);
  }
  float seam = min(abs(split), max(x, split));
  float rim = min(seam, -d);
  float leak = exp(-3.6*dot(uv,uv));
  if (p_pane > 0.5) {
    d = max(x-0.63, abs(uv.y)-0.87);
    rim = min(-d, min(x, abs(uv.y-0.18)));
    vec3 glass = mix(c1, c0, smoothstep(-0.8, 0.9, uv.y));
    col = mix(glass, c2, p_light*0.83)*(0.14+0.86*p_light);
    col = mix(c1*0.27, col, smoothstep(0.045,0.055,rim));
    return vec4(inked(col, d), fillw(d, 0.25));
  }
  vec2 cell = face*p_grain+vec2(p_salt,PLAY)*6.0;
  float speck = hash21(floor(cell));
  vec2 centre = abs(fract(cell)-0.5);
  float fleck = 1.0-smoothstep(0.18,0.27,max(centre.x,centre.y));
  float stratum = hash21(vec2(floor(cell.y*1.8),p_salt));
  col *= (0.61 + 0.24*speck + 0.15*stratum)*(0.58+0.42*p_light);
  col = mix(col,c2,(0.09+0.38*p_light)*leak);
  col = mix(col,c2,0.38*fleck*step(0.81,speck));
  col = mix(col,c2,(0.32+p_light*0.57)*(1.0-smoothstep(0.01,0.04,rim)));
  return vec4(inked(col, d),fillw(d,0.23));
}`,
});

export const saltFire = defineShape({
  name: 'salt-fire',
  about: 'A bright ember diffused through mineral grains.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = EDGE > 0.2 ? length(uv) : max(abs(uv.y)+0.44*abs(uv.x),1.06*abs(uv.x));
  float scatter = vnoise(uv*9.0+PLAY);
  float d = r - 0.22 - 0.1*scatter;
  float a = EDGE > 0.2 ? 1.0-smoothstep(0.13,0.94,r) : fillw(d-0.22,0.2);
  vec3 lit = mix(c0,c1,1.0-smoothstep(0.08,0.46,r));
  if (EDGE < 0.2) lit = mix(c0,c1,fillw(d,0.1));
  return vec4(lit, a*p_power);
}`,
});

export const saltGleam = defineShape({
  name: 'salt-gleam',
  about: 'Four fine rays reflected at a crystal corner.',
  params: { pinch: 0.46 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = sqrt(abs(uv)*vec2(1.42,1.0));
  float d = q.x+q.y-p_pinch;
  return vec4(mix(c0,c1,fillw(d+0.18,0.1)),fillw(d,0.2));
}`,
});
