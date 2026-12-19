import { defineShape } from '../core/define.ts';

export const citrusSkin = defineShape({
  name: 'citrus-ripening-skin',
  about: 'Indented citrus globe with fixed oil glands, a spreading blush and wax reflections.',
  params: { coat: 0, tinted: 0, seed: 0, roundness: 0.91, ripe: 0, mottle: 0.55, pores: 23, polish: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv + vec2(0.0, 0.095)) / vec2(0.71, 0.71 * p_roundness);
    float r = length(q);
    float navel = exp(-q.x*q.x*38.0);
    float rim = r - 1.0 + navel * (q.y > 0.0 ? 0.075 : 0.022) * q.y*q.y;
    float d = 0.68 * rim;
    float z = sqrt(max(0.0, 1.0 - r*r));
    vec3 normal = vec3(q, z);
    float day = dot(normal, vec3(-0.51, 0.59, 0.62));
    float lit = smoothstep(-0.5, 0.93, day);
    if (EDGE < 0.2) lit = floor(lit * 4.0 + 0.5) * 0.25;
    float shade = 0.48 + 0.57 * lit + 0.17 * smoothstep(0.88, 1.0, r);
    shade *= 1.0 - 0.43 * exp(-22.0*q.x*q.x - 87.0*(q.y-0.78)*(q.y-0.78));

    // Project a jittered cell lattice round the shoulders so the pores foreshorten at the rim.
    vec2 peel = q * (1.0 + 0.27 * (1.0-z));
    vec2 st = peel * (0.5 * p_pores) + p_seed;
    vec2 cell = floor(st);
    float oil = hash21(cell);
    vec2 local = fract(st) - 0.5 + 0.48 * (vec2(oil, hash21(cell+7.3))-0.5);
    float pore = 1.0 - smoothstep(0.03, 0.1 + 0.12 * oil, length(local));
    float lip = 1.0 - smoothstep(0.01, 0.15, length(local - vec2(0.05,-0.10)));
    shade *= 1.0 - 0.29*pore + 0.18*lip;
    vec2 patchUV = peel * 2.8 + p_seed;
    float speck = 0.7 * vnoise(patchUV) + 0.3 * vnoise(patchUV*3.6);
    float turn = clamp(0.5 + dot(q, vec2(0.36,0.31)) + (speck-0.5)*p_mottle*0.65,0.025,0.975);
    float blush = smoothstep(turn-0.16, turn+0.16, 1.28*p_ripe-0.14);
    if (p_coat < 0.5) {
      vec3 green = mix(c0, c1, 0.21 + 0.27 * lit + 0.1 * speck);
      green = mix(green, c2, mix(0.32*(1.0-lit),0.62*lit*lit,p_tinted));
      return vec4(inked(green*shade, d), fillw(d, 0.21));
    }
    if (p_coat < 1.5) {
      vec3 gold = mix(c0, c1, (1.0-lit)*0.1);
      gold = mix(gold, c2, mix(0.2,0.8,p_tinted)*lit*lit);
      float cover = EDGE < 0.2 ? smoothstep(0.43,0.5,blush) : blush;
      return vec4(inked(gold*shade, d), fillw(d, 0.21)*cover);
    }
    vec2 h = q - vec2(-0.39 + 0.13*p_ripe, 0.47);
    vec2 l = vec2(0.8*h.x + 0.6*h.y, -0.6*h.x + 0.8*h.y);
    float shine = length(l * vec2(0.57,1.16)) - max((0.083+0.04*p_ripe)*p_polish, min(0.055, PIXEL*0.85));
    float dotD = length(l + vec2(0.21*p_polish,0.014)) - 0.043*p_polish;
    float wax = min(shine,dotD) + pore*0.025;
    vec3 reflection = 1.18*c1 + 0.68*c0 + 0.1*c2;
    return vec4(reflection, fillw(max(wax,d), 0.18));
  }`,
});

export const citrusSprig = defineShape({
  name: 'citrus-ripening-sprig',
  about: 'A short stem, starry calyx and folded lance-shaped leaf with a curved midrib.',
  params: { roundness: 0.91, leaf: 0.85 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv - vec2(0.0, 0.71*p_roundness*0.84 - 0.095);
    vec2 hub = p * vec2(0.86,2.4);
    float a = atan(hub.y,hub.x+0.0001);
    float star = length(hub) - 0.117 - 0.048*cos(a*5.0+1.1);
    float stem = length(p - vec2(-0.046,0.205)*clamp(dot(p,vec2(-0.046,0.205))/0.044,0.0,1.0))-0.031;
    vec2 b = (p - vec2(-0.055,0.11)) / p_leaf;
    float t = clamp(b.x/0.69,0.0,1.0);
    float arch = sin(t*3.14159);
    float vein = b.y - 0.119*arch - 0.105*t;
    float blade = max(abs(vein) - 0.144*arch, max(-b.x, b.x-0.69))*p_leaf;
    float d = min(blade,min(star,stem));
    vec3 green = mix(c0,c1,0.27);
    vec3 paint = green * (0.35 + 0.32*smoothstep(-0.04,0.012,vein));
    if (blade > 0.0) paint = mix(green,c1,0.21)*(0.32+0.22*smoothstep(-0.03,0.01,p.x));
    else paint = mix(paint, mix(c0,c1,0.51), fillw(abs(vein)-0.009,0.04));
    return vec4(inked(paint, d*2.7), fillw(d,0.12));
  }`,
});
