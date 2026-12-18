import { defineShape } from '../core/index.ts';

// A thin film on a textured surface. Dry gaps open first at two pinholes,
// then meet the receding edge, leaving a few isolated beads.
export const dryingFilm = defineShape({
  name: 'drying-film',
  about: 'A scalloped wet patch with a moving meniscus and two expanding dry spots.',
  params: { dry: 0, wave: 0, rim: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0, 2.85);
    float a = SEED * 6.283;
    float r = length(q);
    float ridge = 0.074*sin(q.x*8.0+a)*cos(q.y*6.0-a) + 0.036*sin(q.y*12.0+q.x*3.0);
    float edge = r - 0.72 + ridge + p_dry*0.49;
    float holes = min(length(q-vec2(0.36,-0.08))-0.67*p_dry,
                      length(q+vec2(0.33,0.27))-0.58*p_dry);
    float film = max(edge, -holes - 0.09 + 0.045*sin(q.y*10.0+a));
    float beads = min(length(q-vec2(0.78,0.37))-0.103, length(q+vec2(0.81,0.16))-0.076);
    float d = min(film, beads + p_dry*0.16);
    float crest = abs(r - 0.66*p_wave) - 0.047*(1.0-p_wave);
    vec3 body = mix(c1,c0,smoothstep(-0.6,0.36,q.y+ridge));
    float reflection = smoothstep(0.15,0.32,q.y + 0.085*sin(8.0*q.x+a));
    body = mix(body,c2,0.86*reflection);
    float lip = smoothstep(-p_rim-0.025,-p_rim+0.025,d);
    body = mix(body, c2, lip*(0.48+0.42*cos(5.0*q.x+q.y*3.0)));
    float glint = fillw(length((q-vec2(-0.22,0.34))*vec2(0.44,1.0))-0.104,0.15);
    body = mix(body,c2,max(glint,fillw(crest,0.12)*(1.0-p_wave)));
    return vec4(inked(body,d),fillw(d,0.32));
  }`,
});

export const fallingPearl = defineShape({
  name: 'falling-pearl',
  about: 'A heavy teardrop with a curved bright flank and a tapered tail.',
  params: { pull: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.0,0.13);
    float d = length(vec2(q.x*(1.4+p_pull*max(0.0,q.y)*3.3),q.y*0.88)) - 0.63 - p_pull*q.y*0.27;
    vec3 body = mix(c1,c0,smoothstep(-0.58,0.27,q.y-0.6*q.x));
    float stripe = length((q-vec2(-0.20,0.14))*vec2(1.0,0.46))-0.079;
    body = mix(body,c2,fillw(min(stripe,length(q-vec2(0.18,-0.36))-0.063),0.1));
    return vec4(inked(body,d),fillw(d,0.5));
  }`,
});
