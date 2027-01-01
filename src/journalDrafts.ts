export type JournalField = 'inventory' | 'notes';
type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function storageKey(characterId: string, field: JournalField): string {
  return `dicegoblinz/journal/${field}/${characterId}`;
}

export class JournalDrafts {
  #storage: () => DraftStorage;
  #unstored = new Map<string, string | null>();

  constructor(storage: () => DraftStorage = () => sessionStorage) {
    this.#storage = storage;
  }

  get(characterId: string, field: JournalField): { text: string | null; stored: boolean } {
    const key = storageKey(characterId, field);
    const unstored = this.#unstored.get(key);
    if (unstored !== undefined) return { text: unstored, stored: false };
    try {
      return { text: this.#storage().getItem(key), stored: true };
    } catch {
      return { text: null, stored: false };
    }
  }

  set(characterId: string, field: JournalField, text: string | null): boolean {
    const key = storageKey(characterId, field);
    try {
      const storage = this.#storage();
      if (text === null) storage.removeItem(key);
      else storage.setItem(key, text);
      this.#unstored.delete(key);
      return true;
    } catch {
      this.#unstored.set(key, text);
      return false;
    }
  }

  clearSaved(characterId: string, field: JournalField, savedText: string): void {
    if (this.get(characterId, field).text === savedText) this.set(characterId, field, null);
  }
}
