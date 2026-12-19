import { defineShape } from '../core/define.ts';

export const pouchCloth = defineShape({
  name: 'trinket-pouch-cloth',
  about: 'A gathered purse with a folded lip and pleats running into the cinch.',
  params: { fullness: 1, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float wide = mix(p_fullness, 1.0, smoothstep(-0.32, 0.18, y));
  float x = uv.x / wide;
  float a = abs(x);
  float belly = length(vec2(x, (y + 0.31) * 1.28)) - 0.63;
  float shoulder = a - 0.31 - 0.31 * smoothstep(-0.18, 0.20, 0.2 - y);
  float body = max(max(belly, shoulder), y - 0.17);
  float fold = cos(19.0 * x + 1.6 * sin(5.0 * x));
  float top = 0.33 + 0.39 * x*x + 0.022 * fold;
  float lip = max(max(y - top, 0.1 - y), a - 0.31 - 0.54 * (y - 0.1));
  float d = min(body, lip);
  float pleat = cos(19.0 * x / (1.0 + 1.7 * max(0.12 - y, 0.0)));
  float shade = 0.58 - 0.53*x + 0.22*y + 0.22 * pleat * smoothstep(-0.56, 0.14, y);
  shade -= 0.38 * smoothstep(0.43, 0.61, length(vec2(x+0.065, (y+0.24)*1.26)));
  vec3 cloth = mix(c1*0.51, c0, clamp(shade, 0.0, 1.0));
  vec3 frill = mix(c1*0.62, c0, 0.52 + 0.36*fold);
  frill = mix(frill, c2, fillw(top-y-0.032, 0.16));
  cloth = mix(cloth, frill, smoothstep(0.104, 0.12, y));
  float shine = halo(length(vec2(x, (y+0.34)*0.9)), 0.42);
  cloth = mix(cloth, c2, 0.46 * shine * p_shine);
  return vec4(inked(cloth, d*1.7), fillw(d, 0.32));
}`,
});

export const pouchLoot = defineShape({
  name: 'trinket-pouch-loot',
  about: 'An antique key, a stamped coin and a cut jewel nestled in the mouth of a purse.',
  params: { treasure: 1, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = (uv - vec2(0.0,0.27)) / p_treasure;
  vec2 key = p - vec2(-0.32,0.39);
  key = vec2(dot(key, vec2(0.9,0.436)), dot(key, vec2(-0.436,0.9)));
  float bow = abs(length(key)-0.124)-0.045;
  float stem = max(abs(key.x)-0.038, abs(key.y+0.33)-0.22);
  float tooth = max(abs(key.x-0.05)-0.086, abs(key.y+0.31)-0.037);
  float kd = min(min(bow,stem),tooth);
  vec3 metal = mix(c0*0.78, c2, smoothstep(-0.09,0.13,key.y-key.x));
  vec2 coin = p - vec2(0.254,0.214);
  float r = length(coin * vec2(1.09,1.0));
  float cd = r - 0.204;
  vec3 stamp = mix(c0, c2, 0.4 + 0.34*sign(coin.y-coin.x));
  stamp = mix(stamp,c1*0.6,stroke(r-0.151,0.02));
  stamp = mix(stamp,c0*0.65,fillw(abs(coin.x)+0.65*abs(coin.y)-0.066,0.2));
  vec3 col = mix(metal, stamp, fillw(cd,0.18));
  vec2 gem = p-vec2(-0.036,0.177);
  gem = vec2(gem.x+0.15*gem.y,gem.y-0.15*gem.x);
  float gd = max(abs(gem.x)*0.83+abs(gem.y)*0.56-0.188,abs(gem.y)-0.246);
  float facet = step(0.0, gem.x+0.26*gem.y) + step(0.0,gem.y-0.37*abs(gem.x));
  vec3 cut = mix(c1*0.48, c2, 0.29 * facet + 0.17*p_shine);
  cut = mix(cut,c1,fillw(abs(gem.x)+0.53*abs(gem.y)-0.107,0.17));
  cut = mix(cut,c2,fillw(abs(gem.x+0.042)+0.51*abs(gem.y-0.09)-0.039,0.12));
  col = mix(col,inked(cut,gd*2.4),fillw(gd,0.18));
  float d = min(min(kd,cd),gd);
  return vec4(inked(col,d*2.7), fillw(d,0.18));
}`,
});

export const pouchTie = defineShape({
  name: 'trinket-pouch-tie',
  about: 'Braided drawstring tied in a side bow with two weighted ends.',
  params: { drop: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - 0.113 - 0.36*x*x;
  float belt = max(abs(y)-0.057, abs(x)-0.355);
  vec2 p = uv - vec2(0.29,0.13);
  vec2 q = vec2(p.x+0.34*p.y, p.y-0.34*p.x);
  float bow = abs(length(vec2(abs(q.x)-0.152, q.y*1.46))-0.126)-0.043;
  float knot = length(p)-0.079;
  float h = -p.y / p_drop;
  float swing = 0.16*sin(4.3*h);
  vec2 tail = vec2(p.x-swing, p.y+0.46*p_drop);
  vec2 shortTail = vec2(p.x-swing+0.18*h+0.068, p.y+0.31*p_drop);
  float ends = min(max(abs(tail.x)-0.03, abs(h-0.23)-0.23),
                   max(abs(shortTail.x)-0.029,abs(h-0.155)-0.155));
  float drops = min(length(tail),length(shortTail))-0.063;
  float d = min(min(belt, bow), min(knot,min(drops,ends)));
  vec3 col = mix(c0,c1,0.24 + 0.23*sin(63.0*x-23.0*y));
  col = mix(col,c2,fillw(min(knot,drops),0.1));
  return vec4(inked(col,d*3.2),fillw(d,0.13));
}`,
});

export const pouchGleam = defineShape({
  name: 'trinket-pouch-gleam',
  about: 'A four-point reflection with a soft aureole and a diamond centre.',
  params: { pulse: 1, reach: 1, anchor: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = (uv - vec2(0.0, p_anchor)) / max(0.001, p_reach);
  vec2 a = abs(local) * vec2(1.24,1.0);
  float d = 0.53*(a.x+a.y) + 1.85*a.x*a.y - 0.4;
  float r = length(local);
  vec3 col = mix(c0,c1,smoothstep(0.08,0.5,r));
  col = mix(col,c2,fillw(a.x+a.y-0.17-0.12*p_pulse,0.35));
  float light = EDGE * (0.28+0.52*p_pulse) * halo(r,0.62);
  return vec4(inked(col,d),max(fillw(d,0.38),light));
}`,
});
