import { defineShape } from '../core/index.ts';

export const rollingStone = defineShape({
  name: 'rolling-stone',
  about: 'A chipped, many-faced river stone with an oblique mineral vein and a light that stays overhead as it rolls.',
  params: { turn: 0, chip: 0, shale: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float angle = p_turn + PLAY*2.2;
    float cs = cos(angle), sn = sin(angle);
    vec2 q = vec2(cs*uv.x - sn*uv.y, sn*uv.x + cs*uv.y);
    q.x += p_chip * q.y * 0.13;
    float a = abs(q.x + 0.10*q.y) - 0.84;
    float b = abs(q.y - 0.12*q.x) - 0.79;
    float c = abs(0.76*q.x + 0.65*q.y + 0.04) - 0.82;
    float e = abs(0.60*q.x - 0.80*q.y - 0.03) - 0.80;
    float f = dot(q, vec2(-0.91, 0.41)) - 0.75 - 0.05*p_chip;
    float d = max(max(a,b), max(max(c,e),f));
    vec2 face = q + vec2(0.14,-0.09);
    float ledge = max(abs(face.x + 0.23*face.y)-0.46, abs(face.y - 0.17*face.x)-0.44);
    ledge = max(ledge, abs(dot(face,vec2(0.74,0.67)))-0.52);
    float light = dot(uv, vec2(-0.47,0.88));
    float plane = (a == d || e == d) ? -0.15 : 0.10;
    float shade = 0.47 + 0.47*light + plane;
    shade = mix(shade, 0.62 + 0.14*light, fillw(ledge,0.12));
    float vein = abs(q.y + 0.30*q.x + 0.12 + 0.24*max(q.x - 0.03,0.0) - 0.26*max(-q.x-0.27,0.0));
    float seam = fillw(vein - (0.042 + 0.022*q.x),0.07);
    float pit = min(length((q-vec2(0.31,0.24))*vec2(0.8,1.5))-0.095,
                    length(q-vec2(0.12,0.33))-0.046);
    shade *= 1.0 - 0.61*fillw(pit,0.1);
    vec3 rock = mix(c1*0.76,c0,clamp(shade,0.0,1.0));
    rock = mix(rock,c2,0.70*seam + 0.22*step(0.50,light));
    float tone = (rock.r + rock.g + rock.b) / 3.0;
    rock = mix(rock,vec3(tone),p_shale);
    return vec4(inked(rock,d),fillw(d,0.24));
  }`,
});

export const skipDust = defineShape({
  name: 'skip-dust',
  about: 'Overlapping scallops of dust with a broken, windward lip.',
  params: { curl: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.y += 0.12*q.x;
    float a = length(q - vec2(-0.32,0.09+p_curl*0.09))-0.40;
    float b = length(q - vec2(0.07,0.03))-0.33;
    float c = length(q - vec2(0.38,-0.12))-0.23;
    float e = length(q - vec2(-0.71,-0.09))-0.17;
    float d = min(min(a,b),min(c,e));
    float rim = min(a+0.14,b+0.10);
    vec3 dust = mix(c0,c1,0.45+0.40*q.y);
    dust = mix(dust,c2,0.42*fillw(rim,0.23));
    return vec4(inked(dust,d),fillw(d,0.48));
  }`,
});

export const stoneShade = defineShape({
  name: 'stone-shade',
  about: 'A flat patch of contact shade beneath a skipping stone.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float d = length(uv*vec2(1.1,6.5))-0.94;
    return vec4(c0, fillw(d,0.35));
  }`,
});
