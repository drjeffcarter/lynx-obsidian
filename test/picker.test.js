'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { TagPicker } = require('./load');

/** A picker over notes tagged `tags` (one note each). */
function picker(tags, { exclude = [], hiddenTags = [] } = {}) {
  const files = tags.map((tag, i) => ({ path: `${i}.md`, tag }));
  const app = {
    vault: { getMarkdownFiles: () => files },
    metadataCache: { getFileCache: (f) => ({ tags: [{ tag: `#${f.tag}` }] }) },
  };
  return new TagPicker({ app, settings: { hiddenTags, tagIcons: {} }, isHidden: () => false }, exclude, () => {});
}
const rows = (p, q = '') => p.getSuggestions(q).map((r) => (r.create ? `+${r.create}` : `${'  '.repeat(r.depth)}${r.label}`));

test('the picker lists tags as the sidebar does: alphabetical and nested', () => {
  const p = picker(['work/b', 'art', 'work/a10', 'work/a2', 'zoo']);
  assert.deepEqual(rows(p), ['art', 'work', '  a2', '  a10', '  b', 'zoo']);
});

test('a tag listed without its parent shows its full path', () => {
  assert.deepEqual(rows(picker(['work/admin/tax'], { exclude: ['work/admin'] })), ['work', '  admin/tax']);
  assert.deepEqual(rows(picker(['work/admin']), 'adm'), ['+adm', 'work/admin']);
});

test('an exact match goes first, so Enter picks it', () => {
  assert.deepEqual(rows(picker(['cart', 're', 're/x']), 're'), ['re', '  x']);
  assert.deepEqual(rows(picker(['artful', 'art']), 'art'), ['art', 'artful']);
  assert.deepEqual(rows(picker(['a/cart', 'cart']), 'cart'), ['cart', 'a/cart']);
});

test('hidden tags show only when typed in full; tags on the note never do', () => {
  const p = picker(['secret/x', 'work'], { hiddenTags: ['secret'], exclude: ['work'] });
  assert.deepEqual(rows(p), []);
  assert.deepEqual(rows(p, 'secret'), ['secret']);
  assert.deepEqual(rows(p, 'work'), []);
});
