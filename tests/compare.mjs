// Exercise the actual browser binary against the original render specifications.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

const read = path => fs.readFile(new URL('../' + path, import.meta.url));
const db = JSON.parse(await read('docs/still-hours/catalog.json'));
const source = (await read('tools/render/original/render.txt')).toString().trim().split('\n');
const {instance} = await WebAssembly.instantiate(await read('docs/assets/compare.wasm'), {
  wasi_snapshot_preview1: {
    random_get(pointer, size) {
      webcrypto.getRandomValues(new Uint8Array(instance.exports.memory.buffer, pointer, size));
      return 0;
    }
  }
});
const api = instance.exports;
api._initialize();
const inks = new Uint32Array(api.memory.buffer, api.prepare(), 9);
const width = 48;
const size = width * width * 5 / 8 * 3;
for (const [index, spec] of source.entries()) {
  const [id, seed, night, water, wood, ...colors] = spec.split(' ');
  const row = db.palettes[index];
  assert.equal(row.id, id);
  assert.equal(row.seed, Number(seed));
  assert.equal(row.theme === 'Nightfall', night === '1');
  assert.equal(index % 3 !== 1 || row.theme === 'Open water', water === '1');
  assert.equal(row.theme === 'Rain garden', wood === '1');
  assert.deepEqual(row.colors.map(c => c.hex.slice(1)), colors);
  assert(colors.length <= inks.length);
  const flags = Number(night) + 2 * water + 4 * wood;
  function render(mode, order) {
    inks.set(order.map(hex => parseInt(hex, 16)));
    const start = api.render(mode, width, row.seed, flags, order.length);
    assert(start > 0);
    return Buffer.from(api.memory.buffer.slice(start, start + size));
  }
  for (let mode = 0; mode < 9; mode++) {
    const initial = render(mode, colors);
    const rotated = render(mode, [...colors.slice(1), colors[0]]);
    assert(!initial.equals(rotated), id + ' mode ' + mode + ' did not change');
  }
}
console.log('Verified role changes in',source.length * 9,'scene and palette combinations.');
