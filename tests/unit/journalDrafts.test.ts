import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JournalDrafts } from '../../src/journalDrafts.ts';

function sessionStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

test('recovers drafts by character and field after reload, including an empty draft', () => {
  const storage = sessionStorage();
  const drafts = new JournalDrafts(() => storage);
  drafts.set('asha', 'notes', 'A new clue');
  drafts.set('asha', 'inventory', '');
  drafts.set('nyx', 'notes', 'Different notes');

  const reloaded = new JournalDrafts(() => storage);
  assert.deepEqual(reloaded.get('asha', 'notes'), { text: 'A new clue', stored: true });
  assert.equal(reloaded.get('asha', 'inventory').text, '');
  assert.equal(reloaded.get('nyx', 'notes').text, 'Different notes');
  assert.equal(reloaded.get('nyx', 'inventory').text, null);
});

test('clears the saved draft and retains any newer edits', () => {
  const storage = sessionStorage();
  const drafts = new JournalDrafts(() => storage);
  drafts.set('asha', 'notes', 'Newer text');
  drafts.clearSaved('asha', 'notes', 'Earlier text');
  assert.equal(drafts.get('asha', 'notes').text, 'Newer text');

  drafts.clearSaved('asha', 'notes', 'Newer text');
  assert.equal(new JournalDrafts(() => storage).get('asha', 'notes').text, null);
});

test('keeps an in-memory draft when session storage rejects a write', () => {
  const storage = sessionStorage();
  const drafts = new JournalDrafts(() => storage);
  drafts.set('asha', 'notes', 'Previously stored');
  storage.setItem = () => {
    throw new Error('Quota exceeded');
  };

  assert.equal(drafts.set('asha', 'notes', 'Current text'), false);
  assert.deepEqual(drafts.get('asha', 'notes'), { text: 'Current text', stored: false });
  drafts.clearSaved('asha', 'notes', 'Current text');
  assert.equal(drafts.get('asha', 'notes').text, null);
});
