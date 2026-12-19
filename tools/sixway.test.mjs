import assert from 'node:assert/strict';
import test from 'node:test';
import { compareSheets } from './sixway.mjs';

test('directional matter follows colour, depth and rotated axes in gl2 and three, with exact lights-off fallback', async () => {
  const { stats } = await compareSheets(true);
  assert.deepEqual(stats.map(row => row.backend), ['gl2', 'three']);
  for (const row of stats) {
    assert.equal(row.error, 0);
    assert.equal(row.offDelta, 0);
    if (row.backend === 'gl2') assert.equal(row.yDownDelta, 0);
    // Half a turn of both the lamp and sprite, compared after reversing pixel order.
    assert.ok(row.rotationDelta < 100, JSON.stringify(row));
    const [[warmRed, warmBlue], [coolRed, coolBlue]] = row.sums;
    assert.ok(warmRed > warmBlue && coolBlue > coolRed);
    assert.ok(row.frontBack > 100000 && row.sceneDelta > 100000);
  }
});
