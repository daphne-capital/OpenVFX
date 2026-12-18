// Part of the marks program, not another program to compile on first use.
export const SHEET_FS = `
uniform vec4 uSheet[13];
in vec3 vSheetPos;
flat in vec3 vSheetCenter;
vec4 sheetSample(vec2 uv, float cell) {
  vec2 grid = uSheet[0].xy;
  vec2 tile = vec2(mod(cell, grid.x), floor(cell / grid.x));
  vec2 span = uTexUv.zw / grid;
  vec2 halfTexel = 0.5 / vec2(textureSize(uTex, 0));
  vec2 p = vec2(uv.x * 0.5 + 0.5, 0.5 - uv.y * 0.5);
  return textureLod(uTex, uTexUv.xy + tile * span + clamp(p * span, halfTexel, span - halfTexel), 0.0);
}
vec4 sheetPixel(vec2 uv, float cursor) {
  float n = abs(uSheet[0].z);
  float cell = min(floor(cursor), n - 1.0);
  float nextCell = cell + 1.0 < n ? cell + 1.0 : (uSheet[0].z > 0.0 ? 0.0 : cell);
  // Both hosts premultiply on upload. The bake's A is a copy of density: interpolating
  // premultiplied samples weights heat and transmittance by the contributing coverage.
  vec4 t = mix(sheetSample(uv, cell), sheetSample(uv, nextCell), fract(cursor));
  if (uSheet[0].w < 0.5 || t.a <= 0.0) return t;
  float heat = t.g / t.a;
  float sky = t.b / t.a;
  vec3 cool = uSheet[1].rgb;
  vec3 soot = mix(vec3(dot(cool, vec3(0.30, 0.59, 0.11))), cool, 0.40);
  vec3 light = vec3(0.12 + sky * 0.72);
  // Radial lobe on a camera-facing puff. Position and reach are in the same host space,
  // even when the particle is rotated, lying on a floor or drawn by a perspective camera.
  vec3 radial = vSheetPos - vSheetCenter;
  for (int i = 5; i < 13; i += 2) {
    vec4 lamp = uSheet[i];
    if (lamp.w <= 0.0) break;
    vec3 delta = lamp.xyz - vSheetPos;
    float falloff = max(0.0, 1.0 - length(delta) / lamp.w);
    vec3 toLamp = lamp.xyz - vSheetCenter;
    float facing = dot(radial, toLamp) / max(1e-12, length(radial) * length(toLamp));
    vec4 power = uSheet[i+1];
    light += power.rgb * power.w * falloff * falloff * (0.65 + 0.55 * facing) * (0.45 + sky);
  }
  vec3 flame = mix(uSheet[2].rgb, uSheet[3].rgb, smoothstep(0.38, 0.76, heat));
  flame = mix(flame, uSheet[4].rgb, smoothstep(0.73, 1.0, heat));
  vec3 matter = mix(soot * light, flame * (0.83 + sky * 0.32), smoothstep(0.23, 0.55, heat));
  return vec4(matter * t.a, t.a);
}`;
