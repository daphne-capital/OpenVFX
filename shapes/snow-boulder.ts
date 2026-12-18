import { defineShape } from '../core/define.ts';

/** The same four supporting planes as the snow collision surface. */
export const snowBoulder = defineShape({
  name: 'snow-boulder',
  about: 'Broken granite with a broad crown, stepped facets and mineral seams.',
  params: { grain: 0, tint: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    vec2 stone = uv * vec2(1.9, 1.0) + p_grain;
    float chips = vnoise(stone * 17.0) - 0.5;
    float strata = vnoise(stone * 5.0) - 0.5;
    float crown = min(min(0.77 + 0.16*x, 0.72 - 0.32*x), min(1.65 + 2.12*x, 1.33 - 1.49*x));
    float edge = max(max(y - crown, -0.86-y + 0.11*x), max(-x-0.94-0.09*y, x-0.89+0.16*y));
    edge = max(edge, max(-0.5*y-x-1.16, x-0.55*y-1.18));
    edge += 0.035*chips + 0.018*strata;
    float rift = x - 0.32 + 0.32*y + 0.14*abs(y+0.23) + 0.045*strata;
    float ledge = y - 0.23 + 0.55*abs(x+0.13) + 0.13*x + 0.08*strata;
    float split = x + 0.47 - 0.31*y - 0.22*abs(y+0.37) + 0.04*strata;
    vec3 rock = mix(c0*0.46, c1*0.36, step(0.0,rift));
    rock = mix(rock,c1*0.58,step(split,0.0));
    rock = mix(rock,c2*0.74,step(0.0,ledge));
    rock = mix(rock,c0*0.68,step(0.0,ledge)*step(0.0,rift));
    float toe = step(y,-0.52+0.16*x-0.15*abs(x+0.37)+0.09*strata);
    rock *= 1.0 - 0.44*toe;
    float seam = abs(y+0.32-0.27*x+0.19*abs(x+0.25)+0.08*strata);
    rock *= 1.0 + 0.28*strata + 0.26*chips + 0.55*step(seam,0.017)*step(x,0.25);
    rock *= 1.0-0.52*step(abs(rift),0.012)*step(y,0.27);
    float grey = 0.28*rock.r + 0.57*rock.g + 0.15*rock.b;
    rock = mix(vec3(grey),rock,p_tint);
    return vec4(inked(rock,edge),fillw(edge,0.23));
  }`,
});
