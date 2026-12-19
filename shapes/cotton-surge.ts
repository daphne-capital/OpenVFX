import { defineShape } from '../core/define.ts';

// The back and the rolled edges share a profile. Between them the batting is
// visible through a long slit, so the seam stretches without dragging the fibres.
export const cottonSleeve = defineShape({
  name: 'cotton-sleeve',
  about: 'Gathered fabric with a travelling pocket, turned cuffs and two stitched selvages.',
  params: { centre: 0, girth: 0.3, loft: 0.43, breadth: 0.28, sag: 0.1, phase: 0, stitches: 17, front: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y + p_sag * (0.5 - 1.5*x*x) - 0.025*sin(7.0*x+p_phase);
    float z = (x-p_centre)/p_breadth;
    float swell = exp(-1.32*z*z);
    float pleat = sin(38.0*x + 2.7*y + p_phase + 1.8*swell);
    float cuff = smoothstep(0.66,0.71,abs(x));
    float r = p_girth + p_loft*swell + 0.045*cuff + (1.0-swell)*0.022*pleat;
    float v = y/r;
    float end = abs(x - 0.027*(1.0-v*v)) - 0.79;
    float d = max(abs(y)-r,2.0*end);
    float fold = 0.5+0.5*sin(38.0*x+2.7*y+p_phase+1.8*swell+1.1);
    float rib = 0.5+0.5*cos(112.0*x+11.0*y+4.0*swell);
    float light = clamp(0.54 + 0.34*v + (0.24*fold-0.14)*(1.0-swell) + 0.06*rib,0.0,1.0);
    float weave = sin(85.0*x + 18.0*y) * sin(85.0*x - 18.0*y);
    float shade = 0.66 + 0.24*light + 0.06*weave - 0.15*smoothstep(0.31,0.53,abs(v));
    vec3 cloth = mix(c1,c0,light)*shade;
    if (p_front < 0.5) {
      return vec4(inked(cloth,d*1.7),fillw(d,0.32));
    }
    float hem = abs(v)-0.52;
    float band = abs(x-0.027*(1.0-v*v));
    float edge = max(d,-hem*r);
    float trim = smoothstep(0.0,0.05,hem)*(1.0-smoothstep(0.26,0.32,hem));
    vec3 rim = mix(cloth,c2,0.76*trim);
    float stitch = abs(fract(x*p_stitches/1.58+0.08*v)-0.5)-0.29;
    float thread = max(abs(hem-0.16)*r-max(0.030,PIXEL*0.51),stitch*0.19);
    rim = mix(rim,c1*0.51,fillw(thread,0.03));
    float binding = smoothstep(0.682,0.70,band)*(1.0-smoothstep(0.755,0.77,band));
    rim = mix(rim,c2,binding);
    return vec4(inked(rim,edge*3.2),fillw(edge,0.16));
  }`,
});

export const cottonTuft = defineShape({
  name: 'cotton-tuft',
  about: 'Scalloped cotton batting, with overlapping curls and a frayed edge.',
  params: { phase: 0, roll: 0, fuzz: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.y += 0.055*sin(5.0*q.x + p_phase + p_roll);
    float grain = vnoise(uv*21.0+vec2(p_phase,0.0))-0.5;
    float d = length(q*vec2(0.88,1.0))-0.49;
    float curl = 0.0;
    for (int i=0; i<7; i++) {
      float a = float(i)*0.897598 + p_phase + p_roll;
      vec2 offset = vec2(0.585*cos(a),0.47*sin(a));
      vec2 tuft = q - offset;
      float radius = 0.293+0.064*sin(3.0*a+p_phase);
      float lobe = length(tuft)-radius;
      d = min(d,lobe);
      float crease = abs(length(tuft+vec2(0.0,0.065))-radius*0.91);
      curl = max(curl,(1.0-smoothstep(0.01,0.105,crease))*smoothstep(0.01,0.19,tuft.y));
    }
    d += grain*p_fuzz + 0.027*sin(q.x*17.0+q.y*12.0+p_phase);
    float shadow = clamp(0.16-0.31*q.y+0.34*curl+0.17*grain+0.4*smoothstep(-0.21,0.0,d),0.0,1.0);
    vec3 fibre = mix(c0,c1,shadow);
    fibre = mix(fibre,c2,0.45*smoothstep(-0.12,0.0,d));
    return vec4(inked(fibre,d*1.6),fillw(d,0.45));
  }`,
});
