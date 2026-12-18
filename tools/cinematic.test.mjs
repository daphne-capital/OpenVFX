import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sheetOf } from '../core/flipbook.ts';
import { makeTheme, mixThemes, themeFrom } from '../core/mix.ts';
import { resolveLook } from '../core/resolve.ts';
import { mergeStyles, styledLook } from '../core/style.ts';
import { loadThemeSheets } from '../hosts/canvas.ts';
import { cinematic } from '../themes/cinematic.ts';
import { neon, THEMES } from '../themes/index.ts';
import { matrix } from './render.mjs';
import { previewThemes } from './stage/themes.ts';

test('explicit previews only; without installed pictures the theme still draws marks', async () => {
  assert.ok(previewThemes.includes(cinematic));
  assert.ok(!matrix('explosion.blast', { elemental: true }, THEMES).some(row => row.theme === 'cinematic'));
  const look = resolveLook(cinematic, null);
  assert.equal(look.sprites.puff, 'smoke');
  assert.equal(look.sprites.flare, 'glow');
  assert.equal(look.pictures, undefined);
  assert.notDeepEqual(resolveLook(cinematic, null, 'light').rgb.core, look.rgb.core);
  assert.deepEqual(await loadThemeSheets(neon), {});
});

test('sheet names and HDR follow the nearer theme, are copied, and can be overridden', () => {
  for (const t of [makeTheme(cinematic, { hue: 10 }), mixThemes(neon, cinematic, 0.7), themeFrom(7, [cinematic])]) {
    assert.deepEqual(t.sheets, { puff: 'puff', flare: 'flame' });
    assert.notEqual(t.sheets, cinematic.sheets);
    assert.equal(t.hdr, 1);
  }
  const other = mixThemes(neon, cinematic, 0.3);
  assert.equal(other.hdr, undefined);
  assert.equal(other.sheets, undefined);
  const off = makeTheme(cinematic, { sheets: {}, hdr: 0 });
  assert.deepEqual(off.sheets, {});
  assert.equal(off.hdr, 0);
  assert.notEqual(off.id, makeTheme(cinematic, {}).id);
});

test('load each preset once; a missing sheet falls back independently; a play may replace a picture', async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'Image', previous);
    else delete globalThis.Image;
  });
  globalThis.Image = class { async decode() {} };
  const fetch = t.mock.method(globalThis, 'fetch', async url => url.endsWith('/flame.json')
    ? Response.json({ preset: 'flame', grid: { columns: 2, rows: 2 }, frames: 4, loop: true })
    : new Response(null, { status: 404 }));
  const failures = [];
  const shapes = await loadThemeSheets({ ...cinematic, sheets: { ...cinematic.sheets, spark: 'flame' } }, '/s/', name => failures.push(name));
  assert.deepEqual(failures, ['puff']);
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(shapes.puff, undefined);
  assert.equal(shapes.flare, shapes.spark);
  assert.equal(shapes.flare.image.src, '/s/flame.png');
  assert.equal(shapes.flare.matter, true);
  assert.equal(shapes.flare.randomStart, true);
  assert.equal(shapes.flare.frames, 4);
  assert.equal(mergeStyles([{ shapes }, { shapes: { flare: 'star' } }]).pictures.flare, undefined);
});

test('matter uses the styled palette for every colour input on either backdrop', () => {
  const puff = { matter: true, image: {} };
  for (const backdrop of ['dark', 'light']) {
    const base = resolveLook(cinematic, null, backdrop);
    for (const style of [{ colors: '#00ff33' }, { colors: ['#aabbcc', '#3322ff'] }, { colors: { primary: '#ec4592' } },
      { colors: [{ at: 0, color: '#00ff00' }, { at: 1, color: '#0000ff' }] }, { hue: 80 }, { saturation: 0 }, { brightness: 0.5 }]) {
      const look = styledLook(base, mergeStyles([{ shapes: { puff } }, style]));
      const sheet = sheetOf(look.pictures.puff, look);
      assert.equal(sheet.palette, look.rgb);
      assert.notDeepEqual(sheet.palette, base.rgb);
    }
  }
});
