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
  dateGroupLabel,
  buildListLayout,
  filterFilesByQuery,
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

test('dateGroupLabel buckets timestamps into Today, Yesterday, 7/30 days, month, and year', () => {
  const now = new Date(2026, 11, 29, 15, 0, 0); // Dec 29, 2026 3pm
  const DAY = 86400000;
  const startOfToday = new Date(2026, 11, 29, 0, 0, 0).getTime();

  assert.equal(dateGroupLabel(startOfToday + 3600000, now), 'Today');
  assert.equal(dateGroupLabel(startOfToday - 1000, now), 'Yesterday');
  assert.equal(dateGroupLabel(startOfToday - 4 * DAY, now), 'Previous 7 Days');
  assert.equal(dateGroupLabel(startOfToday - 15 * DAY, now), 'Previous 30 Days');
  assert.equal(dateGroupLabel(new Date(2026, 9, 10).getTime(), now), 'October');
  assert.equal(dateGroupLabel(new Date(2025, 5, 1).getTime(), now), '2025');
});

test('buildListLayout inserts Pinned and date headers with exact virtualized coordinates', () => {
  const now = new Date(2026, 11, 29, 15, 0, 0);
  const startOfToday = new Date(2026, 11, 29, 0, 0, 0).getTime();
  const DAY = 86400000;
  const files = [
    { path: 'pin.md', stat: { mtime: startOfToday - 10 * DAY, ctime: startOfToday - 10 * DAY } },
    { path: 'today.md', stat: { mtime: startOfToday + 1000, ctime: startOfToday + 1000 } },
    { path: 'yest.md', stat: { mtime: startOfToday - 1000, ctime: startOfToday - 1000 } },
  ];

  const layout = buildListLayout(files, {
    pinnedSet: new Set(['pin.md']),
    groupByDate: true,
    sortOrder: 'modified-desc',
    selectionType: 'folder',
    rowH: 60,
    groupH: 32,
    now,
  });

  assert.deepEqual(
    layout.entries.map((e) => (e.type === 'header' ? `H:${e.label}@${e.top}` : `F:${e.file.path}@${e.top}:${e.lastInGroup}`)),
    [
      'H:Pinned@0',
      'F:pin.md@32:true',
      'H:Today@92',
      'F:today.md@124:true',
      'H:Yesterday@184',
      'F:yest.md@216:false',
    ],
  );
  assert.deepEqual(layout.fileTops, [32, 124, 216]);
  assert.equal(layout.totalH, 276);

  // Disabled or Recent/Starred omits group headers completely.
  const flat = buildListLayout(files, {
    pinnedSet: new Set(['pin.md']),
    groupByDate: false,
    sortOrder: 'modified-desc',
    selectionType: 'folder',
    rowH: 60,
    groupH: 32,
    now,
  });
  assert.equal(flat.entries.every((e) => e.type === 'file'), true);
  assert.deepEqual(flat.fileTops, [0, 60, 120]);
  assert.equal(flat.totalH, 180);
});

test('filterFilesByQuery matches words and quoted phrases across titles and cached previews', () => {
  const files = [
    { path: 'a.md', basename: 'Credit Cards Summary' },
    { path: 'b.md', basename: 'Monthly Budget' },
    { path: 'c.md', basename: 'Trip Notes' },
  ];
  const previews = new Map([
    ['b.md', { mtime: 1, text: 'Track credit card payments and rent' }],
    ['c.md', { mtime: 1, text: 'Flights and hotel confirmation' }],
  ]);

  assert.deepEqual(filterFilesByQuery(files, '', previews).map((f) => f.path), ['a.md', 'b.md', 'c.md']);
  assert.deepEqual(filterFilesByQuery(files, 'credit', previews).map((f) => f.path), ['a.md', 'b.md']);
  assert.deepEqual(filterFilesByQuery(files, '"credit card" rent', previews).map((f) => f.path), ['b.md']);
  assert.deepEqual(filterFilesByQuery(files, 'hotel', previews).map((f) => f.path), ['c.md']);
  assert.deepEqual(filterFilesByQuery(files, 'nonexistent', previews).map((f) => f.path), []);
});
