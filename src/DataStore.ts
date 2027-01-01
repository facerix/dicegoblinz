// singleton class to manage the user's data

import { v4WithTimestamp } from '/src/uuid.js';

/**
 * Minimum shape of a record. Apps consuming this template are expected to
 * extend it with their own fields; the store doesn't care what else lives on
 * the object, only that every record has an id.
 */
export interface DataRecord {
  id: string;
  [key: string]: unknown;
}

export type ChangeType = 'init' | 'add' | 'update' | 'delete';

export interface DataStoreChangeDetail {
  items: DataRecord[];
  changeType: ChangeType;
  affectedRecords: DataRecord | DataRecord[] | string[];
}

export const STORAGE_KEY = 'dicegoblinz/items';
export class StorageConflictError extends Error {}

let instance: DataStore | null = null;

class DataStore extends EventTarget {
  #items: DataRecord[] = [];
  #itemsById: Map<string, DataRecord> = new Map();
  #storedJson: string | null = null;

  constructor() {
    if (instance) {
      throw new Error('New instance cannot be created!!');
    }
    super();

    // Singleton: cache `this` so a second `new DataStore()` throws above.
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    instance = this;
  }

  #loadRecordsFromJson(json: string): DataRecord[] {
    const records: unknown = JSON.parse(json);
    if (!Array.isArray(records)) throw new Error('Expected a list of stored records.');
    return records.map(item => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error('Invalid stored record.');
      }
      return { ...item, id: item.id || v4WithTimestamp() } as DataRecord;
    });
  }

  async init(): Promise<void> {
    const json = window.localStorage.getItem(STORAGE_KEY);
    const items = this.#loadRecordsFromJson(json ?? '[]');
    this.#setItems(items, json);

    setTimeout(() => {
      this.#emitChangeEvent('init', ['*']);
    }, 0);
  }

  import(jsonData: string): void {
    const newItems = this.#loadRecordsFromJson(jsonData);
    this.#commit([...newItems, ...this.#items]);

    setTimeout(() => {
      this.#emitChangeEvent('init', ['*']);
    }, 0);
  }

  #commit(items: DataRecord[]): void {
    if (window.localStorage.getItem(STORAGE_KEY) !== this.#storedJson) {
      throw new StorageConflictError('The saved records changed in another tab.');
    }
    const json = JSON.stringify(items);
    window.localStorage.setItem(STORAGE_KEY, json);
    this.#setItems(items, json);
  }

  #emitChangeEvent(
    changeType: ChangeType,
    affectedRecords: DataStoreChangeDetail['affectedRecords']
  ): void {
    const changeEvent = new CustomEvent<DataStoreChangeDetail>('change', {
      detail: {
        items: this.#items,
        changeType,
        affectedRecords,
      },
    });
    this.dispatchEvent(changeEvent);
  }

  #setItems(items: DataRecord[], storedJson: string | null): void {
    this.#items = items;
    this.#itemsById = new Map(items.map(item => [item.id, item]));
    this.#storedJson = storedJson;
  }

  get items(): DataRecord[] {
    return this.#items;
  }

  getItemById(id: string): DataRecord | undefined {
    return this.#itemsById.get(id);
  }

  addItem(record: DataRecord): void {
    const id = v4WithTimestamp();
    this.#commit([{ ...record, id }, ...this.#items]);
    record.id = id;
    this.#emitChangeEvent('add', record);
  }

  updateItem(record: DataRecord): void {
    const index = this.#items.findIndex(rec => rec.id === record.id);
    if (index > -1) {
      const items = this.#items.slice();
      items[index] = record;
      this.#commit(items);
      this.#emitChangeEvent('update', record);
    }
  }

  deleteItem(id: string): void {
    if (this.#itemsById.has(id)) {
      this.#commit(this.#items.filter(r => r.id !== id));
      this.#emitChangeEvent('delete', [id]);
    }
  }
}

const singleton = Object.freeze(new DataStore());

export default singleton;
