import { defineShape } from '../core/define.ts';

export const readingRoom = defineShape({
  name: 'reading-room', about: 'Panelled alcove with a recessed ceiling and a polished table edge.',
  params: { dusk: 0, count: 3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.83, 0.62);
  float frame = length(max(q, vec2(0.0))) + min(max(q.x,q.y),0.0) - 0.118;
  float light = 1.0 - p_dusk;
  float panel = abs(fract(uv.x * 3.2 + 0.5) - 0.5);
  float wall = 0.76 + 0.15 * uv.y - 0.19 * uv.x * uv.x - 0.15 * smoothstep(0.44,0.49,panel);
  float rail = uv.y - 0.022;
  float wash = mix(0.04,0.68 + 0.19 * light,smoothstep(-0.018,0.018,rail));
  vec3 col = mix(c0,c1,wash) * wall * (0.37 + 0.76 * light);
  col *= 1.0 - 0.48 * stroke(rail,0.032);
  col += c0 * (0.07 + 0.22 * light) * stroke(rail + 0.022,0.012);
  float cornice = 0.54 + 0.075 * abs(uv.x);
  col = mix(col,c0 * (0.26 + 0.58 * light),fillw(cornice - uv.y,0.2));
  col += c1 * (0.09 + 0.28 * light) * stroke(uv.y - cornice,0.014);
  float cell = fract(uv.x * p_count / 1.72 + 0.5 * p_count) - 0.5;
  float socket = length(vec2(cell / p_count * 1.72, (uv.y - 0.615) * 3.5)) - 0.146;
  col = mix(col,c0 * 0.1,fillw(socket,0.12) * fillw(abs(uv.x)-0.86,0.12));
  float table = -0.42 + 0.028 * uv.x * uv.x;
  col = mix(col,mix(c0,c2,0.53) * (0.36 + light * 0.52),fillw(uv.y - table,0.22));
  col = mix(col,c0 * (0.23 + 0.45 * light),fillw(uv.y + 0.64,0.1));
  col += c2 * (0.11 + 0.22 * light) * stroke(uv.y + 0.635,0.014);
  return vec4(inked(col,frame),fillw(frame,0.18));
}`,
});

export const recessedLights = defineShape({
  name: 'reading-downlights', about: 'Downlight cones narrow and fade in order, each with a small elliptical lens.',
  params: { count: 3, phase: 0, stagger: 0.45, depth: 1, direction: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float index = clamp(floor((uv.x / 1.72 + 0.5) * p_count),0.0,p_count - 1.0);
  float order = (index / (p_count - 1.0) - 0.5) * p_direction + 0.5;
  float power = 1.0 - p_depth * smoothstep(order * p_stagger,order * p_stagger + 1.0 - p_stagger,p_phase);
  float x = abs(uv.x - ((index + 0.5) / p_count - 0.5) * 1.72);
  float h = 0.615 - uv.y;
  float lens = length(vec2(x, h * 3.7)) - 0.127 * sqrt(power);
  float reach = h / (0.28 + 0.75 * power);
  float w = mix(0.093,0.78 / p_count,smoothstep(0.0,0.94,h));
  float beam = max(x - w,max(-h,h - 1.02));
  float light = fillw(beam,0.28) * (1.0 - smoothstep(0.0,1.0,reach)) * (1.0 - 0.46 * smoothstep(0.0,w,x));
  float source = fillw(lens,0.13);
  float a = max(source,0.67 * light) * power;
  vec3 col = mix(mix(c0,c1,0.36),max(c2,c1),source);
  if (EDGE < 0.2) {
    col *= 0.33 + 0.67 * max(source,light);
    float arc = reach + 0.105 * (x / w) * (x / w);
    a = max(source,fillw(max(beam,arc - 0.96),0.12)) * step(0.02,power);
    col *= 0.25 + 0.75 * power;
  }
  return vec4(col,a);
}`,
});

export const lampSpill = defineShape({
  name: 'reading-lamp-spill', about: 'An expanding wall halo and a skirt of light ending in an oval on the desk.',
  params: { offset: 0, power: 1, shade: 0.31, pool: 0.56 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x - p_offset);
  float t = clamp((0.012 - uv.y) / 0.535,0.0,1.0);
  float r = p_pool * (0.65 + 0.35 * p_power);
  float wall = length(vec2(x,uv.y - 0.035)) / (0.29 + 0.56 * r);
  float haze = 1.0 - smoothstep(0.02,1.0,wall);
  float pool = length(vec2(x / r,(uv.y + 0.523) / 0.105));
  float ellipse = 1.0 - smoothstep(0.15,1.0,pool);
  float cone = max(x - mix(p_shade * 0.86,r * 0.91,t),max(uv.y-0.044,-0.53-uv.y));
  float beam = fillw(cone,0.38) * (0.8 - 0.5 * t);
  float a = max(max(haze * 0.66,beam),ellipse) * p_power;
  vec3 col = mix(c1,c0,max(haze,ellipse));
  col = mix(col,max(c2,c0),0.54 * ellipse);
  if (EDGE < 0.2) {
    a = max(fillw(cone,0.2),fillw((pool-0.94)*0.1,0.1));
    col *= (0.38 + 0.62 * p_power) * (0.5 + 0.48 * max(beam,ellipse));
  }
  return vec4(col,a);
}`,
});

export const pleatedLamp = defineShape({
  name: 'reading-pleated-lamp', about: 'A flared fabric shade with stitched hems, a pull chain and a turned pedestal.',
  params: { offset: 0, power: 1, shade: 0.31, pleats: 10 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - p_offset;
  float y = uv.y;
  float h = clamp(y / 0.33,0.0,1.0);
  float width = p_shade * (1.0 - 0.4 * h);
  float s = x / width;
  float seam = y - 0.033 * min(s*s,1.0);
  float shade = max(abs(x)-width,max(-seam,seam-0.327));
  float hem = min(abs(seam - 0.018),abs(seam-0.308));
  float fold = abs(fract((s + 1.0) * 0.5 * p_pleats) - 0.5);
  float heat = (0.34 + 0.66 * p_power) * (1.0 - h * 0.4) * (1.0 - 0.52 * s*s);
  vec3 fabric = mix(c0,max(c2,c0),clamp(heat,0.0,1.0)) * (0.72 + 0.52 * fold) * (0.82 + 0.4 * p_power);
  fabric = mix(fabric,c1 * 0.46,stroke(hem,0.018));
  float stem = max(abs(x)-max(0.026,0.56*PIXEL),abs(y+0.05)-0.44);
  float knob = length(vec2(x,y-0.367)) - 0.035;
  float foot = length(vec2(x,(y+0.496)*4.0))-0.198;
  float neck = length(vec2(x,(y+0.412)*0.76))-0.073;
  float stand = min(min(stem,knob),min(foot,neck));
  float cord = max(abs(x - p_shade * 0.66)-0.008,abs(y+0.068)-0.101);
  float bead = length(vec2(x-p_shade*0.66,y+0.172)) - 0.025;
  float metal = min(stand,min(cord,bead));
  vec3 brass = mix(c1 * 0.29,c0,0.52 * stroke(x+0.012,0.014) + 0.38 * fillw(bead,0.035));
  vec3 col = mix(brass,fabric,fillw(shade,0.18));
  float d = min(shade,metal);
  return vec4(inked(col,d*4.0),fillw(d,0.105));
}`,
});
