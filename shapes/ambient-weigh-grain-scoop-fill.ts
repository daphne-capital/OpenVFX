// Custom shapes for ambient.weigh-grain-scoop-fill: a carved ashwood grain scoop brimming with barley
// and a hooped wooden bushel measure tub with a rising golden dome of speckled grain kernels.
import { defineShape } from '../core/define.ts';

/**
 * A worn ashwood grain scoop seen from the side: short turned wooden handle on the left, deep curved wooden scoop bowl
 * on the right brimming with pale barley kernels at its open pouring lip.
 * Colour roles: c0 pale barley load & wood highlight, c1 carved ashwood body & handle, c2 sunlit lip & grain crest.
 */
export const ashwoodScoop = defineShape({
  name: 'ashwood-scoop',
  about: 'A carved ashwood grain scoop with turned handle (c1), deep curved bowl (c1/c0) and pale barley kernels heaped at its lip (c0/c2).',
  params: { load: 0.85, open: 1, bloom: 0.65 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float s = max(p_open, 0.001);
  vec2 q = uv / s;

  // Short sturdy turned wooden handle extending left from x = -0.88 to -0.34 along y = +0.16.
  float gripT = clamp((q.x + 0.88) / 0.54, 0.0, 1.0);
  float gripSwell = 0.1 + 0.042 * sin(gripT * 3.14159);
  float dHandle = max(abs(q.y - 0.16) - gripSwell, max(-0.86 - q.x, q.x + 0.3));
  float dPommel = length(vec2(q.x + 0.84, q.y - 0.16)) - 0.115;
  dHandle = min(dHandle, dPommel);

  // Deep curved wooden grain scoop bowl (x from -0.34 to +0.84): rounded heel at left, wide open beveled pouring spout at right.
  float bowlT = clamp((q.x + 0.34) / 1.18, 0.0, 1.0);
  float topEdge = mix(0.32, 0.04, pow(bowlT, 1.25));
  float botEdge = mix(-0.52, -0.18, pow(bowlT, 1.75));
  float midY = (topEdge + botEdge) * 0.5;
  float halfH = max((topEdge - botEdge) * 0.5, 0.08);
  vec2 bb = abs(vec2(q.x - 0.25, q.y - midY)) - vec2(0.55, halfH);
  float dBowl = length(max(bb, 0.0)) + min(max(bb.x, bb.y), 0.0) - 0.07;

  // Generous mound of pale barley kernels nestled in the scoop bowl and spilling toward the open lip.
  float grainRise = 0.28 * clamp(p_load, 0.0, 1.0);
  float dGrain = length(vec2((q.x - 0.24) / 0.52, (q.y - (topEdge + 0.02)) / max(grainRise, 0.04))) - 1.0;
  dGrain = max(dGrain * 0.24, (midY - 0.06) - q.y);

  float dWood = min(dHandle, dBowl);
  float dAll = p_load > 0.08 ? min(dWood, dGrain) : dWood;

  float visible = step(1.1 * px, s);
  float woodCov = fillw(dWood * s, 0.14) * visible;
  float grainCov = fillw(dGrain * s, 0.14) * visible * step(0.08, p_load);
  float solidCov = max(woodCov, grainCov);

  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloomCov = EDGE * 0.3 * p_bloom * halo(max(dAll * s, 0.0), 0.2) * edgeFade * visible;
  float cover = max(solidCov, bloomCov);

  // Subtle ashwood grain striations, belly curvature shading, and bright pouring rim lip.
  float grainLines = 0.5 + 0.5 * sin(q.y * 28.0 + sin(q.x * 5.0) * 1.6);
  float bellyShade = smoothstep(-0.55, 0.2, q.y);
  float rimSheen = smoothstep(0.52, 0.84, q.x) * woodCov;
  vec3 woodRgb = mix(c1 * 0.78, mix(c1, c0, 0.34), clamp(0.25 + 0.45 * bellyShade + 0.18 * grainLines, 0.0, 1.0));
  woodRgb = mix(woodRgb, c2, clamp(rimSheen * 0.45, 0.0, 0.5));

  // Pale speckled barley kernels mounded at the bowl lip.
  float speckles = 0.5 + 0.5 * sin(q.x * 46.0 + q.y * 28.0) * cos(q.x * 29.0 - q.y * 41.0);
  vec3 barleyRgb = mix(c0, c2, clamp(0.4 + 0.5 * speckles, 0.0, 1.0));

  float grainPick = clamp(grainCov * (1.0 - woodCov * 0.3), 0.0, 1.0);
  vec3 solidRgb = mix(woodRgb, barleyRgb, grainPick);

  float inkD = dAll * s * max(1.0, 0.1 / 0.13);
  vec3 inkedRgb = inked(solidRgb, inkD);
  vec3 finalRgb = mix(c0, inkedRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * A hooped wooden bushel grain measure tub filling with a crowning golden dome of pale barley kernels.
 * Colour roles: c0 golden barley kernel heap, c1 staved wooden tub body, c2 twin metal hoops & specular grain glints.
 */
export const grainMeasure = defineShape({
  name: 'grain-measure',
  about: 'A hooped wooden bushel measure tub (c1/c2) filling with a rising golden dome of speckled barley kernels (c0/c2).',
  params: { fill: 0.9, heap: 0.9, open: 1, bloom: 0.75 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float s = max(p_open, 0.001);
  vec2 q = uv / s;

  // Gently tapered staved wooden measure tub from y = -0.68 to +0.06.
  float taper = mix(0.6, 0.74, clamp((q.y + 0.68) / 0.74, 0.0, 1.0));
  vec2 tb = abs(vec2(q.x, q.y + 0.31)) - vec2(taper, 0.37);
  float dTub = length(max(tb, 0.0)) + min(max(tb.x, tb.y), 0.0) - 0.04;

  // Twin metal binding hoops hugging the wooden tub at y = -0.14 and y = -0.52.
  float hoopH = max(0.052, 0.8 * PIXEL);
  float dHoop1 = max(abs(q.y + 0.14) - hoopH, abs(q.x) - (taper + 0.045));
  float dHoop2 = max(abs(q.y + 0.52) - hoopH, abs(q.x) - (taper + 0.04));
  float dHoops = min(dHoop1, dHoop2);

  // Rising golden dome heap of barley kernels crowning above the measure rim (y = +0.04).
  float crownH = max(0.04, 0.42 * clamp(p_fill, 0.0, 1.0) * clamp(p_heap, 0.35, 1.4));
  float crownW = 0.68 * (0.45 + 0.55 * clamp(p_fill, 0.0, 1.0));
  // Conical-rounded grain pile silhouette: wider at rim, soft rounded peak.
  float nx = abs(q.x) / max(crownW, 0.05);
  float domeY = 0.04 + crownH * pow(clamp(1.0 - nx * nx, 0.0, 1.0), 0.72);
  float dHeap = max(q.y - domeY, max(0.0 - q.y, abs(q.x) - crownW));

  float dBody = min(dTub, dHoops);
  float hasHeap = step(0.08, p_fill);
  float dAll = hasHeap > 0.5 ? min(dBody, dHeap) : dBody;

  float visible = step(1.1 * px, s);
  float tubCov = fillw(dTub * s, 0.15) * visible;
  float hoopCov = fillw(dHoops * s, 0.12) * visible;
  float heapCov = fillw(dHeap * s, 0.14) * visible * hasHeap;
  float solidCov = max(max(tubCov, hoopCov), heapCov);

  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloomCov = EDGE * 0.36 * p_bloom * halo(max(dAll * s, 0.0), 0.22) * edgeFade * visible;
  float cover = max(solidCov, bloomCov);

  // Vertical barrel staves on the wooden measure body.
  float stave = abs(fract((q.x + 0.75) * 4.5) - 0.5);
  float staveDark = 1.0 - smoothstep(0.03, 0.08, stave);
  float cylShade = clamp(1.0 - pow(abs(q.x) / max(taper, 0.1), 1.8), 0.0, 1.0);
  vec3 tubRgb = mix(c1 * 0.72, mix(c1, c0, 0.24), cylShade) * mix(1.0, 0.68, staveDark * 0.7);

  // Bright metal hoops catching the light along the centre curvature.
  vec3 hoopRgb = mix(c2, c0, 0.32 * cylShade);

  // Speckled golden barley heap crowning above the rim.
  float kernelTex = 0.5 + 0.5 * sin(q.x * 48.0 + q.y * 36.0) * cos(q.x * 31.0 - q.y * 52.0);
  float topSheen = smoothstep(0.04, 0.04 + crownH, q.y);
  vec3 heapRgb = mix(c0, c2, clamp(0.25 + 0.45 * kernelTex + 0.3 * topSheen, 0.0, 1.0));

  vec3 solidRgb = mix(tubRgb, hoopRgb, clamp(hoopCov, 0.0, 1.0));
  solidRgb = mix(solidRgb, heapRgb, clamp(heapCov * (1.0 - tubCov * 0.75), 0.0, 1.0));

  float inkD = dAll * s * max(1.0, 0.1 / 0.13);
  vec3 inkedRgb = inked(solidRgb, inkD);
  vec3 finalRgb = mix(mix(c0, c2, 0.4), inkedRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
