import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ELEMENTS } from '../elements/index.ts';
import { cinematic } from '../themes/cinematic.ts';
import { neon, THEMES } from '../themes/index.ts';
import { defineEffect } from './define.ts';
import { describeEffect, paintSlots } from './describe.ts';
import { invertMaterial, MATERIALS, materialLook, materialPaint, materialShape } from './materials.ts';
import type { Material } from './materials.ts';
import { elementFrom, themeFrom } from './mix.ts';
import { createVfx, resolveLook } from './player.ts';
import { lchOf, mergeStyles, styledLook } from './style.ts';
import type { Paint, Role, Styling } from './types.ts';

const ids = Object.keys(MATERIALS) as Material[];
const palette = ['#f79912', '#0dffff', '#ec32ed', '#1c2494'];
const slots: Role[] = ['primary', 'secondary', 'accent', 'core'];

function probe(color: Paint) {
  return defineEffect({
    id: 'fire.probe', category: 'fire', title: 'Colour probe', timing: 'once', duration: 1, extent: 2,
    use: 'A single mark that changes colour over its lifetime.', events: [], params: {},
    find: { en: ['fire', 'probe', 'colour'], zh: ['火焰', '颜色'] },
    build(fx) { fx.sprites({ name: 'flame', sprite: 'disc', count: 1, life: 1, size: 1, speed: 0, color }); },
  });
}

function mark(color: Paint, at: number, options: Styling = {}) {
  const def = probe(color);
  const vfx = createVfx({ theme: neon, effects: [def], unit: 1 });
  vfx.play(def, { seed: 1, ...options });
  vfx.setTime(at);
  const frame = vfx.frame();
  assert.equal(frame.markCount, 1);
  return frame.marks.slice(12, 15);
}

test('material ramps and matter slots stay ordered in every look', () => {
  for (const theme of [...THEMES, cinematic, themeFrom(174, THEMES)]) {
    for (const element of [null, ...ELEMENTS, elementFrom(84)]) for (const bg of ['dark', 'light'] as const) {
      const base = resolveLook(theme, element, bg);
      for (let n = 0; n <= 4; n++) {
        const look = styledLook(base, mergeStyles([n ? { colors: palette.slice(0, n) } : {}]));
        for (const id of ids) {
          const law = MATERIALS[id];
          const ramp = materialPaint(id);
          assert.deepEqual([...new Set(ramp)], law.order);
          assert.deepEqual([...materialPaint(id, 'head')], [...ramp].reverse());
          const rgb = materialLook(look, id).rgb;
          const sign = invertMaterial(look, id) ? -1 : 1;
          const direction = law.bright === 'start' ? sign : -sign;
          const L = law.order.map(r => lchOf(rgb[r])[0]);
          assert.ok(L.every((v, i) => i === 0 || (L[i - 1]! - v) * direction > 0), `${id} ${theme.id} ${element?.id} ${bg} ${n}`);
          const sh = materialLook(look, id, true).rgb;
          const { color, color2, color3 } = materialShape(id);
          assert.ok((lchOf(sh[color])[0] - lchOf(sh[color2])[0]) * sign > 0);
          assert.ok((lchOf(sh[color2])[0] - lchOf(sh[color3])[0]) * sign > 0);
        }
      }
    }
  }
});

test('one to four game colours reach their own stops and part overrides still win', () => {
  for (const id of ids) {
    const paint = materialPaint(id);
    assert.deepEqual(paintSlots(probe(paint), resolveLook(neon, null)), slots);
    for (let n = 1; n <= 4; n++) {
      const colors = palette.slice(0, n);
      const at = Math.max(0.001, Math.min(0.999, paint.indexOf(slots[n - 1]!) / (paint.length - 1)));
      const a = mark(paint, at, { colors });
      colors[n - 1] = '#28df4a';
      const b = mark(paint, at, { parts: { flame: { colors } } });
      assert.ok(a.some((v, i) => Math.abs(v - b[i]!) > 0.1), `${id}: colour ${n}`);
    }
  }
  const paint = materialPaint('fire');
  assert.deepEqual(mark(paint, 0.5, { colors: palette, parts: { flame: { colors: { primary: '#ff00ff' } } } }), Float32Array.of(1, 0, 1));
  assert.deepEqual(mark(paint, 0.5, { brightness: 0 }), Float32Array.of(0, 0, 0));
  assert.deepEqual(mark(paint, 0.5, { colors: [{ at: 0, color: '#ff0000' }, { at: 1, color: '#0000ff' }] }), Float32Array.of(0.5, 0, 0.5));
});

test('ordinary role arrays keep their original paint and layer description', () => {
  const roles = ['core', 'primary', 'secondary'] as const;
  assert.deepEqual(mark(roles, 0.5), Float32Array.from(resolveLook(neon, null).rgb.primary));
  assert.deepEqual(describeEffect(probe(roles), neon).layers, [{ kind: 'sprites', name: 'flame', at: 0, when: 'start', ground: false }]);
});
