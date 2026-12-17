import { defineShape } from '../core/index.ts';

// Every pass samples the same wind field so the light stays on the crest as the sun drops.
export const sandGrooveSunset = defineShape({
  name: 'sand-groove-sunset',
  about: 'A low sun behind a dune, with raking light on perspective-compressed ripples.',
  params: { pass: 0, rows: 9, bend: 1, rake: 0.16, dusk: 0, gleam: 0.2, sun: 0.18, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float phase = PLAY * 6.283185;
    float horizon = 0.32 + 0.066*sin(4.6*x+phase) + 0.036*sin(8.0*x-0.7);
    float depth = (horizon-uv.y)/1.09;
    float dusk = p_dusk;
    float sx = 0.24 + 0.1*sin(phase);
    float sy = 0.56 - 0.51*dusk;
    vec2 sunPoint = uv - vec2(sx,sy);
    if (p_pass < 0.5) {
      float disk = length(sunPoint) - p_sun;
      float cut = max(disk, horizon-uv.y);
      float heat = clamp(0.5 + 0.5*sunPoint.y/p_sun,0.0,1.0);
      vec3 sunColor = mix(c1,mix(c0,c2,heat*heat),1.0-0.62*dusk);
      float air = halo(max(disk,0.0),0.11) * fillw(horizon-uv.y,0.1);
      return vec4(inked(sunColor,cut),max(fillw(cut,0.22),air*EDGE*0.55));
    }
    float swell = sin(4.8*x+2.7*depth+phase) + 0.32*sin(10.3*x-3.8*depth+phase);
    float sandEdge = length(vec2(x*1.04,(uv.y+0.12)*1.46)) - 0.94;
    sandEdge += 0.034*sin(14.0*uv.y+phase) + 0.022*sin(15.0*x+4.0*uv.y);
    float edge = max(sandEdge, uv.y-horizon);
    float field = fillw(edge,0.32);
    float z = 0.32-uv.y + p_rake*x + 0.059*p_bend*swell;
    float drift = 0.032*sin(2.2*x+phase+4.1*z) + 0.015*sin(7.2*x-6.3*z+phase);
    float wave = p_rows*(z-0.23*z*z+drift);
    float t = fract(wave);
    float crest = abs(fract(wave+0.5)-0.5);
    float sunward = clamp(1.0-abs(x-sx+0.23*depth+0.09*swell),0.0,1.0);
    float limit = 1.14 - 1.55*dusk + 0.28*sunward;
    float daylight = smoothstep(-0.18,0.17,limit-depth);
    float fleck = hash21(floor((uv+1.0)*83.0)+vec2(phase));
    float face = smoothstep(0.21+0.28*dusk,0.98,t)*(1.0-smoothstep(0.95,1.0,t));
    if (p_pass < 1.5) {
      float slope = 0.12 + 0.72*face + 0.075*sin(wave*6.283185);
      vec3 sand = mix(c1,c0,slope);
      sand = mix(sand,c2,0.08+daylight*(0.19+0.52*face));
      sand *= (0.30+0.16*(1.0-dusk)+0.41*daylight+0.15*sunward)*(0.66+0.42*slope+0.22*p_grain*(fleck-0.5));
      return vec4(inked(sand,edge),field);
    }
    float width = p_gleam*(0.25+0.75*sunward)*(0.18+0.82*daylight);
    if (p_pass < 2.5) {
      float lit = (crest-width)/(p_rows*0.85);
      float reach = (depth-limit)*0.24;
      float band = fillw(max(lit,reach),0.045);
      vec3 rim = mix(c1,c0,0.3+0.7*sunward);
      rim = mix(rim,c2,0.6*smoothstep(0.54,0.97,sunward)*daylight);
      return vec4(rim*(0.60+0.40*daylight),field*band);
    }
    float sparkle = fleck + 0.12*sin(17.0*x+phase-9.0*dusk) - 0.15*crest;
    float spark = max(0.99+0.36*(1.0-daylight)-0.07*p_grain-sparkle,crest-1.5*width);
    return vec4(mix(c0,c1,sunward),field*fillw(spark*0.1,0.015));
  }`,
});
