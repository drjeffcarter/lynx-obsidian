'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  sortFoldersWithOrder,
  reorderNames,
  remapFolderOrder,
  pruneFolderOrder,
  recordRecent,
  pinnedFirst,
  dedupeNestedTags,
} = require('./load');

test('sortFoldersWithOrder falls back to alphabetical when no custom order exists', () => {
  const folders = [{ name: 'Zebra' }, { name: 'Alpha' }, { name: 'Beta' }];
  assert.deepEqual(sortFoldersWithOrder(folders, null).map((f) => f.name), ['Alpha', 'Beta', 'Zebra']);
});

test('sortFoldersWithOrder respects custom order and appends unordered folders alphabetically', () => {
  const folders = [{ name: 'Alpha' }, { name: 'Zebra' }, { name: 'Beta' }, { name: 'Delta' }];
  const sorted = sortFoldersWithOrder(folders, ['Zebra', 'Beta']);
  assert.deepEqual(sorted.map((f) => f.name), ['Zebra', 'Beta', 'Alpha', 'Delta']);
});

test('reorderNames places dragged item before or after target', () => {
  const names = ['Inbox', 'Projects', 'Areas', 'Archive'];
  assert.deepEqual(reorderNames(names, 'Archive', 'Inbox', 'before'), ['Archive', 'Inbox', 'Projects', 'Areas']);
  assert.deepEqual(reorderNames(names, 'Inbox', 'Areas', 'after'), ['Projects', 'Areas', 'Inbox', 'Archive']);
  assert.deepEqual(reorderNames(names, 'Projects', 'Projects', 'before'), names);
});

test('remapFolderOrder keeps sibling and nested orders intact on rename or move', () => {
  const order = {
    '': ['Work', 'Personal'],
    Work: ['Active', 'Someday'],
    'Work/Active': ['Q2', 'Q1'],
  };
  assert.equal(remapFolderOrder(order, 'Work', 'Projects'), true);
  assert.deepEqual(order, {
    '': ['Projects', 'Personal'],
    Projects: ['Active', 'Someday'],
    'Projects/Active': ['Q2', 'Q1'],
  });

  // Moving a subfolder to a different parent removes it from the old parent's order.
  assert.equal(remapFolderOrder(order, 'Projects/Someday', 'Personal/Someday'), true);
  assert.deepEqual(order.Projects, ['Active']);
});

test('pruneFolderOrder removes deleted folder keys and sibling entries', () => {
  const order = {
    '': ['Work', 'Personal'],
    Work: ['Active'],
    'Work/Active': ['Sub'],
  };
  assert.equal(pruneFolderOrder(order, 'Work'), true);
  assert.deepEqual(order, { '': ['Personal'] });
});

test('recordRecent prepends, deduplicates, and caps at 5 entries', () => {
  let list = [];
  for (const p of ['a.md', 'b.md', 'c.md', 'd.md', 'e.md', 'f.md']) {
    list = recordRecent(list, p);
  }
  assert.deepEqual(list, ['f.md', 'e.md', 'd.md', 'c.md', 'b.md']);
  list = recordRecent(list, 'd.md');
  assert.deepEqual(list, ['d.md', 'f.md', 'e.md', 'c.md', 'b.md']);
});

test('pinnedFirst keeps pinned notes at top in their custom dragged order', () => {
  const files = [
    { path: 'a.md' },
    { path: 'b.md' },
    { path: 'c.md' },
    { path: 'd.md' },
  ];
  const ordered = pinnedFirst(files, ['d.md', 'b.md']);
  assert.deepEqual(ordered.map((f) => f.path), ['d.md', 'b.md', 'a.md', 'c.md']);

  const reordered = pinnedFirst(files, reorderNames(['d.md', 'b.md'], 'b.md', 'd.md', 'before'));
  assert.deepEqual(reordered.map((f) => f.path), ['b.md', 'd.md', 'a.md', 'c.md']);
});

test('dedupeNestedTags drops child tags covered by a selected parent tag', () => {
  assert.deepEqual(
    dedupeNestedTags(['work', 'work/2026', 'work/2026/q1', 'workshop', 'personal']),
    ['work', 'workshop', 'personal'],
  );
});
