import { defineShape } from '../core/index.ts';

// A split hull seen from the side. The far lip peeks above the hollow,
// while the near lip rolls up from the blunt heel into a forked tip.
export const splitHusk = defineShape({
  name: 'split-husk',
  about: 'A dry seed casing with a scooped belly, folded lip and lengthwise fibres.',
  params: { curl: 0.4, roll: 0.5, flip: 1, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x * p_flip;
    float t = clamp((x + 0.84) / 1.68, 0.0, 1.0);
    float bow = 4.0*t*(1.0-t);
    float arch = p_curl*(x*x-0.38) + 0.09*x;
    float y = (uv.y-arch) / p_depth;
    float waist = sqrt(max(0.0,bow)) * (0.51-0.23*t);
    float lip = waist*(0.58 + 0.47*p_roll);
    float heel = max(-x-0.84,x-0.84);
    float shell = max(heel, max(-y-waist, y-lip));
    float seam = 0.03 + (0.17-0.39*p_roll)*bow + 0.07*x;
    float notch = max(0.42-x, abs(y-seam)-0.13*(x-0.42));
    float d = max(shell,-notch);
    float fibre = y + waist*0.57 - 0.025*x;
    vec3 skin = mix(c0*0.49, c0*0.92, smoothstep(-0.34,0.05,y));
    skin = mix(skin,c2,0.64*fillw(abs(fibre)-0.021,0.04));
    vec3 inside = mix(c1*0.38,c2,smoothstep(lip-0.085,lip,y));
    vec3 col = mix(skin,inside,fillw(seam-y,0.1));
    col = mix(col,c2,fillw(abs(y-seam)-0.027,0.05));
    return vec4(inked(col,d),fillw(d,0.32));
  }`,
});
