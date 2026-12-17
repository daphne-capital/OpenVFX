import { defineShape } from '../core/define.ts';

export const powderPrint = defineShape({
  name: 'powder-print',
  about: 'Paired splayed palms or a circle of dust, breaking apart at the edges of the deposit.',
  params: { gap: 0.43, tilt: 0.14, grain: 1, wear: 0, press: 1, circle: 0, scatter: 0 },
  glsl: `float pad(vec2 q, vec2 a, vec2 b, float r) {
  vec2 v = b - a;
  float t = clamp(dot(q-a, v) / dot(v,v), 0.0, 1.0);
  return length(q-a-v*t) - r*(1.0-0.15*t);
}
float palm(vec2 q) {
  float d = length((q-vec2(0.035,-0.09))*vec2(1.0,0.86)) - 0.229;
  d = min(d, length((q-vec2(-0.052,-0.236))*vec2(1.0,0.91))-0.144);
  d = min(d, length((q-vec2(0.112,-0.248))*vec2(1.0,0.88))-0.131);
  d = min(d, pad(q,vec2(-0.10,-0.20),vec2(-0.305,0.052),0.086));
  d = min(d, pad(q,vec2(-0.116,0.104),vec2(-0.192,0.477),0.062));
  d = min(d, pad(q,vec2(-0.003,0.126),vec2(-0.012,0.554),0.063));
  d = min(d, pad(q,vec2(0.117,0.116),vec2(0.165,0.49),0.058));
  d = min(d, pad(q,vec2(0.222,0.065),vec2(0.321,0.33),0.049));
  // Two creases and the hollow between the balls of the hand collect less powder.
  float crease = abs(q.y + 0.03 + q.x*(0.19+q.x)) - 0.009;
  float life = abs(length(q-vec2(-0.25,-0.26))-0.262)-0.01;
  d = max(d, -min(crease,life));
  return max(d,0.058-length((q-vec2(0.071,-0.151))*vec2(1.1,1.42)));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x)-p_gap,uv.y+0.102+sign(uv.x)*0.058);
  q = rot2(-p_tilt) * q;
  float d = p_circle > 0.5 ? abs(length(uv)-0.644)-0.072 : palm(q);
  vec2 pos = uv + PLAY*2.0;
  float grit = hash21(floor(pos*(112.0/p_grain)));
  float clump = vnoise(pos*18.0);
  float fleck = vnoise(pos*49.0);
  float fade = p_wear + 0.12*uv.y*p_wear;
  float edge = d + (clump-0.5)*0.048 + (fleck-0.5)*0.024;
  float density = (0.60*grit + 0.4*fleck + 0.24*(clump-0.5))*p_press;
  float dist = max(edge, (fade - density)*0.055);
  if (p_scatter > 0.5) {
    dist = max(edge-0.082,(0.79+max(edge,0.0)*2.2+fade-density)*0.17);
  }
  vec3 dust = mix(c1,c0,smoothstep(0.21,0.55,fleck));
  dust = mix(dust,c2,smoothstep(0.57,0.86,grit));
  float opacity = EDGE > 0.2 ? 1.0-smoothstep(0.22,1.05,fade) : 1.0;
  return vec4(inked(dust, dist*12.0), fillw(dist,0.025)*opacity);
}`,
});
