import DataStore, { STORAGE_KEY, StorageConflictError } from '/src/DataStore.js';
import { CharacterEntries } from '/src/characterEntries.js';
import { h } from '/src/domUtils.js';
import {
  ABILITIES,
  ANCESTRIES,
  CLASSES,
  CharacterEditError,
  SKILLS,
  abilityModifier,
  adjustHitPoints,
  ancestryHasSubtype,
  characterBackgroundImage,
  characterTitle,
  customBackgroundImage,
  isCharacter,
  newCharacter,
  picklistOptions,
  proficiencyBonus,
  sampleCharacter,
  savingThrowBonus,
  skillBonus,
  subclassesForClass,
} from '/src/characters.js';
import type { Ability, Character, SavingThrow, Skill } from '/src/characters.js';
import { formatModifier } from '/src/dice.js';
import type { DiceFormula } from '/src/dice.js';
import { JournalDrafts } from '/src/journalDrafts.js';
import type { JournalField } from '/src/journalDrafts.js';
import { button, icon, labelInput, required, showCharacterDialog } from '/src/ui.js';
import type { Icon } from '/src/ui.js';

const ABILITY_KEYS = Object.keys(ABILITIES) as Ability[];
const SKILL_NAMES = Object.keys(SKILLS) as Skill[];
const SEED_KEY = 'dicegoblinz/initialized';
const ACTIVE_KEY = 'dicegoblinz/character';
const MAX_BACKGROUND_EDGE = 1600;
const SHEET_TABS = {
  Overview: 'list',
  Features: 'bolt',
  Spells: 'book',
  Inventory: 'bag',
  Notes: 'book',
} as const;
type SheetTab = keyof typeof SHEET_TABS;

async function prepareBackgroundImage(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_BACKGROUND_EDGE / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = h('canvas', { width, height });
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create a canvas for the background image.');
    context.fillStyle = '#11171f';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    image.close();
  }
}

function selectOptions(
  emptyLabel: string,
  values: readonly string[],
  selectedValue: string
): HTMLOptionElement[] {
  return [
    h('option', {
      value: '',
      textContent: emptyLabel,
      selected: selectedValue === '',
      disabled: true,
    }),
    ...values.map(value =>
      h('option', { value, textContent: value, selected: value === selectedValue })
    ),
  ];
}

function edited<T>(original: T, draft: T, latest: T): T {
  return original === draft ? latest : draft;
}

function mergeIdentity(original: Character, draft: Character, latest: Character): Character {
  const maxHp = edited(original.maxHp, draft.maxHp, latest.maxHp);
  const abilities = { ...latest.abilities };
  const savingThrows = { ...latest.savingThrows };
  for (const ability of ABILITY_KEYS) {
    abilities[ability] = edited(
      original.abilities[ability],
      draft.abilities[ability],
      latest.abilities[ability]
    );
    const before = original.savingThrows?.[ability];
    const next = draft.savingThrows?.[ability];
    const current = latest.savingThrows?.[ability];
    savingThrows[ability] = {
      proficient: edited(
        before?.proficient ?? false,
        next?.proficient ?? false,
        current?.proficient ?? false
      ),
      adjustment: edited(before?.adjustment ?? 0, next?.adjustment ?? 0, current?.adjustment ?? 0),
    };
  }
  const ancestry = edited(original.ancestry, draft.ancestry, latest.ancestry);
  const role = edited(original.role, draft.role, latest.role);
  return {
    ...latest,
    name: edited(original.name, draft.name, latest.name),
    ancestry,
    ancestrySubtype: ancestryHasSubtype(ancestry)
      ? edited(original.ancestrySubtype ?? '', draft.ancestrySubtype ?? '', latest.ancestrySubtype)
      : '',
    role,
    subclass:
      original.role !== draft.role
        ? (draft.subclass ?? '')
        : edited(original.subclass ?? '', draft.subclass ?? '', latest.subclass),
    level: edited(original.level, draft.level, latest.level),
    hp: Math.min(edited(original.hp, draft.hp, latest.hp), maxHp),
    maxHp,
    armor: edited(original.armor, draft.armor, latest.armor),
    speed: edited(original.speed, draft.speed, latest.speed),
    backgroundImage: edited(
      original.backgroundImage,
      draft.backgroundImage,
      latest.backgroundImage
    ),
    abilities,
    savingThrows,
    proficient: SKILL_NAMES.filter(skill =>
      edited(
        original.proficient.includes(skill),
        draft.proficient.includes(skill),
        latest.proficient.includes(skill)
      )
    ),
  };
}

function statCard(label: string, value: string, symbol: Icon, action?: () => void): HTMLElement {
  const children = [
    h('span', { className: 'stat-label' }, [icon(symbol), document.createTextNode(label)]),
    h('strong', { textContent: value }),
  ];
  return action
    ? h(
        'button',
        {
          className: 'panel stat-card stat-button',
          type: 'button',
          onclick: action,
          title: `Roll ${label.toLowerCase()}`,
          dataset: { sheetRoll: '' },
        },
        children
      )
    : h('div', { className: 'panel stat-card' }, children);
}

export class CharacterSheet {
  #activeId = '';
  #tab: SheetTab = 'Overview';
  #root = required('character-sheet');
  #dialog = required<HTMLDialogElement>('character-dialog');
  #roll: (formula: DiceFormula, label: string) => void;
  #rollPending = false;
  #entries: CharacterEntries;
  #drafts = new JournalDrafts();

  constructor(roll: (formula: DiceFormula, label: string) => void) {
    this.#roll = roll;
    this.#entries = new CharacterEntries(
      this.#dialog,
      (id, change) => this.#change(id, change),
      roll
    );
    required('new-character').addEventListener('click', () => this.#edit());
  }

  setRollPending(pending: boolean): void {
    this.#rollPending = pending;
    for (const control of this.#root.querySelectorAll('[data-sheet-roll]')) {
      control.setAttribute('aria-disabled', String(pending));
    }
  }

  #d20(modifier: number, label: string): void {
    this.#roll({ count: 1, sides: 20, modifier }, label);
  }

  get active(): Character | undefined {
    const characters = DataStore.items.filter(isCharacter);
    return characters.find(character => character.id === this.#activeId) ?? characters[0];
  }

  async init(): Promise<void> {
    await this.#withStorageLock(async () => {
      await DataStore.init();
      if (!localStorage.getItem(SEED_KEY)) {
        if (!this.active) DataStore.addItem(sampleCharacter());
        localStorage.setItem(SEED_KEY, '1');
      }
    });
    this.#activeId = localStorage.getItem(ACTIVE_KEY) ?? '';
    DataStore.addEventListener('change', () => this.#render());
    this.#render();
  }

  async #withStorageLock<T>(change: () => T | Promise<T>): Promise<T> {
    return navigator.locks ? navigator.locks.request(STORAGE_KEY, change) : change();
  }

  async #save(change: () => void): Promise<boolean> {
    const error = required('app-error');
    try {
      await this.#withStorageLock(change);
      error.hidden = true;
      return true;
    } catch (cause) {
      if (!(cause instanceof CharacterEditError))
        console.error('Could not save character data:', cause);
      error.textContent =
        cause instanceof StorageConflictError
          ? 'Character data changed in another tab. Copy any unsaved text and reload before editing.'
          : cause instanceof DOMException && cause.name === 'QuotaExceededError'
            ? 'Browser storage is full. Try a smaller background image or remove an existing one.'
            : cause instanceof CharacterEditError
              ? cause.message
              : 'Could not save the character. Check your browser storage settings.';
      error.hidden = false;
      return false;
    }
  }

  #current(id: string): Character {
    const current = DataStore.getItemById(id);
    if (!current || !isCharacter(current))
      throw new CharacterEditError('This character no longer exists.');
    return current;
  }

  #change(id: string, change: (current: Character) => Character): Promise<boolean> {
    return this.#save(() => {
      const current = this.#current(id);
      const updated = change(current);
      if (updated !== current) DataStore.updateItem(updated);
    });
  }

  #render(): void {
    const characters = DataStore.items.filter(isCharacter);
    const character = this.active;
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset.focus;
    required('character-count').textContent =
      `${characters.length} ${characters.length === 1 ? 'character' : 'characters'}`;
    if (!character) {
      this.#root.replaceChildren(
        h('div', { className: 'panel empty-sheet' }, [
          icon('book'),
          h('h2', { textContent: 'Your character roster is empty' }),
          button('Create a character', 'button primary', () => this.#edit(), 'plus'),
        ])
      );
      return;
    }

    const select = h(
      'select',
      { className: 'character-select', ariaLabel: 'Switch character' },
      characters.map(item =>
        h('option', { value: item.id, textContent: item.name, selected: item.id === character.id })
      )
    );
    select.dataset.focus = 'switch-character';
    select.addEventListener('change', () => {
      this.#activeId = select.value;
      this.#tab = 'Overview';
      void this.#save(() => localStorage.setItem(ACTIVE_KEY, this.#activeId));
      this.#render();
    });

    const edit = button(
      'Edit sheet',
      'button subtle edit-button',
      () => this.#edit(character),
      'edit'
    );
    edit.dataset.focus = 'edit';
    const hero = h('div', { className: 'character-hero' }, [
      h('div', { className: 'hero-top' }, [select, edit]),
      h('div', { className: 'hero-identity' }, [
        h('p', {
          className: 'small-label hero-kicker',
          textContent: character.sample ? 'Sample character' : 'Character sheet',
        }),
        h('h2', { textContent: character.name }),
        h('p', { className: 'character-title', textContent: characterTitle(character) }),
      ]),
    ]);
    const backgroundImage = characterBackgroundImage(character);
    if (backgroundImage) {
      hero.prepend(h('img', { className: 'hero-background', alt: '', src: backgroundImage }));
    }

    const tabs = h('nav', { className: 'sheet-tabs', ariaLabel: 'Sheet sections' });
    for (const name of Object.keys(SHEET_TABS) as SheetTab[]) {
      const tab = button(
        name,
        'sheet-tab',
        () => {
          this.#tab = name;
          this.#render();
        },
        SHEET_TABS[name]
      );
      tab.dataset.focus = name;
      if (this.#tab === name) tab.setAttribute('aria-current', 'true');
      tabs.append(tab);
    }

    const contents = {
      Overview: () => this.#overview(character),
      Features: () => this.#entries.features(character),
      Spells: () => this.#entries.spells(character),
      Inventory: () => [this.#journal(character, 'inventory')],
      Notes: () => [this.#journal(character, 'notes')],
    }[this.#tab]();

    this.#root.replaceChildren(hero, this.#abilities(character), tabs, ...contents);
    this.setRollPending(this.#rollPending);
    if (focusKey) {
      [...this.#root.querySelectorAll<HTMLElement>('[data-focus]')]
        .find(node => node.dataset.focus === focusKey)
        ?.focus({ preventScroll: true });
    }
  }

  #abilities(character: Character): HTMLElement {
    const cards = ABILITY_KEYS.map(ability => {
      const score = character.abilities[ability];
      const modifier = abilityModifier(score);
      const label = ABILITIES[ability];
      const card = h(
        'button',
        {
          type: 'button',
          className: 'ability-card panel',
          title: `Roll ${label}`,
          ariaLabel: `Roll ${label} check, modifier ${formatModifier(modifier)}, score ${score}`,
          onclick: () => this.#d20(modifier, `${label} check`),
          dataset: { sheetRoll: '', focus: `check-${ability}` },
        },
        [
          h('span', { className: 'small-label ability-label', textContent: label }),
          h('strong', { textContent: formatModifier(modifier) }),
          h('span', { className: 'ability-score', textContent: String(score) }),
        ]
      );
      return card;
    });
    return h('section', { className: 'ability-section', ariaLabel: 'Ability scores' }, [
      h('div', { className: 'ability-heading' }, [
        h('h3', { textContent: 'Ability Scores' }),
        h('span', {
          className: 'muted',
          textContent: `Proficiency ${formatModifier(proficiencyBonus(character.level))}`,
        }),
      ]),
      h('div', { className: 'ability-grid' }, cards),
    ]);
  }

  #savingThrows(character: Character): HTMLElement {
    const rows = ABILITY_KEYS.map(ability => {
      const label = `${ABILITIES[ability]} saving throw`;
      const modifier = savingThrowBonus(character, ability);
      const proficient = character.savingThrows?.[ability]?.proficient ?? false;
      return h('li', {}, [
        h(
          'button',
          {
            type: 'button',
            className: 'saving-throw-row',
            ariaLabel: `Roll ${label}, ${formatModifier(modifier)}${proficient ? ', proficient' : ''}`,
            onclick: () => this.#d20(modifier, label),
            dataset: { sheetRoll: '', focus: `save-${ability}` },
          },
          [
            h('span', {
              className: `proficiency-dot${proficient ? ' proficient' : ''}`,
              ariaHidden: 'true',
            }),
            h('span', { textContent: ABILITIES[ability] }),
            h('strong', { textContent: formatModifier(modifier) }),
          ]
        ),
      ]);
    });
    return h('section', { className: 'panel sheet-entries', ariaLabel: 'Saving Throws' }, [
      h('div', { className: 'skills-heading' }, [
        h('h3', { textContent: 'Saving Throws' }),
        h('span', { className: 'muted' }, [
          h('span', { className: 'proficiency-dot proficient', ariaHidden: 'true' }),
          document.createTextNode(' Proficient'),
        ]),
      ]),
      h('ul', { className: 'saving-throw-list' }, rows),
    ]);
  }

  #overview(character: Character): HTMLElement[] {
    const changeHp = (delta: number) =>
      void this.#change(character.id, current => adjustHitPoints(current, delta));
    const less = button('', 'icon-button', () => changeHp(-1), 'minus');
    const more = button('', 'icon-button', () => changeHp(1), 'plus');
    less.setAttribute('aria-label', 'Subtract one hit point');
    more.setAttribute('aria-label', 'Restore one hit point');
    less.dataset.focus = 'hp-minus';
    more.dataset.focus = 'hp-plus';
    const progress = h('progress', {
      className: 'hp-progress',
      max: character.maxHp,
      value: character.hp,
      ariaLabel: 'Hit points',
    });
    const hp = h('div', { className: 'panel stat-card hp-card' }, [
      h('span', { className: 'stat-label' }, [
        icon('heart'),
        document.createTextNode('Hit Points'),
      ]),
      h('div', { className: 'hp-value' }, [
        h('strong', { textContent: String(character.hp) }),
        h('span', { textContent: ` / ${character.maxHp}` }),
        h('div', { className: 'hp-actions' }, [less, more]),
      ]),
      progress,
    ]);

    const initiative = abilityModifier(character.abilities.dex);
    const vitals = h('section', { className: 'vitals-grid', ariaLabel: 'Combat stats' }, [
      hp,
      statCard('Armor Class', String(character.armor), 'shield'),
      statCard('Initiative', formatModifier(initiative), 'bolt', () =>
        this.#d20(initiative, 'Initiative')
      ),
      statCard('Speed', `${character.speed} ft`, 'speed'),
    ]);

    const skillRows = SKILL_NAMES.map(skill => {
      const bonus = skillBonus(character, skill);
      const proficient = character.proficient.includes(skill);
      return h('li', {}, [
        h(
          'button',
          {
            type: 'button',
            className: 'skill-row',
            onclick: () => this.#d20(bonus, skill),
            dataset: { sheetRoll: '', focus: `skill-${skill}` },
            ariaLabel: `Roll ${skill}, ${formatModifier(bonus)}${proficient ? ', proficient' : ''}`,
          },
          [
            h('span', {
              className: `proficiency-dot${proficient ? ' proficient' : ''}`,
              ariaHidden: 'true',
            }),
            h('span', { className: 'skill-name', textContent: skill }),
            h('span', { className: 'skill-ability', textContent: SKILLS[skill].toUpperCase() }),
            h('strong', { textContent: formatModifier(bonus) }),
          ]
        ),
      ]);
    });

    const skills = h('section', { className: 'panel skills-panel' }, [
      h('div', { className: 'skills-heading' }, [
        h('h3', { textContent: 'Skills' }),
        h('span', { className: 'muted' }, [
          h('span', { className: 'proficiency-dot proficient', ariaHidden: 'true' }),
          document.createTextNode(' Proficient'),
        ]),
      ]),
      h('ul', { className: 'skills-list' }, skillRows),
    ]);
    return [vitals, this.#entries.attacks(character), this.#savingThrows(character), skills];
  }

  #journal(character: Character, field: JournalField): HTMLElement {
    const title = field === 'inventory' ? 'Inventory' : 'Notes';
    const draft = this.#drafts.get(character.id, field);
    const input = h('textarea', {
      value: draft.text ?? character[field],
      rows: 6,
      maxLength: 20000,
      ariaLabel: title,
      placeholder:
        field === 'inventory'
          ? 'Track equipment, credits, and supplies…'
          : 'Keep session notes and reminders…',
    });
    const status = h('span', { className: 'muted', role: 'status' });
    const save = h('button', {
      type: 'submit',
      className: 'button primary',
      textContent: `Save ${field}`,
    });
    const form = h(
      'form',
      { className: 'panel journal', dataset: { characterId: character.id, field } },
      [
        h('h3', { textContent: title }),
        input,
        h('div', { className: 'journal-actions' }, [status, save]),
      ]
    );
    const updateDraftStatus = (stored: boolean) => {
      status.textContent =
        input.value === character[field]
          ? ''
          : stored
            ? 'Unsaved draft'
            : 'Unsaved draft. Save before reloading.';
    };
    updateDraftStatus(draft.stored);
    input.addEventListener('input', () => {
      updateDraftStatus(this.#drafts.set(character.id, field, input.value));
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (save.disabled) return;
      const text = input.value;
      save.disabled = input.readOnly = true;
      if (
        await this.#change(character.id, current =>
          current[field] === text ? current : { ...current, [field]: text }
        )
      ) {
        this.#drafts.clearSaved(character.id, field, text);
        const current = this.#root.querySelector<HTMLFormElement>('.journal');
        if (
          current?.dataset.characterId === character.id &&
          current.dataset.field === field &&
          current.querySelector('textarea')?.value === text
        ) {
          const message = current.querySelector<HTMLElement>('[role=status]');
          if (message) message.textContent = 'Saved';
          current.querySelector('button')?.focus();
        }
      }
      save.disabled = input.readOnly = false;
    });
    return form;
  }

  #edit(existing?: Character): void {
    const character = existing ?? newCharacter();
    const name = h('input', {
      name: 'name',
      value: character.name,
      required: true,
      maxLength: 60,
      autofocus: true,
    });
    const currentAncestry = character.ancestry.trim();
    const currentRole = character.role.trim();
    const currentSubclass = (character.subclass ?? '').trim();
    const ancestry = h(
      'select',
      { name: 'ancestry' },
      selectOptions(
        'Select ancestry',
        picklistOptions(ANCESTRIES, currentAncestry),
        currentAncestry
      )
    );
    const ancestrySubtype = h('input', {
      name: 'ancestrySubtype',
      value: character.ancestrySubtype ?? '',
      maxLength: 60,
      placeholder: 'Specify subtype',
    });
    const ancestrySubtypeField = labelInput('Ancestry subtype', ancestrySubtype, 'field-full');
    const syncAncestrySubtype = () => {
      const hasSubtype = ancestryHasSubtype(ancestry.value);
      ancestrySubtypeField.hidden = !hasSubtype;
      ancestrySubtype.disabled = !hasSubtype;
    };
    syncAncestrySubtype();
    ancestry.addEventListener('change', syncAncestrySubtype);

    const role = h(
      'select',
      { name: 'role' },
      selectOptions('Select class', picklistOptions(CLASSES, currentRole), currentRole)
    );
    const subclass = h('select', { name: 'subclass' });
    const syncSubclass = (preferredValue = subclass.value) => {
      const selectedRole = role.value;
      const baseSubclasses = subclassesForClass(selectedRole);
      const preservedCustom = selectedRole === currentRole ? currentSubclass : '';
      const options = picklistOptions(baseSubclasses, preservedCustom);
      const nextValue = options.includes(preferredValue) ? preferredValue : '';
      const emptyLabel = options.length
        ? 'None'
        : selectedRole
          ? 'No subclasses listed'
          : 'Select a class first';
      subclass.replaceChildren(...selectOptions(emptyLabel, options, nextValue));
      subclass.value = nextValue;
      subclass.disabled = options.length === 0;
    };
    syncSubclass(currentSubclass);
    role.addEventListener('change', () => syncSubclass());
    let customBackground = customBackgroundImage(character);
    let backgroundRemoved = false;
    const backgroundFile = h('input', {
      type: 'file',
      accept: 'image/jpeg,image/png,image/webp',
    });
    const removeBackground = button('Remove background', 'button subtle', () => {
      customBackground = null;
      backgroundRemoved = true;
      backgroundFile.value = '';
      backgroundFile.setCustomValidity('');
      removeBackground.hidden = true;
      backgroundFile.focus();
    });
    removeBackground.hidden = !customBackground;
    backgroundFile.addEventListener('change', () => {
      backgroundFile.setCustomValidity('');
      removeBackground.hidden = !customBackground && !backgroundFile.files?.length;
    });
    const number = (key: string, value: number, min: number, max: number) =>
      h('input', {
        name: key,
        type: 'number',
        value: String(value),
        required: true,
        min: String(min),
        max: String(max),
      });
    const level = number('level', character.level, 1, 20);
    const hp = number('hp', character.hp, 0, 999);
    const maxHp = number('maxHp', character.maxHp, 1, 999);
    const armor = number('armor', character.armor, 0, 99);
    const speed = number('speed', character.speed, 0, 999);
    const scores = ABILITY_KEYS.map(key => number(key, character.abilities[key], 1, 30));

    const saveInputs = ABILITY_KEYS.map(ability => {
      const current = character.savingThrows?.[ability];
      const proficient = h('input', { type: 'checkbox', checked: current?.proficient ?? false });
      const adjustment = h('input', {
        type: 'number',
        min: '-999',
        max: '999',
        step: '1',
        value: current?.adjustment ? String(current.adjustment) : '',
        placeholder: '0',
      });
      return { ability, proficient, adjustment };
    });

    const checkboxes = SKILL_NAMES.map(skill =>
      h('input', {
        type: 'checkbox',
        name: 'proficient',
        value: skill,
        checked: character.proficient.includes(skill),
      })
    );
    const save = h('button', {
      type: 'submit',
      className: 'button primary',
      textContent: existing ? 'Save changes' : 'Create character',
    });
    const actions = h('div', { className: 'dialog-actions' }, [
      button('Cancel', 'button subtle', () => this.#dialog.close()),
      save,
    ]);
    if (existing) {
      actions.prepend(
        button('Delete', 'button danger-button', async () => {
          if (!confirm(`Delete ${character.name} from this device?`)) return;
          if (await this.#save(() => DataStore.deleteItem(character.id))) {
            this.#drafts.set(character.id, 'inventory', null);
            this.#drafts.set(character.id, 'notes', null);
            this.#dialog.close();
          } else {
            saveError.textContent = required('app-error').textContent;
            saveError.hidden = false;
          }
        })
      );
    }

    const saveError = h('p', { className: 'field-error', role: 'alert', hidden: true });
    const form = h('form', { className: 'sheet-form', autocomplete: 'off' }, [
      h('div', { className: 'form-grid' }, [
        labelInput('Name', name, 'field-wide'),
        labelInput('Ancestry', ancestry, 'field-wide'),
        ancestrySubtypeField,
        labelInput('Class', role, 'field-wide'),
        labelInput('Subclass', subclass, 'field-wide'),
        labelInput('Level', level),
        labelInput('Current HP', hp),
        labelInput('Maximum HP', maxHp),
        labelInput('Armor Class', armor),
        labelInput('Speed (ft)', speed),
      ]),
      h('div', { className: 'background-field' }, [
        labelInput('Background image', backgroundFile),
        removeBackground,
      ]),
      h('fieldset', {}, [
        h('legend', { textContent: 'Ability scores' }),
        h(
          'div',
          { className: 'form-grid ability-form-grid' },
          ABILITY_KEYS.map((key, index) => labelInput(ABILITIES[key], scores[index]))
        ),
      ]),
      h('fieldset', {}, [
        h('legend', { textContent: 'Saving throw proficiencies' }),
        h(
          'div',
          { className: 'save-settings' },
          saveInputs.map(({ ability, proficient, adjustment }) =>
            h('div', { className: 'save-setting' }, [
              h('label', {}, [proficient, document.createTextNode(ABILITIES[ability])]),
              labelInput(`${ABILITIES[ability]} adjustment`, adjustment),
            ])
          )
        ),
      ]),
      h('fieldset', {}, [
        h('legend', { textContent: 'Skill proficiencies' }),
        h(
          'div',
          { className: 'checkbox-grid' },
          SKILL_NAMES.map((skill, index) =>
            h('label', {}, [checkboxes[index], document.createTextNode(skill)])
          )
        ),
      ]),
      saveError,
      actions,
    ]);
    name.addEventListener('input', () => name.setCustomValidity(''));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (save.disabled) return;
      if (!name.value.trim()) {
        name.setCustomValidity('Enter a character name.');
        name.reportValidity();
        return;
      }
      save.disabled = backgroundFile.disabled = removeBackground.disabled = true;
      const file = backgroundFile.files?.[0];
      const draft: Character = {
        ...character,
        name: name.value.trim(),
        ancestry: ancestry.value.trim(),
        ancestrySubtype: ancestryHasSubtype(ancestry.value) ? ancestrySubtype.value.trim() : '',
        role: role.value.trim(),
        subclass: subclass.value.trim(),
        level: level.valueAsNumber,
        hp: hp.valueAsNumber,
        maxHp: maxHp.valueAsNumber,
        armor: armor.valueAsNumber,
        speed: speed.valueAsNumber,
        backgroundImage: backgroundRemoved ? null : character.backgroundImage,
        abilities: Object.fromEntries(
          ABILITY_KEYS.map((key, index) => [key, scores[index].valueAsNumber])
        ) as Record<Ability, number>,
        savingThrows: Object.fromEntries(
          saveInputs.map(({ ability, proficient, adjustment }) => [
            ability,
            {
              proficient: proficient.checked,
              adjustment: adjustment.value === '' ? 0 : adjustment.valueAsNumber,
            } satisfies SavingThrow,
          ])
        ),
        proficient: SKILL_NAMES.filter((_, index) => checkboxes[index].checked),
      };
      try {
        if (file) draft.backgroundImage = await prepareBackgroundImage(file);
      } catch {
        save.disabled = backgroundFile.disabled = removeBackground.disabled = false;
        if (form.isConnected && this.#dialog.open) {
          backgroundFile.setCustomValidity('Choose a readable JPEG, PNG, or WebP image.');
          backgroundFile.reportValidity();
        }
        return;
      }
      if (!form.isConnected || !this.#dialog.open) return;
      const saved = await this.#save(() => {
        if (!form.isConnected || !this.#dialog.open) return;
        const updated = existing
          ? mergeIdentity(character, draft, this.#current(character.id))
          : { ...draft, hp: Math.min(draft.hp, draft.maxHp) };
        const invalidSave = ABILITY_KEYS.find(
          ability => Math.abs(savingThrowBonus(updated, ability)) > 999
        );
        if (invalidSave)
          throw new CharacterEditError(
            `${ABILITIES[invalidSave]} saving throw must be between −999 and +999.`
          );
        if (existing) {
          DataStore.updateItem(updated);
        } else {
          DataStore.addItem(updated);
          this.#tab = 'Overview';
        }
        this.#activeId = updated.id;
      });
      if (!form.isConnected || !this.#dialog.open) return;
      save.disabled = backgroundFile.disabled = removeBackground.disabled = false;
      if (saved) {
        void this.#save(() => localStorage.setItem(ACTIVE_KEY, this.#activeId));
        this.#dialog.close();
        this.#render();
      } else {
        saveError.textContent = required('app-error').textContent;
        saveError.hidden = false;
      }
    });

    showCharacterDialog(this.#dialog, existing ? 'Edit character' : 'New character', form);
  }
}
