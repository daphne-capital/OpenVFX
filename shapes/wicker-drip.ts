import { defineShape } from '../core/index.ts';

// Alternating splints run over and under their neighbours. Grain follows each bend.
export const wicker = defineShape({
  name: 'wicker-splints',
  about: 'A wet band of interlaced wood with a scalloped lower lip.',
  params: { span: 1.5, height: 0.9, weave: 9, wet: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * SIZE;
    float x = q.x / p_span;
    float sag = 0.08*x*x;
    float y = (q.y - sag) / p_height;
    vec2 grid = vec2((x+1.)*0.5*p_weave, y*3.);
    grid.x += 0.041*sin(4.*y + 6.*x + PLAY*6.);
    grid.y += 0.042*sin(10.*x + PLAY*6.);
    vec2 cell = floor(grid);
    vec2 local = fract(grid) - 0.5;
    float flip = mod(cell.x + cell.y, 2.);
    vec2 st = mix(local, local.yx, flip);
    float over = 1. - smoothstep(0.407,0.45,abs(st.x));
    vec2 grain = mix(st.yx,st,over);
    float side = abs(grain.x);
    float bend = cos(3.14159*grain.y);
    float crown = max(0.,1.-4.6*side*side);
    float seed = hash21(cell + PLAY);
    float fibre = sin(48.*grain.x + 1.3*bend + 13.*seed);
    float high = clamp(0.12 + 0.44*bend + 0.27*flip + 0.1*seed + 0.12*fibre - 0.2*grain.x,0.,1.);
    vec3 wood = mix(c1,c0,mix(0.36,0.96,flip)*(0.32+0.68*high));
    wood *= (0.5 + 0.5*over)*(0.62+0.38*crown)*(0.64+0.36*high);
    float shine = smoothstep(0.76,0.99,bend)*(1.-smoothstep(0.0,0.1,abs(grain.x+0.19+0.045*fibre)));
    float sheen = (0.17 + 0.39*smoothstep(0.15,0.94,bend))*crown;
    wood = mix(wood,c2,(sheen+0.42*shine)*p_wet*over);
    float edge = max((abs(x)-0.99)*p_span, (abs(y-0.5)-0.49)*p_height);
    float gap = min(abs(local.x),abs(local.y))-0.45;
    float d = max(edge, gap * min(2.*p_span/p_weave,p_height/3.));
    return vec4(inked(wood,d*3.),fillw(d,0.08));
  }`,
});

export const wickerBead = defineShape({
  name: 'wicker-bead',
  about: 'A round lens of water with a stretching neck, reflected rim and pinpoint of sky.',
  params: { x: 0, y: 0, radius: 0.14, neck: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv * SIZE - vec2(p_x,p_y)) / max(0.001,p_radius);
    float neck = p_neck / max(0.001,p_radius);
    float h = clamp(q.y/max(neck,0.01),0.,1.);
    float bulb = length(q)-1.;
    float thread = length(q-vec2(0.,h*neck)) - mix(0.56,0.18,h);
    float d = min(bulb,thread) - 0.15*max(0.,1.-abs(bulb-thread)/0.6);
    float rim = smoothstep(0.53,0.95,length(q-vec2(-0.16,0.23)));
    vec3 water = mix(c0,c1,0.06+0.32*rim);
    float glint = length((q-vec2(-0.34,0.36))*vec2(1.25,0.84))-0.24;
    float bounce = abs(length(q+vec2(0.14,0.03))-0.78)-0.076;
    water = mix(water,c2,max(fillw(glint,0.2),fillw(bounce,0.1)*smoothstep(0.25,0.75,-q.y)));
    return vec4(inked(water,d*0.24),fillw(d,0.5));
  }`,
});
