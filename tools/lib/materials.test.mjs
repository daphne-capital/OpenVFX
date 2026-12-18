import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defineEffect, materialPaint, materialShape } from '../../core/index.ts';
import { flame } from '../../shapes/matter.ts';
import { THEMES } from '../../themes/index.ts';
import { declared } from './custom.mjs';

function check(build) {
  const def = defineEffect({
    id: 'fire.probe', category: 'fire', title: 'Colour probe', timing: 'once', duration: 1, extent: 2,
    use: 'A probe for the order of a flame and its sparks.', events: [], params: {},
    find: { en: ['fire', 'probe', 'colour'], zh: ['火焰', '颜色'] }, build,
  });
  const rows = [];
  declared(def, THEMES.map(theme => ({ theme, element: null, name: theme.id })),
    (id, ok, detail, level) => { if (id === 'material-order') rows.push({ ok, detail, level }); }, {});
  return rows;
}

const mark = { name: 'sparks', sprite: 'disc', life: 1, size: 0.1, speed: 0, count: 1 };

test('material-order accepts forward heat and a stroke with its hot end at the head', () => {
  const [row] = check(fx => {
    fx.shape(flame, { name: 'flame', size: 1, ...materialShape('fire') });
    fx.sprites({ ...mark, color: materialPaint('embers') });
    fx.ribbon({ name: 'wake', width: 0.1, path: s => [s, 0], color: materialPaint('embers', 'head') });
  });
  assert.equal(row.ok, true, row.detail);
});

test('material-order warns on a reversed ramp or a cold shape centre, including on paper', () => {
  for (const build of [
    fx => fx.sprites({ ...mark, material: 'fire', color: ['secondary', 'primary', 'core'] }),
    fx => fx.shape(flame, { name: 'flame', size: 1, ...materialShape('fire'), color: 'accent' }),
    fx => fx.shape(flame, { name: 'flame', size: 1, ...materialShape('fire'), color: fx.look.backdrop === 'light' ? 'dark' : 'core' }),
  ]) {
    const [row] = check(build);
    assert.equal(row.ok, false);
    assert.equal(row.level, 'warn');
    assert.match(row.detail, /(?:sparks|flame) \(fire\).*expected core/);
  }
});

test('material-order adds no check to an undeclared effect', () => {
  assert.deepEqual(check(fx => fx.sprites({ ...mark, color: ['secondary', 'core'] })), []);
});
