import { defineShape } from '../core/index.ts';

// The passes share one paper coordinate system: the image does not move with the brush.
export const brushstrokePanel = defineShape({
  name: 'brushstroke-panel',
  about: 'Alternating dry brush masks over a sunlit cut-paper landscape, with loaded tips and scattered paint.',
  params: { rows: 4, height: 0.55, rake: 0.08, tooth: 0.1, travel: 0, clear: 0, layer: 0, sun: 0.17 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 paperUV = uv * 1.11;
    float x = paperUV.x;
    float paper = paperUV.y / p_height;
    float y = paper - p_rake * x - 0.034 * sin(4.5*x + PLAY*5.0);
    float row = (1.0 - y) * 0.5 * p_rows;
    float pass = clamp(floor(row), 0.0, p_rows - 1.0);
    float across = row - pass;
    float dir = 1.0 - 2.0 * mod(pass, 2.0);
    float along = dir * x;
    float seed = pass*7.7 + PLAY*13.0;
    float hair = vnoise(vec2(across*19.0, seed));
    float grain = vnoise(vec2(across*48.0, seed + x*1.4));
    float tuft = vnoise(vec2(across*5.0, seed+2.3));
    float tip = p_tooth * (tuft*1.24 + hair*0.72 + grain*0.42 - 1.18);
    float t = clamp(p_travel - pass, 0.0, 1.0);
    float progress = t*t*(3.0 - 2.0*t);
    float end = min(0.96, -1.12 + progress*2.02 + tip - 0.08*abs(across-0.5));
    float start = max(-0.96, -0.83 + tip*0.68 + 0.035*cos(4.0*across+seed));
    float lift = (p_clear*2.6 - 1.38) + tip + 0.2*paper;
    float bristle = (vnoise(vec2(11.0*x, seed))-0.5)*0.054;
    float edge = (abs(y) - 0.95 + bristle) * p_height;
    float d = max(max(along - end, start - along), max(edge, lift - x));
    if (p_layer > 1.5) {
      // Droplets fan out just beyond the end of each stroke.
      vec2 q = vec2(along-0.86, (across-0.5)*2.0*p_height/p_rows);
      float spots = 2.0;
      for (int j = 0; j < 5; j++) {
        float f = float(j);
        vec2 loc = vec2(0.02 + hash21(vec2(f,seed))*0.1, (hash21(vec2(seed,f))-0.5)*1.4*p_height/p_rows);
        vec2 dotUV = q-loc;
        dotUV.x *= 0.72;
        spots = min(spots, length(dotUV) - (0.011+0.016*hash21(vec2(seed+1.0,f)))*smoothstep(0.78,1.0,t));
      }
      return vec4(mix(c0,c1,mod(pass,2.0)), fillw(max(spots,lift-x),0.032)*smoothstep(0.74,0.88,t));
    }
    if (p_layer > 0.5) {
      float loaded = end - along - (0.08+0.15*hair+0.085*grain)*(1.0-smoothstep(0.73,1.0,t));
      float strands = max(0.63-grain, end-along-0.46*hair);
      float wet = max(d,min(loaded,strands));
      vec3 paint = mix(c0,c1,mod(pass,2.0));
      paint = mix(paint,c2,smoothstep(0.56,0.88,hair)*0.85);
      return vec4(paint,fillw(wet,0.09)*(1.0-smoothstep(0.93,1.0,t)));
    }
    vec3 sky = mix(c0,c2,clamp(0.57-0.56*paper,0.0,1.0));
    vec2 sunPoint = paperUV-vec2(0.3,0.34*p_height);
    float disk = length(sunPoint)-p_sun;
    sky = mix(sky,c2,fillw(disk,0.16));
    float farPeak = 0.48-abs(x+0.32)*1.12 + 0.03*sin(x*22.0);
    float secondPeak = 0.18-abs(x-0.64)*1.24;
    float ridge = max(farPeak,secondPeak);
    float face = x + 0.32 + 0.42*(0.48-paper) - 0.025*sin(18.0*paper);
    vec3 mountain = mix(c1,c0,0.06+0.54*smoothstep(-0.01,0.01,face));
    mountain = mix(mountain,c2,0.72*smoothstep(0.27,0.3,paper+0.045*sin(36.0*x)));
    vec3 scene = mix(sky,mountain,fillw((paper-ridge)*p_height,0.32));
    float shore = -0.32 + 0.34*x*x + 0.09*sin(6.0*x-1.2);
    scene = mix(scene,c1,fillw((paper-shore)*p_height,0.3));
    float water = -0.45 + 0.006*sin(18.0*x);
    vec3 lake = mix(c0,c1,clamp(-paper-0.48,0.0,0.65));
    float ripples = vnoise(vec2(13.0*x, floor(paper*8.0)));
    float glint = abs(x-0.3+0.06*sin(54.0*paper)) - (0.32+0.25*paper) + 0.17*(ripples-0.5);
    lake = mix(lake,c2,fillw(glint,0.12)*smoothstep(-0.2,0.3,sin(43.0*paper+1.3*ripples)));
    lake = mix(lake,c1,0.46*smoothstep(0.68,0.8,ripples)*smoothstep(0.5,0.87,sin(72.0*paper)));
    scene = mix(scene,lake,fillw((paper-water)*p_height,0.12));
    scene = mix(scene,c0,0.16*smoothstep(0.58,0.9,grain));
    return vec4(inked(scene,d),fillw(d,0.14));
  }`,
});
