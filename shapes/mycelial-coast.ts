import { defineShape } from '../core/define.ts';

// A relief map with two inland seas cut into the shore and small offshore islands.
export const mycelialCoast = defineShape({
  name: 'mycelial-coast',
  about: 'Stepped uplands and a ragged continental shelf revealed from the west.',
  params: { coast: 0.1, seed: 1, opening: 1, retreat: 0 },
  glsl: `float hill(vec2 q, vec2 centre, vec2 axes) {
  return (length((q-centre)/axes)-1.0)*min(axes.x,axes.y);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float d = hill(q,vec2(-0.48,0.08),vec2(0.40,0.54));
  d = min(d,hill(q,vec2(-0.26,-0.29),vec2(0.25,0.49)));
  d = min(d,hill(q,vec2(0.04,0.01),vec2(0.55,0.41)));
  d = min(d,hill(q,vec2(0.35,0.28),vec2(0.37,0.47)));
  d = min(d,hill(q,vec2(0.57,0.11),vec2(0.31,0.42)));
  d = min(d,hill(q,vec2(0.38,-0.24),vec2(0.18,0.31)));
  d = max(d,-hill(q,vec2(-0.27,0.60),vec2(0.16,0.30)));
  d = max(d,-hill(q,vec2(0.08,-0.48),vec2(0.15,0.25)));
  d = min(d,hill(q,vec2(0.71,-0.45),vec2(0.068,0.12)));
  d = min(d,hill(q,vec2(-0.68,-0.54),vec2(0.105,0.07)));
  d = min(d,hill(q,vec2(-0.12,0.60),vec2(0.07,0.055)));
  vec2 g = q*8.0+vec2(p_seed,4.2);
  float ridge = vnoise(g)-0.5;
  float grit = vnoise(g*3.5)-0.5;
  d += p_coast*(ridge+0.48*grit+0.2*(vnoise(g*8.0)-0.5));
  float h = -d+0.10*ridge+0.035*grit;
  float terrace = smoothstep(0.055,0.064,h)+smoothstep(0.15,0.16,h)+smoothstep(0.24,0.25,h);
  vec3 land = mix(c0,c1,0.10*terrace)*(0.26+0.105*terrace);
  land = mix(land,c2,0.64*(1.0-smoothstep(0.025,0.052,-d)));
  d = max(d, q.x+1.12-2.24*p_opening+0.15*ridge);
  d = max(d, 2.24*p_retreat-1.12-q.x+0.16*grit);
  return vec4(inked(land,d*3.0),fillw(d,0.07));
}`,
});
