import { defineShape } from '../core/define.ts';

export const sampleTube = defineShape({
  name: 'sample-tube',
  about: 'Graduated glass tube with a rolled lip, liquid meniscus and suspended bubbles, or a spotted egg.',
  params: { level: 0, charge: 0, egg: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float shine = p_charge;
  vec3 colour;
  float d;
  if (p_egg > 0.5) {
    vec2 q = uv / vec2(0.77 - 0.15*y, 0.91);
    d = length(q) - 1.0;
    float side = length(q + vec2(0.32, -0.28));
    colour = mix(c0, c1, smoothstep(0.74, 0.93, side));
    float marks = min(length(q - vec2(0.33, 0.21))-0.18, length(q + vec2(0.34, 0.32))-0.13);
    marks = min(marks, length(q - vec2(0.13, -0.54))-0.095);
    colour = mix(colour, c1, fill(marks));
    colour = mix(colour, c2, fill(length((q-vec2(-0.31,0.5))*vec2(1.8,1.0))-0.19));
  } else {
    // The tube ends in a circular bowl and opens under a wide rolled lip.
    vec2 bowl = vec2(x, min(y + 0.59, 0.0)*2.36);
    float glass = max(length(bowl)-0.74, y-0.73);
    vec2 lip = abs(vec2(x, (y-0.75)*2.36)) - vec2(0.79,0.059);
    float rim = length(max(lip, 0.0))-0.136;
    d = min(glass,rim);
    float level = p_level + 0.14*x*x + 0.04*sin(6.28*(p_phase+U)+x*3.6);
    float body = length(bowl);
    float liquid = max(body-0.6,(y-level)*2.36);
    colour = mix(c1*0.39,c0,0.3+0.53*fill(abs(body-0.665)-0.055));
    vec3 dye = mix(c1,c0,smoothstep(-0.88,level,y));
    float meniscus = abs(y-level+0.037)-0.032;
    dye = mix(dye,c2,0.87*fill(meniscus*2.36));
    for (int j=0; j<3; ++j) {
      float i = float(j);
      float rise = fract(1.65*U + p_phase + i*0.33);
      vec2 centre = vec2(0.32*sin(i*4.0+rise*3.0+p_phase*5.0), mix(-0.74,level,rise));
      float bubble = length((uv-centre)*vec2(1.0,2.36))-0.112*sin(3.14159*rise);
      dye = mix(dye,c2,0.82*fill(bubble));
    }
    colour = mix(colour,dye,fill(liquid));
    float stripe = max(abs(x+0.465)-0.093,abs(y-0.07)-0.52);
    float ticks = max(max(abs(x-0.43)-0.19, abs(y)-0.44),abs(fract(y*5.0+0.5)-0.5)-0.145);
    colour = mix(colour,c2,0.91*fill(min(stripe,ticks)*2.0));
    vec3 lipColour = mix(c1,c2,smoothstep(0.718,0.796,y));
    colour = mix(colour,lipColour,fill(rim));
  }
  colour = mix(colour,c2,shine*(1.0-0.45*abs(x)));
  return vec4(inked(colour,d),fill(d));
}`,
});

export const sampleFlare = defineShape({
  name: 'sample-flare',
  about: 'Four pointed highlight with a pair of smaller satellite glints.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = abs(uv);
  float d = (p.x+0.71*p.y+5.0*p.x*p.y)-0.64;
  float sparks = min(length(uv-vec2(0.45,0.47))-0.11, length(uv+vec2(0.51,0.31))-0.075);
  return vec4(mix(c0,c1,fill(d+0.23)),fill(min(d,sparks)));
}`,
});
