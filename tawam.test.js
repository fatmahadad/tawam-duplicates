'use strict';

const test = require('node:test');
const assert = require('node:assert');
const Tawam = require('./tawam');

test('only sizes that appear twice go on to be fingerprinted', () => {
  const groups = Tawam.groupBySize([
    { path: 'a.txt', size: 10 },
    { path: 'b.txt', size: 10 },
    { path: 'c.txt', size: 99 },
    { path: 'd.txt', size: 10 }
  ]);
  assert.strictEqual(groups.length, 1);
  assert.strictEqual(groups[0].size, 10);
  assert.strictEqual(groups[0].entries.length, 3);
});

test('bigger sizes come first, because that is where the space is', () => {
  const groups = Tawam.groupBySize([
    { path: 'x1', size: 5 }, { path: 'x2', size: 5 },
    { path: 'y1', size: 900 }, { path: 'y2', size: 900 }
  ]);
  assert.deepStrictEqual(groups.map((g) => g.size), [900, 5]);
});

test('same size but a different fingerprint is not a duplicate', () => {
  const groups = Tawam.groupByHash([
    { path: 'a.jpg', size: 100, hash: 'aaa' },
    { path: 'b.jpg', size: 100, hash: 'bbb' }
  ]);
  assert.strictEqual(groups.length, 0);
});

test('a full report keeps the groups, counts the copies and totals the waste', () => {
  const report = Tawam.findDuplicates([
    { path: 'p/one.pdf', size: 1000, hash: 'h1' },
    { path: 'p/two.pdf', size: 1000, hash: 'h1' },
    { path: 'p/three.pdf', size: 1000, hash: 'h1' },
    { path: 'q/a.png', size: 50, hash: 'h2' },
    { path: 'q/b.png', size: 50, hash: 'h2' },
    { path: 'q/unique.png', size: 70, hash: 'h3' },
    { path: 'q/same-size-different.png', size: 70, hash: 'h4' }
  ]);
  assert.strictEqual(report.scanned, 7);
  assert.strictEqual(report.candidates, 7);
  assert.strictEqual(report.groups.length, 2);
  assert.strictEqual(report.duplicates, 3);
  assert.strictEqual(report.wasted, 1000 * 2 + 50);
});

test('groups are ordered by how much space they waste', () => {
  const report = Tawam.findDuplicates([
    { path: 'small-1', size: 10, hash: 'a' },
    { path: 'small-2', size: 10, hash: 'a' },
    { path: 'big-1', size: 900, hash: 'b' },
    { path: 'big-2', size: 900, hash: 'b' },
    { path: 'big-3', size: 900, hash: 'b' }
  ]);
  assert.deepStrictEqual(report.groups.map((g) => g.size), [900, 10]);
});

test('the suggested keeper is the shallowest, then the shortest path', () => {
  const group = {
    entries: [
      { path: 'backup/2024/photos/cat.jpg' },
      { path: 'photos/cat.jpg' },
      { path: 'photos/cat-copy.jpg' }
    ]
  };
  assert.strictEqual(Tawam.keepIndex(group), 1);
  assert.strictEqual(Tawam.keepIndex({ entries: [{ path: 'only.txt' }] }), 0);
  assert.strictEqual(Tawam.keepIndex({ entries: [] }), -1);
});

test('bytes read the way a person reads them', () => {
  assert.strictEqual(Tawam.formatBytes(900), '900 بايت');
  assert.strictEqual(Tawam.formatBytes(2048), '2 ك.ب');
  assert.strictEqual(Tawam.formatBytes(3 * 1024 * 1024), '3 م.ب');
  assert.strictEqual(Tawam.formatBytes(2.5 * 1024 * 1024 * 1024), '2.5 ج.ب');
});

test('a fingerprint is shown short but stays unique enough to read', () => {
  assert.strictEqual(Tawam.shortHash('9f2c1a77bb31'), '9f2c1a77bb');
  assert.strictEqual(Tawam.shortHash(''), '—');
  assert.strictEqual(Tawam.toHex(new Uint8Array([0, 15, 255]).buffer), '000fff');
});
