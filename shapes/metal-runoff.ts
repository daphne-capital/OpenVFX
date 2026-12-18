import { defineShape } from '../core/index.ts';

// All passes share plate coordinates so the wet edge, brushed grain and reflection register.
export const metalRunoff = defineShape({
  name: 'metal-runoff',
  about: 'A bevelled steel face and the two moving contact lines of a thin wet coating.',
  params: { pass: 0, span: 0.82, advance: 0, retreat: 0, lobes: 4, depth: 0.2, shine: 1, steel: 1, drops: 9, bead: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 pt = uv - vec2(0.0, 0.13);
    vec2 box = abs(pt) - vec2(p_span - 0.075, 0.525);
    float face = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.075;
    float x = pt.x / p_span;
    float y = 0.6 - pt.y;
    float slant = 2.9*x + 1.7*y;
    float stripe = pow(0.5 + 0.5*cos(slant + 0.45), 6.0);
    float grain = vnoise(vec2(x * 3.0, y * 108.0));
    if (p_pass < 0.5) {
      float shade = 0.29 + 0.38*stripe + 0.12*cos(2.2*slant) + 0.11*grain;
      float rim = smoothstep(-0.055, -0.042, face);
      shade = mix(shade, 0.4 + 0.33*sign(pt.y - pt.x*0.55), rim);
      vec2 pin = abs(pt) - vec2(p_span - 0.115, 0.49);
      float screw = length(pin);
      shade = mix(shade, 0.12, fillw(screw - 0.056, 0.06));
      shade = mix(shade, 0.56 + 0.23*sign(pin.y), fillw(screw - 0.039, 0.04));
      vec3 alloy = mix(c0, c1, 0.5 + 0.45*cos(slant));
      alloy = mix(alloy, c2, 0.24 + 0.62*stripe);
      float grey = (alloy.r + alloy.g + alloy.b) / 3.0;
      alloy = mix(alloy, vec3(grey), p_steel);
      return vec4(inked(alloy * (0.32 + shade), face), fillw(face, 0.14));
    }
    float phase = PLAY*6.28;
    float wave = x*p_lobes*3.14159 + phase;
    float scallop = 0.5 + 0.5*cos(wave + 0.55*sin(4.6*x + phase));
    float finger = smoothstep(0.25,1.0,scallop)*(0.72+0.28*sin(5.7*x+phase));
    float ripples = sin(7.3*x + phase + 3.0*p_advance) + 0.42*sin(16.0*x - 4.0*p_retreat);
    float lead = p_advance + p_depth*(finger + 0.25*ripples);
    float back = p_retreat + p_depth*(0.45*ripples - 0.6*finger);
    float side = abs(x) - 0.94 + 0.025*sin(14.0*y + phase + 3.0*x);
    float lower = min(lead, 1.2 + p_depth*finger*smoothstep(1.05, 1.4, lead));
    float d = max(max(back-y, y-lower), side*p_span);
    d = max(d, 0.025-y);
    float lines = min(y-back, lower-y);
    float refraction = 0.29*sin(wave + 3.0*y - p_advance) + 0.45*sin(5.5*y + 1.8*x - 3.0*p_retreat);
    float beam = pow(0.5 + 0.5*cos(slant + refraction + 0.7), 8.0);
    if (p_pass < 1.5) {
      float pool = smoothstep(0.0, 0.14, lines);
      vec3 water = mix(c1, c0, 0.22 + 0.58*pool + 0.12*refraction);
      water = mix(water, c2, 0.16 + 0.42*beam + 0.18*stripe);
      water *= 0.78 + 0.15*grain + 0.16*cos(wave + refraction);
      return vec4(inked(water,d),fillw(d,0.12));
    }
    if (p_pass > 2.5) {
      float cell = (x+0.9)*p_drops/1.8;
      float index = floor(cell);
      float seed = hash21(vec2(index,PLAY));
      float spot = 0.24 + 0.83*seed;
      float radius = min(0.7*p_span/p_drops, p_bead*(0.52 + 0.3*cos(index*4.0+phase)));
      float reveal = smoothstep(spot-0.09,spot+0.15,p_retreat);
      float shrink = 1.0-smoothstep(spot+0.28,spot+1.15,p_retreat);
      vec2 local = vec2((fract(cell)-0.5)*1.8*p_span/p_drops,(y-spot)*0.72);
      float bead = length(local)-radius*reveal*shrink;
      float gleam = fillw(length(local+radius*0.27)-radius*0.32,0.02);
      vec3 tint = mix(mix(c0,c1,0.5+0.5*sin(index)),c2,gleam);
      float mask = step(0.0,index)*(1.0-step(p_drops,index))*step(0.001,reveal*shrink);
      return vec4(inked(tint,bead*2.8),fillw(bead,0.04)*mask);
    }
    float edge = abs(lines - 0.045) - 0.016*p_shine;
    float crest = max(edge, 0.028*sin(wave + 4.0*y) - 0.009);
    float glint = max(0.035*(0.91 - beam*p_shine), 0.07-lines);
    float reflection = max(d+0.016, min(crest,glint));
    return vec4(mix(c0,c1,0.25+0.65*beam), fillw(reflection,0.03));
  }`,
});
