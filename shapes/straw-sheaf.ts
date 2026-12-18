import { defineShape } from '../core/index.ts';

// The soil line stays horizontal while the sheaf turns behind it.
export const strawSheaf = defineShape({
  name: 'straw-sheaf',
  about: 'A splayed sheaf with jointed stalks, paired grains and a double wrap of twine.',
  params: { height: 1, fan: 1, turn: 0, sink: 0, travel: 0, lift: 0 },
  glsl: `float strawLine(vec2 q, vec2 a, vec2 b) {
  vec2 ab = b-a;
  return length(q-a-ab*clamp(dot(q-a,ab)/dot(ab,ab),0.0,1.0));
}
vec4 shape(vec2 uv) {
  vec2 pos = uv * 1.85;
  vec2 q = pos - vec2(p_travel, p_height * (0.56 - p_sink) + p_lift);
  float angle = p_turn + (PLAY-0.5)*0.24;
  float sn = sin(angle), cs = cos(angle);
  q = vec2(cs*q.x + sn*q.y, cs*q.y - sn*q.x) / p_height;
  float d = 4.0;
  vec3 col = c0;
  for(int i=0;i<7;i++) {
    float j = float(i)-3.0;
    float f = j/3.0;
    float odd = mod(float(i),2.0);
    float h = 0.60-0.16*abs(f)+0.08*odd;
    vec2 foot = vec2(f*0.31*p_fan,-0.55+0.075*odd);
    vec2 knot = vec2(f*0.135,-0.09);
    vec2 tip = vec2(f*0.48*p_fan,h);
    vec2 axis = normalize(tip-knot);
    vec2 side = vec2(axis.y,-axis.x);
    vec2 g = vec2(dot(q-tip,side),dot(q-tip,axis));
    float stem = min(strawLine(q,foot,knot)-0.036,strawLine(q,knot,tip)-0.032);
    float leaf = strawLine(g,vec2(0.0,-0.33),vec2(0.085*(2.0*odd-1.0),-0.18))-0.018;
    float seed = strawLine(g,vec2(0.0,-0.065),vec2(0.0,0.036))-0.033;
    vec2 pair = vec2(abs(g.x),g.y);
    seed = min(seed,strawLine(pair,vec2(0.012,-0.122),vec2(0.058,-0.061))-0.027);
    seed = min(seed,strawLine(pair,vec2(0.012,-0.205),vec2(0.063,-0.145))-0.027);
    float blade = min(min(stem,leaf),seed);
    if (blade < d) {
      d = blade;
      col = mix(mix(c1,c0,0.35+0.6*odd),mix(c0,c2,0.42+0.42*odd),step(seed,min(stem,leaf)));
    }
  }
  float twine = min(strawLine(q,vec2(-0.174,-0.15),vec2(0.174,-0.116)),strawLine(q,vec2(-0.174,-0.07),vec2(0.174,-0.036)))-0.037;
  twine = min(twine,length(q-vec2(0.075,-0.09))-0.062);
  if(twine < 0.0) col = c1;
  d = min(d,twine);
  d = max(d*p_height,-pos.y)/1.85;
  return vec4(inked(col,d*4.0),fillw(d,0.055));
}`,
});
