import assert from 'node:assert/strict';
import { test } from 'node:test';
import DataStore from '../../src/DataStore.ts';
import { STORAGE_KEY, StorageConflictError } from '../../src/DataStore.ts';

test('the store retains persisted data on corruption, concurrent changes, and failed writes', async () => {
  const localStorage = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => localStorage.get(key) ?? null,
        setItem: (key: string, value: string) => localStorage.set(key, value),
      },
    },
  });
  const storage = window.localStorage;
  storage.setItem(STORAGE_KEY, 'invalid JSON');
  await assert.rejects(DataStore.init());
  assert.equal(storage.getItem(STORAGE_KEY), 'invalid JSON');

  storage.setItem(STORAGE_KEY, '[{"id":"nyx","hp":24}]');
  await DataStore.init();
  const nyx = DataStore.getItemById('nyx');
  assert.equal(nyx?.hp, 24);

  storage.setItem(STORAGE_KEY, '[{"id":"nyx","hp":23}]');
  assert.throws(() => DataStore.updateItem({ id: 'nyx', hp: 15 }), StorageConflictError);
  assert.equal(storage.getItem(STORAGE_KEY), '[{"id":"nyx","hp":23}]');

  await DataStore.init();
  storage.setItem = () => {
    throw new Error('Quota exceeded');
  };
  assert.throws(() => DataStore.deleteItem('nyx'), /Quota exceeded/);
  assert.equal(DataStore.getItemById('nyx')?.hp, 23);
});
