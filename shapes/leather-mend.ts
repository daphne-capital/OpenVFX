import { defineShape } from '../core/define.ts';

export const hidePanel = defineShape({
  name: 'hide-panel',
  about: 'A grained patch with recessed saddle stitches and a rolled edge.',
  params: { grain: 22, stitches: 11 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  vec2 corner = q - vec2(0.62);
  float radius = p_stitches > 0.0 ? 0.22 : 0.05;
  float d = length(max(corner, 0.0)) + min(0.0, max(corner.x,corner.y)) - radius;
  if (p_stitches < 0.5) d = max(q.x,q.y) - 0.85;
  vec2 tex = uv * vec2(0.8,1.2) * p_grain + PLAY * 11.0;
  float pebble = vnoise(tex + 0.6 * vnoise(uv * 8.0));
  float crease = smoothstep(0.38,0.53,pebble) - smoothstep(0.53,0.59,pebble);
  vec3 paint = mix(c1,c0,0.28 + 0.44 * pebble + 0.13 * uv.y);
  paint = mix(paint,c2,0.32*smoothstep(0.33,0.85,pebble));
  paint *= 0.84 - 0.15 * crease;
  if (p_stitches > 0.5) {
    paint *= 1.0 - 0.39 * stroke(d + 0.05,0.032);
    paint = mix(paint,c2,0.8 * stroke(d + 0.17,0.034));
    float line = q.x > q.y ? uv.y : uv.x;
    float offset = (fract(line * p_stitches / 1.46 + 0.5) - 0.5) * 1.46 / p_stitches;
    float seam = length(vec2(max(abs(offset)-0.36/p_stitches,0.0), d + 0.11 + 0.24 * offset));
    paint *= 1.0 - 0.63 * fillw(seam - 0.032,0.05);
    paint = mix(paint,c2,fillw(seam - 0.017,0.03));
  }
  return vec4(inked(paint,d),fillw(d,0.09));
}`,
});

export const closingSplit = defineShape({
  name: 'closing-split',
  about: 'Forked cut with bevelled lips that meet behind a moving bead of light.',
  params: { gap: 0.1, bend: 0.14, reach: 0.36, front: 0, heat: 1 },
  glsl: `float tornEdge(float y) {
  float t = y * 7.5 + PLAY;
  float a = floor(t);
  float x = mix(hash21(vec2(a,PLAY)),hash21(vec2(a+1.0,PLAY)),fract(t));
  return (2.0*x-1.0) * p_bend;
}
vec4 shape(vec2 uv) {
  float openGap = smoothstep(-0.18,0.16,uv.y - p_front);
  float tip = 1.0 - smoothstep(0.34,0.67,abs(uv.y));
  float dx = abs(uv.x - tornEdge(uv.y));
  float width = mix(0.014,p_gap,openGap) * tip;
  float d = max(dx - width,abs(uv.y)-0.665);
  for (int i=0; i<4; i++) {
    float y = -0.39 + float(i)*0.22;
    float x = (uv.x-tornEdge(y))* (i==0 || i==2 ? 1.0 : -1.0);
    float t = clamp(x / p_reach,0.0,1.0);
    float path = y + 0.16*t + 0.045*(abs(fract(t*2.0)*2.0-1.0)-1.0);
    float branch = abs(uv.y - path) - (1.0-t)*p_gap*0.48*openGap;
    branch = max(branch,max(-x,x-p_reach*openGap));
    d = min(d,branch + 0.09*(1.0-openGap));
  }
  float bead = halo(abs(uv.y - p_front),0.29) * (1.0 - smoothstep(0.57,0.74,abs(uv.y)));
  float rim = stroke(d,0.024 + bead * 0.04);
  float fire = halo(max(d,0.0),0.06 + bead*0.17);
  vec3 paint = mix(c0*0.28,c1,clamp(rim + 0.5*bead,0.0,1.0));
  vec3 hot = max(c2,c1 * 1.6);
  paint = mix(paint,hot,clamp(bead*(0.8 + 0.6*rim)*p_heat,0.0,1.0));
  float alpha = max(fillw(d - 0.012,0.04),fire*bead*EDGE);
  return vec4(paint + c1 * bead * fire * 0.36,alpha);
}`,
});
