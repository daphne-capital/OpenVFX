import { defineShape } from '../core/index.ts';

// Contact pressure tapers between the pads and along the two major palm folds.
export const palmContact = defineShape({
  name: 'palm-contact',
  about: 'A splayed handprint with broken pressure ridges that recede into the pads.',
  params: { reach: 1, fan: 1, pressure: 1, grain: 1, loss: 0, band: 0, aura: 0.1 },
  glsl: `float pad(vec2 q, vec2 a, vec2 b, float r, float taper) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v, v), 0., 1.);
  return length(q - a - t * v) - r * (1. - t * taper);
}
float digit(vec2 q, vec2 root, vec2 delta, float width) {
  vec2 v = delta * vec2(p_fan, p_reach);
  vec2 a = q - root;
  float t = clamp(dot(a, v) / dot(v, v), 0., 1.);
  float notch = smoothstep(.045, .0 + .08, min(abs(t-.34), abs(t-.69)));
  return length(a - v*t) - width * p_pressure * (1. - .09*t + .06*cos(t*12.) + .12*(notch-1.));
}
vec4 shape(vec2 uv) {
  vec2 q = uv * 1.28;
  float n = vnoise(q*22. + PLAY*18.);
  float grit = vnoise(q*61. + PLAY*9.);
  float d = pad(q, vec2(-.19,-.105), vec2(.22,-.145), .177, .12);
  d = min(d, pad(q, vec2(-.17,-.23), vec2(-.09,-.55), .193, .10));
  d = min(d, pad(q, vec2(.19,-.23), vec2(.115,-.55), .166, -.08));
  d = min(d, pad(q, vec2(-.025,-.14), vec2(.01,-.45), .19, .12));
  d = min(d, digit(q, vec2(-.275,-.31), vec2(-.333,.31), .104));
  d = min(d, digit(q, vec2(-.241,.018), vec2(-.115,.591), .084));
  d = min(d, digit(q, vec2(-.065,.04), vec2(-.018,.693), .089));
  d = min(d, digit(q, vec2(.113,.012), vec2(.092,.61), .081));
  d = min(d, digit(q, vec2(.271,-.06), vec2(.175,.45), .069));
  float fold = abs(q.y + .20 + .29*q.x - 1.55*q.x*q.x) + max(0.,abs(q.x-.055)-.246);
  float life = abs(q.x + .057 + 2.48*(q.y+.46)*(q.y+.46)) + max(0.,abs(q.y+.367)-.193);
  float crease = min(fold, life);
  float ridges = sin(142.*length((q-vec2(-.16,-.255))*vec2(1.,.78)) + 4.*n);
  float textureDepth = p_grain * ((n-.48)*.023 + (grit-.48)*.012 + .003*ridges);
  float fingers = smoothstep(-.10,.26,q.y);
  float tips = mix(fingers,1.,smoothstep(.38,.53,-q.x));
  float loss = p_loss * (.10 + .08*n + .06*grit) * (1. - .39*tips) + .09*smoothstep(1.,1.62,p_loss);
  float edge = d + textureDepth + loss;
  float trace = max(edge, .009 + textureDepth*.4 + loss*.56 - crease);
  if (p_band < .5) {
    float reach = p_aura * max(.16, 1. - .8*p_loss);
    float haze = EDGE > .2 ? halo(max(edge,0.),reach) : fillw((edge-reach*.22)/1.28,.16);
    return vec4(mix(c0,c1,n*.38),haze);
  }
  if (p_band < 1.5) {
    float bright = smoothstep(.0,.098,-trace + .024*ridges*p_grain);
    vec3 dye = mix(c0,c1,.25+.68*bright);
    float pads = max(smoothstep(.025,.34,q.y),smoothstep(.325,.5,-q.x));
    dye = mix(dye,c2,pads*.86);
    return vec4(inked(dye,trace*.78),fillw(trace*.78,.115));
  }
  float rim = abs(trace + .036) - .011*(1.-p_loss);
  float broken = max(rim, (.41 - n + p_loss*.55)*.052);
  return vec4(mix(c0,c1,grit),fillw(broken*.78,.032));
}`,
});
