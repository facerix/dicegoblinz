import DataStore, { STORAGE_KEY, StorageConflictError } from '/src/DataStore.js';
import { CharacterEntries } from '/src/characterEntries.js';
import { h } from '/src/domUtils.js';
import {
  ABILITIES,
  ANCESTRIES,
  ARMOR_PROFICIENCIES,
  CLASSES,
  CharacterEditError,
  DARK_MATTER_BACKGROUNDS,
  KADE_ACADEMY_BACKGROUNDS,
  NEAR_HUMAN_SUBTYPES,
  SIZES,
  SKILLS,
  STANDARD_BACKGROUNDS,
  WEAPON_PROFICIENCIES,
  abilityModifier,
  adjustHitPoints,
  ancestryDefaultSize,
  ancestryHasSubtype,
  appendStartingEquipment,
  backgroundDetails,
  characterBackgroundDetails,
  characterBackgroundImage,
  characterProficiencies,
  characterSavingThrowProficient,
  characterSize,
  characterTitle,
  classDetails,
  classHitDie,
  classProficiencies,
  classSavingThrows,
  customBackgroundImage,
  defaultToolProficiencies,
  formatStartingEquipment,
  hasCustomBackgroundProficiencies,
  hasCustomProficiencies,
  isCharacter,
  isCharacterBackground,
  isCharacterClass,
  newCharacter,
  normalizeProficiencyList,
  parseProficiencyText,
  picklistOptions,
  proficiencyBonus,
  proficiencyOverride,
  sameProficiencyList,
  sampleCharacter,
  savingThrowBonus,
  skillBonus,
  startingEquipmentFor,
  startingFeaturesFor,
  startingHitPoints,
  subclassesForClass,
  textOverride,
} from '/src/characters.js';
import type {
  Ability,
  Character,
  CharacterSize,
  ClassFeature,
  SavingThrow,
  Skill,
} from '/src/characters.js';
import { v4 } from '/src/uuid.js';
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
const CUSTOM_BACKGROUND_VALUE = '__custom__';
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
  const roleChanged = original.role !== draft.role;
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
    const beforeProficient = characterSavingThrowProficient(original, ability);
    const nextProficient = characterSavingThrowProficient(draft, ability);
    const currentProficient = characterSavingThrowProficient(latest, ability);
    savingThrows[ability] = {
      proficient: roleChanged
        ? nextProficient
        : edited(beforeProficient, nextProficient, currentProficient),
      adjustment: edited(before?.adjustment ?? 0, next?.adjustment ?? 0, current?.adjustment ?? 0),
    };
  }
  const ancestry = edited(original.ancestry, draft.ancestry, latest.ancestry);
  const ancestryChanged = original.ancestry !== draft.ancestry;
  const role = edited(original.role, draft.role, latest.role);
  const originalProficiencies = characterProficiencies(original);
  const draftProficiencies = characterProficiencies(draft);
  const originalBackground = original.background?.trim() ?? '';
  const draftBackground = draft.background?.trim() ?? '';
  const backgroundChanged = originalBackground !== draftBackground;
  const originalBgDetails = characterBackgroundDetails(original);
  const draftBgDetails = characterBackgroundDetails(draft);
  return {
    ...latest,
    name: edited(original.name, draft.name, latest.name),
    ancestry,
    ancestrySubtype: ancestryHasSubtype(ancestry)
      ? edited(original.ancestrySubtype ?? '', draft.ancestrySubtype ?? '', latest.ancestrySubtype)
      : '',
    role,
    subclass: roleChanged
      ? (draft.subclass ?? '')
      : edited(original.subclass ?? '', draft.subclass ?? '', latest.subclass),
    background: backgroundChanged ? draftBackground : (latest.background ?? ''),
    backgroundFeatureName:
      backgroundChanged || originalBgDetails.featureName !== draftBgDetails.featureName
        ? draft.backgroundFeatureName
        : latest.backgroundFeatureName,
    backgroundFeature:
      backgroundChanged || originalBgDetails.feature !== draftBgDetails.feature
        ? draft.backgroundFeature
        : latest.backgroundFeature,
    level: edited(original.level, draft.level, latest.level),
    hp: Math.min(edited(original.hp, draft.hp, latest.hp), maxHp),
    maxHp,
    armor: edited(original.armor, draft.armor, latest.armor),
    size:
      ancestryChanged || characterSize(original) !== characterSize(draft)
        ? draft.size
        : latest.size,
    speed: edited(original.speed, draft.speed, latest.speed),
    inventory: edited(original.inventory, draft.inventory, latest.inventory),
    features: edited(original.features, draft.features, latest.features),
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
    armorProficiencies:
      roleChanged || !sameProficiencyList(originalProficiencies.armor, draftProficiencies.armor)
        ? draft.armorProficiencies
        : latest.armorProficiencies,
    weaponProficiencies:
      roleChanged || !sameProficiencyList(originalProficiencies.weapons, draftProficiencies.weapons)
        ? draft.weaponProficiencies
        : latest.weaponProficiencies,
    toolProficiencies:
      roleChanged ||
      backgroundChanged ||
      !sameProficiencyList(originalBgDetails.tools, draftBgDetails.tools)
        ? draft.toolProficiencies
        : latest.toolProficiencies,
    languages:
      backgroundChanged ||
      !sameProficiencyList(originalBgDetails.languages, draftBgDetails.languages)
        ? draft.languages
        : latest.languages,
  };
}

function statCard(
  label: string,
  value: string,
  symbol: Icon,
  action?: () => void,
  subtitle?: string
): HTMLElement {
  const children = [
    h('span', { className: 'stat-label' }, [icon(symbol), document.createTextNode(label)]),
    h('strong', { textContent: value }),
    ...(subtitle ? [h('span', { className: 'stat-sub muted', textContent: subtitle })] : []),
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
      Features: () => [this.#background(character), ...this.#entries.features(character)],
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
      const proficient = characterSavingThrowProficient(character, ability);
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
      statCard(
        'Size & Speed',
        `${character.speed} ft`,
        'speed',
        undefined,
        characterSize(character)
      ),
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
    return [
      vitals,
      this.#entries.attacks(character),
      this.#savingThrows(character),
      skills,
      this.#proficiencies(character),
    ];
  }

  #proficiencies(character: Character): HTMLElement {
    const { armor, weapons } = characterProficiencies(character);
    const { name: backgroundName, tools, languages } = characterBackgroundDetails(character);
    const custom = hasCustomProficiencies(character) || hasCustomBackgroundProficiencies(character);
    const sources = [
      isCharacterClass(character.role) ? character.role : '',
      isCharacterBackground(backgroundName) ? backgroundName : '',
    ].filter(Boolean);
    const source = sources.length
      ? custom
        ? `${sources.join(' · ')} · Custom`
        : `From ${sources.join(' · ')}`
      : custom
        ? 'Custom'
        : '';

    const tags = (items: readonly string[]) =>
      items.length
        ? h(
            'ul',
            { className: 'proficiency-tags' },
            items.map(item => h('li', { className: 'proficiency-tag', textContent: item }))
          )
        : h('p', { className: 'muted', textContent: 'None' });

    return h('section', { className: 'panel proficiencies-panel', ariaLabel: 'Proficiencies' }, [
      h('div', { className: 'skills-heading' }, [
        h('h3', { textContent: 'Proficiencies' }),
        ...(source ? [h('span', { className: 'muted', textContent: source })] : []),
      ]),
      h('div', { className: 'proficiency-groups' }, [
        h('div', { className: 'proficiency-group' }, [
          h('h4', { className: 'small-label proficiency-label', textContent: 'Armor' }),
          tags(armor),
        ]),
        h('div', { className: 'proficiency-group' }, [
          h('h4', { className: 'small-label proficiency-label', textContent: 'Weapons' }),
          tags(weapons),
        ]),
        h('div', { className: 'proficiency-group' }, [
          h('h4', { className: 'small-label proficiency-label', textContent: 'Tools' }),
          tags(tools),
        ]),
        h('div', { className: 'proficiency-group' }, [
          h('h4', { className: 'small-label proficiency-label', textContent: 'Languages' }),
          tags(languages),
        ]),
      ]),
    ]);
  }

  #background(character: Character): HTMLElement {
    const details = characterBackgroundDetails(character);
    const edit = button('Edit', 'button subtle', () => this.#edit(character), 'edit');
    edit.ariaLabel = 'Edit background';
    edit.dataset.focus = 'background-edit';
    const hasContent = Boolean(details.name || details.featureName || details.feature);
    const heading = details.featureName || details.name;
    const meta = details.featureName && details.name ? details.name : '';
    return h('section', { className: 'panel sheet-entries', ariaLabel: 'Background' }, [
      h('div', { className: 'entry-heading' }, [h('h3', { textContent: 'Background' }), edit]),
      hasContent
        ? h('article', { className: 'sheet-entry' }, [
            h('h4', { className: 'background-feature-title', textContent: heading }),
            ...(meta ? [h('p', { className: 'entry-meta muted', textContent: meta })] : []),
            ...(details.feature
              ? [h('p', { className: 'entry-description', textContent: details.feature })]
              : [
                  h('p', { className: 'muted', textContent: 'No background feature description.' }),
                ]),
          ])
        : h('p', { className: 'muted', textContent: 'No background selected yet.' }),
    ]);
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
    const currentBackground = (character.background ?? '').trim();
    const hasCustomBackground = Boolean(
      currentBackground && !isCharacterBackground(currentBackground)
    );
    const selectedBackgroundOption = hasCustomBackground
      ? CUSTOM_BACKGROUND_VALUE
      : currentBackground;
    const ancestry = h(
      'select',
      { name: 'ancestry' },
      selectOptions(
        'Select ancestry',
        picklistOptions(ANCESTRIES, currentAncestry),
        currentAncestry
      )
    );
    const ancestryField = labelInput('Ancestry', ancestry, 'field-wide');
    const currentAncestrySubtype = ancestryHasSubtype(currentAncestry)
      ? (character.ancestrySubtype ?? '').trim()
      : '';
    const ancestrySubtype = h(
      'select',
      { name: 'ancestrySubtype' },
      selectOptions(
        'Select subtype',
        picklistOptions(NEAR_HUMAN_SUBTYPES, currentAncestrySubtype),
        currentAncestrySubtype
      )
    );
    const ancestrySubtypeField = labelInput('Subtype', ancestrySubtype);
    const syncAncestrySubtype = () => {
      const hasSubtype = ancestryHasSubtype(ancestry.value);
      ancestryField.classList.toggle('field-wide', !hasSubtype);
      ancestrySubtypeField.hidden = !hasSubtype;
      ancestrySubtype.disabled = !hasSubtype;
    };
    syncAncestrySubtype();

    const currentSize = characterSize(character);
    const sizeSelect = h(
      'select',
      { name: 'size' },
      SIZES.map(value =>
        h('option', { value, textContent: value, selected: value === currentSize })
      )
    );
    ancestry.addEventListener('change', () => {
      syncAncestrySubtype();
      sizeSelect.value = ancestryDefaultSize(ancestry.value);
    });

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

    const backgroundSelect = h('select', { name: 'background' }, [
      h('option', {
        value: '',
        textContent: 'None',
        selected: selectedBackgroundOption === '',
      }),
      h(
        'optgroup',
        { label: 'Kade Academy Cadet' },
        KADE_ACADEMY_BACKGROUNDS.map(value =>
          h('option', { value, textContent: value, selected: value === selectedBackgroundOption })
        )
      ),
      h(
        'optgroup',
        { label: 'Dark Matter 5e' },
        DARK_MATTER_BACKGROUNDS.map(value =>
          h('option', { value, textContent: value, selected: value === selectedBackgroundOption })
        )
      ),
      h(
        'optgroup',
        { label: 'Standard 5e' },
        STANDARD_BACKGROUNDS.map(value =>
          h('option', { value, textContent: value, selected: value === selectedBackgroundOption })
        )
      ),
      h('option', {
        value: CUSTOM_BACKGROUND_VALUE,
        textContent: 'Custom…',
        selected: selectedBackgroundOption === CUSTOM_BACKGROUND_VALUE,
      }),
    ]);
    const customBackgroundName = h('input', {
      type: 'text',
      name: 'customBackground',
      value: hasCustomBackground ? currentBackground : '',
      maxLength: 60,
      placeholder: 'e.g. Bounty Hunter, Space Pirate',
    });
    const customBackgroundField = labelInput(
      'Custom background',
      customBackgroundName,
      'field-full'
    );
    const resolvedBackgroundName = () =>
      backgroundSelect.value === CUSTOM_BACKGROUND_VALUE
        ? customBackgroundName.value.trim()
        : backgroundSelect.value;
    const syncCustomBackgroundField = () => {
      const isCustom = backgroundSelect.value === CUSTOM_BACKGROUND_VALUE;
      customBackgroundField.hidden = !isCustom;
      customBackgroundName.disabled = !isCustom;
      if (!isCustom) customBackgroundName.setCustomValidity('');
    };
    syncCustomBackgroundField();
    customBackgroundName.addEventListener('input', () =>
      customBackgroundName.setCustomValidity('')
    );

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
    const conScore = scores[ABILITY_KEYS.indexOf('con')];

    let hpManuallyEdited = false;
    const startingHpNote = h('p', { className: 'muted proficiency-note' });
    const calculateFormStartingHp = (): {
      hitDie: number;
      level: number;
      conMod: number;
      hp: number;
    } | null => {
      const hitDie = classHitDie(role.value);
      if (hitDie === null || !level.validity.valid || !conScore.validity.valid) return null;
      const calculated = startingHitPoints(role.value, conScore.valueAsNumber, level.valueAsNumber);
      if (calculated === null) return null;
      return {
        hitDie,
        level: Math.floor(level.valueAsNumber),
        conMod: abilityModifier(conScore.valueAsNumber),
        hp: calculated,
      };
    };
    const syncStartingHpStatus = () => {
      if (existing) return;
      const calc = calculateFormStartingHp();
      if (!calc) {
        const selectedRole = role.value.trim();
        startingHpNote.textContent = selectedRole
          ? 'Enter a valid level and Constitution to calculate starting HP.'
          : 'Select a class to calculate starting HP from its hit die and Constitution.';
        resetStartingHp.hidden = true;
        return;
      }
      const detail = `${role.value} d${calc.hitDie}, level ${calc.level}, CON ${formatModifier(calc.conMod)}`;
      const matchesCalculated = hp.valueAsNumber === calc.hp && maxHp.valueAsNumber === calc.hp;
      if (hpManuallyEdited && !matchesCalculated) {
        startingHpNote.textContent = `Custom HP (${detail} calculates ${calc.hp}).`;
        resetStartingHp.hidden = false;
      } else {
        startingHpNote.textContent = `Starting HP: ${calc.hp} (${detail}).`;
        resetStartingHp.hidden = true;
      }
    };
    const applyStartingHp = () => {
      if (existing) return;
      const calc = calculateFormStartingHp();
      if (calc && !hpManuallyEdited) {
        hp.value = String(calc.hp);
        maxHp.value = String(calc.hp);
      }
      syncStartingHpStatus();
    };
    const resetStartingHp = button('Reset HP', 'button subtle compact', () => {
      hpManuallyEdited = false;
      applyStartingHp();
      maxHp.focus();
    });
    const startingHpStatus = h('div', { className: 'proficiency-status field-full' }, [
      startingHpNote,
      resetStartingHp,
    ]);
    if (!existing) {
      syncStartingHpStatus();
      const onManualHpInput = () => {
        const calc = calculateFormStartingHp();
        hpManuallyEdited = !(
          calc !== null &&
          hp.valueAsNumber === calc.hp &&
          maxHp.valueAsNumber === calc.hp
        );
        syncStartingHpStatus();
      };
      hp.addEventListener('input', onManualHpInput);
      maxHp.addEventListener('input', onManualHpInput);
      conScore.addEventListener('input', applyStartingHp);
    }

    const saveInputs = ABILITY_KEYS.map(ability => {
      const current = character.savingThrows?.[ability];
      const proficient = h('input', {
        type: 'checkbox',
        checked: characterSavingThrowProficient(character, ability),
      });
      const adjustment = h('input', {
        type: 'number',
        min: '-999',
        max: '999',
        step: '1',
        value: current?.adjustment ? String(current.adjustment) : '',
        placeholder: '0',
        ariaLabel: `${ABILITIES[ability]} saving throw adjustment`,
      });
      return { ability, proficient, adjustment };
    });
    const savingThrowsNote = h('p', { className: 'muted proficiency-note' });
    const syncSavingThrowsStatus = () => {
      const selectedRole = role.value;
      const defaults = classSavingThrows(selectedRole);
      if (!defaults.length) {
        savingThrowsNote.textContent = selectedRole
          ? 'Custom class — choose saving throw proficiencies manually.'
          : 'Select a class to derive its two saving throw proficiencies.';
        resetSavingThrows.hidden = true;
        return;
      }
      const isCustom = saveInputs.some(
        ({ ability, proficient }) => proficient.checked !== defaults.includes(ability)
      );
      savingThrowsNote.textContent = isCustom
        ? `Customized from ${selectedRole} defaults (${defaults.map(a => ABILITIES[a]).join(' and ')}).`
        : `${selectedRole} grants ${defaults.map(a => ABILITIES[a]).join(' and ')} saving throws.`;
      resetSavingThrows.hidden = !isCustom;
    };
    const applyClassSavingThrows = (selectedRole: string) => {
      const defaults = classSavingThrows(selectedRole);
      for (const { ability, proficient } of saveInputs) {
        proficient.checked = defaults.includes(ability);
      }
      syncSavingThrowsStatus();
    };
    const resetSavingThrows = button('Reset saves', 'button subtle compact', () => {
      applyClassSavingThrows(role.value);
      saveInputs[0].proficient.focus();
    });
    syncSavingThrowsStatus();
    for (const { proficient } of saveInputs) {
      proficient.addEventListener('change', syncSavingThrowsStatus);
    }

    const checkboxes = SKILL_NAMES.map(skill =>
      h('input', {
        type: 'checkbox',
        name: 'proficient',
        value: skill,
        checked: character.proficient.includes(skill),
      })
    );
    const skillByName = new Map(SKILL_NAMES.map((skill, index) => [skill, checkboxes[index]]));
    const appliedBackgroundSkills = new Set<Skill>(
      (backgroundDetails(currentBackground)?.skills ?? []).filter(skill =>
        character.proficient.includes(skill)
      )
    );
    for (const [skill, checkbox] of skillByName) {
      checkbox.addEventListener('change', () => appliedBackgroundSkills.delete(skill));
    }
    const formatSkillChoiceList = (options: readonly Skill[]) =>
      options.length === SKILL_NAMES.length ? 'any skill' : options.join(', ');
    const classSkillsNote = h('p', { className: 'muted proficiency-note' });
    const syncClassSkillsNote = () => {
      const details = classDetails(role.value);
      if (!details) {
        classSkillsNote.textContent = '';
        classSkillsNote.hidden = true;
        return;
      }
      const { count, options } = details.skillChoices;
      classSkillsNote.textContent = `${role.value}: choose ${count} from ${formatSkillChoiceList(options)}.`;
      classSkillsNote.hidden = false;
    };
    syncClassSkillsNote();
    const backgroundSkillsNote = h('p', { className: 'muted proficiency-note' });
    const syncBackgroundSkillsNote = () => {
      const name = resolvedBackgroundName();
      const preset = backgroundDetails(name);
      if (!preset || (!preset.skills.length && !preset.skillChoices)) {
        backgroundSkillsNote.textContent = '';
        backgroundSkillsNote.hidden = true;
        return;
      }
      const choiceText = preset.skillChoices
        ? `choose ${preset.skillChoices.count} from ${formatSkillChoiceList(preset.skillChoices.options)}`
        : '';
      backgroundSkillsNote.textContent = preset.skills.length
        ? choiceText
          ? `${name} grants ${preset.skills.join(' and ')}; ${choiceText}.`
          : `${name} grants ${preset.skills.join(' and ')}.`
        : `${name}: ${choiceText}.`;
      backgroundSkillsNote.hidden = false;
    };
    syncBackgroundSkillsNote();

    const initialBackgroundDetails = characterBackgroundDetails(character);
    const toolProficienciesInput = h('input', {
      type: 'text',
      name: 'toolProficiencies',
      value: initialBackgroundDetails.tools.join(', '),
      maxLength: 500,
      placeholder: "e.g. Thieves' tools, Ship maintenance tools",
    });
    const languagesInput = h('input', {
      type: 'text',
      name: 'languages',
      value: initialBackgroundDetails.languages.join(', '),
      maxLength: 500,
      placeholder: 'e.g. Common, Vect, Two of your choice',
    });
    const backgroundFeatureNameInput = h('input', {
      type: 'text',
      name: 'backgroundFeatureName',
      value: initialBackgroundDetails.featureName,
      maxLength: 80,
      placeholder: 'e.g. Criminal Contact, Researcher',
    });
    const backgroundFeatureInput = h('textarea', {
      name: 'backgroundFeature',
      value: initialBackgroundDetails.feature,
      rows: 3,
      maxLength: 2000,
      placeholder: 'Describe your background feature…',
    });
    const backgroundFeatureNote = h('p', { className: 'muted proficiency-note' });
    const backgroundToolsNote = h('p', { className: 'muted proficiency-note' });
    const readFormBackgroundDetails = () => ({
      featureName: backgroundFeatureNameInput.value.trim(),
      feature: backgroundFeatureInput.value.trim(),
      tools: normalizeProficiencyList(parseProficiencyText(toolProficienciesInput.value)),
      languages: normalizeProficiencyList(parseProficiencyText(languagesInput.value)),
    });
    const syncBackgroundStatus = () => {
      const selectedBg = backgroundSelect.value;
      const preset = backgroundDetails(selectedBg);
      const selectedRole = role.value;
      const current = readFormBackgroundDetails();
      if (!preset) {
        const isCustomOption = selectedBg === CUSTOM_BACKGROUND_VALUE;
        backgroundFeatureNote.textContent = isCustomOption
          ? 'Custom background — enter a feature name and description.'
          : 'Select a background to auto-fill its feature.';
        resetBackgroundFeature.hidden = true;
      } else {
        const customFeature =
          current.featureName !== preset.featureName || current.feature !== preset.feature;
        backgroundFeatureNote.textContent = customFeature
          ? `Customized from ${selectedBg} defaults.`
          : `Using ${selectedBg} defaults.`;
        resetBackgroundFeature.hidden = !customFeature;
      }

      const defaultTools = defaultToolProficiencies(selectedRole, selectedBg);
      const defaultLanguages = preset?.languages ?? [];
      const sources = [
        isCharacterClass(selectedRole) ? selectedRole : '',
        preset ? selectedBg : '',
      ].filter(Boolean);
      if (!sources.length) {
        backgroundToolsNote.textContent =
          selectedBg === CUSTOM_BACKGROUND_VALUE
            ? 'Custom background — enter tool proficiencies and languages.'
            : 'Select a class or background to auto-fill tools and languages.';
        resetBackgroundTools.hidden = true;
        return;
      }
      const customTools =
        !sameProficiencyList(current.tools, defaultTools) ||
        !sameProficiencyList(current.languages, defaultLanguages);
      const sourceLabel = sources.join(' · ');
      backgroundToolsNote.textContent = customTools
        ? `Customized from ${sourceLabel} defaults.`
        : `Using ${sourceLabel} defaults.`;
      resetBackgroundTools.hidden = !customTools;
    };
    const applyBackgroundDefaults = (
      selected: string,
      options: { skills?: boolean; feature?: boolean; tools?: boolean }
    ) => {
      const preset = backgroundDetails(selected);
      if (options.skills) {
        for (const skill of appliedBackgroundSkills) {
          const box = skillByName.get(skill);
          if (box) box.checked = false;
        }
        appliedBackgroundSkills.clear();
        for (const skill of preset?.skills ?? []) {
          const box = skillByName.get(skill);
          if (box && !box.checked) {
            box.checked = true;
            appliedBackgroundSkills.add(skill);
          }
        }
      }
      if (options.tools) {
        toolProficienciesInput.value = defaultToolProficiencies(role.value, selected).join(', ');
        languagesInput.value = (preset?.languages ?? []).join(', ');
      }
      if (options.feature) {
        backgroundFeatureNameInput.value = preset?.featureName ?? '';
        backgroundFeatureInput.value = preset?.feature ?? '';
      }
      syncBackgroundSkillsNote();
      syncBackgroundStatus();
    };
    const resetBackgroundFeature = button('Reset feature', 'button subtle compact', () => {
      applyBackgroundDefaults(backgroundSelect.value, { feature: true });
      backgroundFeatureNameInput.focus();
    });
    const resetBackgroundTools = button('Reset tools & languages', 'button subtle compact', () => {
      applyBackgroundDefaults(backgroundSelect.value, { tools: true });
      toolProficienciesInput.focus();
    });
    syncBackgroundStatus();
    for (const input of [
      toolProficienciesInput,
      languagesInput,
      backgroundFeatureNameInput,
      backgroundFeatureInput,
    ]) {
      input.addEventListener('input', syncBackgroundStatus);
    }

    const initialProficiencies = characterProficiencies(character);
    const standardArmorSet = new Set<string>(ARMOR_PROFICIENCIES);
    const standardWeaponSet = new Set<string>(WEAPON_PROFICIENCIES);
    let preservedCustomArmor = initialProficiencies.armor.filter(
      item => !standardArmorSet.has(item)
    );
    const armorCheckboxes = ARMOR_PROFICIENCIES.map(armorType =>
      h('input', {
        type: 'checkbox',
        name: 'armorProficiencies',
        value: armorType,
        checked: initialProficiencies.armor.includes(armorType),
      })
    );
    const weaponCheckboxes = WEAPON_PROFICIENCIES.map(weaponType =>
      h('input', {
        type: 'checkbox',
        name: 'weaponProficiencies',
        value: weaponType,
        checked: initialProficiencies.weapons.includes(weaponType),
      })
    );
    const specificWeapons = h('input', {
      type: 'text',
      name: 'specificWeapons',
      value: initialProficiencies.weapons.filter(item => !standardWeaponSet.has(item)).join(', '),
      maxLength: 500,
      placeholder: 'e.g. Blasters, Shortswords, Rapiers',
    });
    const proficiencyNote = h('p', { className: 'muted proficiency-note' });
    const readFormProficiencies = () => ({
      armor: normalizeProficiencyList(
        [
          ...ARMOR_PROFICIENCIES.filter((_, index) => armorCheckboxes[index].checked),
          ...preservedCustomArmor,
        ],
        ARMOR_PROFICIENCIES
      ),
      weapons: normalizeProficiencyList(
        [
          ...WEAPON_PROFICIENCIES.filter((_, index) => weaponCheckboxes[index].checked),
          ...parseProficiencyText(specificWeapons.value),
        ],
        WEAPON_PROFICIENCIES
      ),
    });
    const syncProficiencyStatus = () => {
      const selectedRole = role.value;
      if (!isCharacterClass(selectedRole)) {
        proficiencyNote.textContent = selectedRole
          ? 'Custom class — set armor and weapon proficiencies manually.'
          : 'Select a class to derive SRD armor and weapon proficiencies.';
        resetProficiencies.hidden = true;
        return;
      }
      const defaults = classProficiencies(selectedRole);
      const current = readFormProficiencies();
      const isCustom =
        !sameProficiencyList(current.armor, defaults.armor) ||
        !sameProficiencyList(current.weapons, defaults.weapons);
      proficiencyNote.textContent = isCustom
        ? `Customized from ${selectedRole} defaults.`
        : `Using ${selectedRole} SRD defaults.`;
      resetProficiencies.hidden = !isCustom;
    };
    const applyClassProficiencies = (selectedRole: string) => {
      const defaults = classProficiencies(selectedRole);
      preservedCustomArmor = [];
      armorCheckboxes.forEach((checkbox, index) => {
        checkbox.checked = defaults.armor.includes(ARMOR_PROFICIENCIES[index]);
      });
      weaponCheckboxes.forEach((checkbox, index) => {
        checkbox.checked = defaults.weapons.includes(WEAPON_PROFICIENCIES[index]);
      });
      specificWeapons.value = defaults.weapons
        .filter(item => !standardWeaponSet.has(item))
        .join(', ');
      syncProficiencyStatus();
    };
    const resetProficiencies = button('Reset to class defaults', 'button subtle compact', () => {
      applyClassProficiencies(role.value);
      armorCheckboxes[0].focus();
    });
    syncProficiencyStatus();

    const startingEquipmentList = h('div', { className: 'starting-equipment-list' });
    const startingEquipmentStatus = h('p', {
      className: 'muted proficiency-note',
      role: 'status',
    });
    const applyStartingOnCreate = h('input', {
      type: 'checkbox',
      name: 'applyStartingEquipment',
      checked: true,
    });
    const applyStartingOnCreateField = h('label', { className: 'starting-equipment-toggle' }, [
      applyStartingOnCreate,
      document.createTextNode('Populate Inventory with starting equipment'),
    ]);
    let stagedInventory: { mode: 'add' | 'replace'; value: string; count: number } | null = null;
    const addStartingButton = button('Add to inventory', 'button subtle compact', () => {
      const { combined } = startingEquipmentFor(role.value, resolvedBackgroundName());
      if (!combined.length) return;
      stagedInventory = {
        mode: 'add',
        value: appendStartingEquipment(character.inventory, combined),
        count: combined.length,
      };
      syncStartingEquipment();
    });
    const replaceStartingButton = button('Replace inventory', 'button subtle compact', () => {
      const { combined } = startingEquipmentFor(role.value, resolvedBackgroundName());
      if (!combined.length) return;
      stagedInventory = {
        mode: 'replace',
        value: formatStartingEquipment(combined),
        count: combined.length,
      };
      syncStartingEquipment();
    });
    const undoStartingButton = button('Undo', 'button text-button', () => {
      stagedInventory = null;
      syncStartingEquipment();
      addStartingButton.focus();
    });
    const existingEquipmentActions = h('div', { className: 'starting-equipment-actions' }, [
      addStartingButton,
      replaceStartingButton,
      undoStartingButton,
    ]);
    const syncStartingEquipment = () => {
      const selectedRole = role.value.trim();
      const selectedBackground = resolvedBackgroundName();
      const { classItems, backgroundItems, combined } = startingEquipmentFor(
        selectedRole,
        selectedBackground
      );
      const rows: HTMLElement[] = [];
      if (classItems.length) {
        rows.push(
          h('div', { className: 'starting-equipment-row' }, [
            h('span', { className: 'small-label proficiency-label', textContent: selectedRole }),
            h('p', { textContent: classItems.join(', ') }),
          ])
        );
      }
      if (backgroundItems.length) {
        rows.push(
          h('div', { className: 'starting-equipment-row' }, [
            h('span', {
              className: 'small-label proficiency-label',
              textContent: selectedBackground,
            }),
            h('p', { textContent: backgroundItems.join(', ') }),
          ])
        );
      }
      if (rows.length) {
        startingEquipmentList.replaceChildren(...rows);
      } else {
        startingEquipmentList.replaceChildren(
          h('p', {
            className: 'muted',
            textContent: 'Select a class or background to preview SRD starting equipment.',
          })
        );
      }

      const hasItems = combined.length > 0;
      if (existing) {
        addStartingButton.disabled = !hasItems;
        replaceStartingButton.disabled = !hasItems;
        undoStartingButton.hidden = !stagedInventory;
        startingEquipmentStatus.textContent = stagedInventory
          ? stagedInventory.mode === 'add'
            ? `Will add ${stagedInventory.count} starting items to Inventory when you save.`
            : `Will replace Inventory with ${stagedInventory.count} starting items when you save.`
          : hasItems
            ? `${combined.length} combined starting items ready to apply to Inventory.`
            : '';
        startingEquipmentStatus.hidden = !startingEquipmentStatus.textContent;
      } else {
        applyStartingOnCreateField.hidden = !hasItems;
        startingEquipmentStatus.textContent =
          hasItems && applyStartingOnCreate.checked
            ? `${combined.length} starting items will be added to Inventory on create.`
            : '';
        startingEquipmentStatus.hidden = !startingEquipmentStatus.textContent;
      }
    };
    syncStartingEquipment();
    applyStartingOnCreate.addEventListener('change', syncStartingEquipment);

    const startingFeaturesPreview = h('div', { className: 'starting-equipment-list' });
    const startingFeaturesStatus = h('p', {
      className: 'muted proficiency-note',
      role: 'status',
    });
    const applyStartingFeaturesOnCreate = h('input', {
      type: 'checkbox',
      name: 'applyStartingFeatures',
      checked: true,
    });
    const applyStartingFeaturesOnCreateField = h(
      'label',
      { className: 'starting-equipment-toggle' },
      [
        applyStartingFeaturesOnCreate,
        document.createTextNode('Add starting features to Features tab'),
      ]
    );
    let stagedFeatures: ClassFeature[] | null = null;
    const missingStartingFeatures = () => {
      const currentLevel = Number.isFinite(level.valueAsNumber) ? level.valueAsNumber : 1;
      const existingNames = new Set(
        (character.features ?? []).map(feature => feature.name.trim().toLowerCase())
      );
      return startingFeaturesFor(
        role.value,
        currentLevel,
        resolvedBackgroundName()
      ).combined.filter(template => !existingNames.has(template.name.trim().toLowerCase()));
    };
    const addStartingFeaturesButton = button(
      'Add missing starting features',
      'button subtle compact',
      () => {
        const missing = missingStartingFeatures();
        if (!missing.length) return;
        stagedFeatures = [
          ...(character.features ?? []),
          ...missing.map(
            (template): ClassFeature => ({
              id: v4(),
              name: template.name,
              description: template.description,
              rolls: template.rolls ? [...template.rolls] : [],
            })
          ),
        ];
        syncStartingFeatures();
      }
    );
    const undoStartingFeaturesButton = button('Undo', 'button text-button', () => {
      stagedFeatures = null;
      syncStartingFeatures();
      addStartingFeaturesButton.focus();
    });
    const existingStartingFeatureActions = h('div', { className: 'starting-equipment-actions' }, [
      addStartingFeaturesButton,
      undoStartingFeaturesButton,
    ]);
    const syncStartingFeatures = () => {
      const selectedRole = role.value.trim();
      const selectedBackground = resolvedBackgroundName();
      const currentLevel = Number.isFinite(level.valueAsNumber) ? level.valueAsNumber : 1;
      const { classFeatures, backgroundFeatures, combined } = startingFeaturesFor(
        selectedRole,
        currentLevel,
        selectedBackground
      );
      const rows: HTMLElement[] = [];
      if (classFeatures.length) {
        rows.push(
          h('div', { className: 'starting-equipment-row' }, [
            h('span', { className: 'small-label proficiency-label', textContent: selectedRole }),
            h('p', { textContent: classFeatures.map(item => item.name).join(', ') }),
          ])
        );
      }
      if (backgroundFeatures.length) {
        rows.push(
          h('div', { className: 'starting-equipment-row' }, [
            h('span', {
              className: 'small-label proficiency-label',
              textContent: selectedBackground,
            }),
            h('p', { textContent: backgroundFeatures.map(item => item.name).join(', ') }),
          ])
        );
      }
      if (rows.length) {
        startingFeaturesPreview.replaceChildren(...rows);
      } else {
        startingFeaturesPreview.replaceChildren(
          h('p', {
            className: 'muted',
            textContent: 'Select a class or background to preview starting features.',
          })
        );
      }
      if (existing) {
        const missing = missingStartingFeatures();
        addStartingFeaturesButton.disabled = missing.length === 0;
        undoStartingFeaturesButton.hidden = !stagedFeatures;
        const addedCount = stagedFeatures
          ? stagedFeatures.length - (character.features?.length ?? 0)
          : 0;
        startingFeaturesStatus.textContent = stagedFeatures
          ? `Will add ${addedCount} starting ${addedCount === 1 ? 'feature' : 'features'} when you save.`
          : combined.length === 0
            ? ''
            : missing.length === 0
              ? 'All starting features are already on the Features tab.'
              : `${missing.length} starting ${missing.length === 1 ? 'feature' : 'features'} not yet on the Features tab.`;
        startingFeaturesStatus.hidden = !startingFeaturesStatus.textContent;
      } else {
        applyStartingFeaturesOnCreateField.hidden = combined.length === 0;
        startingFeaturesStatus.textContent =
          combined.length > 0 && applyStartingFeaturesOnCreate.checked
            ? `${combined.length} starting ${combined.length === 1 ? 'feature' : 'features'} will be added to the Features tab on create.`
            : '';
        startingFeaturesStatus.hidden = !startingFeaturesStatus.textContent;
      }
    };
    syncStartingFeatures();
    applyStartingFeaturesOnCreate.addEventListener('change', syncStartingFeatures);
    level.addEventListener('input', () => {
      stagedFeatures = null;
      syncStartingFeatures();
      applyStartingHp();
    });

    backgroundSelect.addEventListener('change', () => {
      syncCustomBackgroundField();
      applyBackgroundDefaults(backgroundSelect.value, {
        skills: true,
        feature: true,
        tools: true,
      });
      stagedInventory = null;
      stagedFeatures = null;
      syncStartingEquipment();
      syncStartingFeatures();
    });
    role.addEventListener('change', () => {
      syncSubclass();
      applyClassSavingThrows(role.value);
      syncClassSkillsNote();
      applyClassProficiencies(role.value);
      toolProficienciesInput.value = defaultToolProficiencies(
        role.value,
        backgroundSelect.value
      ).join(', ');
      syncBackgroundStatus();
      stagedInventory = null;
      stagedFeatures = null;
      syncStartingEquipment();
      syncStartingFeatures();
      applyStartingHp();
    });
    for (const checkbox of [...armorCheckboxes, ...weaponCheckboxes]) {
      checkbox.addEventListener('change', syncProficiencyStatus);
    }
    specificWeapons.addEventListener('input', syncProficiencyStatus);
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
    const editTabs = [
      {
        id: 'general',
        label: 'General',
        panel: h(
          'div',
          {
            className: 'dialog-tabpanel',
            id: 'edit-panel-general',
            role: 'tabpanel',
            dataset: { editPanel: 'general' },
          },
          [
            h('div', { className: 'form-grid' }, [
              labelInput('Name', name, 'field-wide'),
              ancestryField,
              ancestrySubtypeField,
              labelInput('Class', role, 'field-wide'),
              labelInput('Subclass', subclass, 'field-wide'),
              labelInput('Background', backgroundSelect, 'field-full'),
              customBackgroundField,
              labelInput('Level', level),
              labelInput('Current HP', hp),
              labelInput('Maximum HP', maxHp),
              labelInput('Armor Class', armor),
              ...(existing ? [] : [startingHpStatus]),
              labelInput('Size', sizeSelect, 'field-wide'),
              labelInput('Speed (ft)', speed, 'field-wide'),
            ]),
            h('div', { className: 'background-field' }, [
              labelInput('Sheet background image', backgroundFile),
              removeBackground,
            ]),
            h('fieldset', { className: 'proficiency-fieldset' }, [
              h('legend', { textContent: 'Background feature' }),
              h('div', { className: 'proficiency-status' }, [
                backgroundFeatureNote,
                resetBackgroundFeature,
              ]),
              labelInput('Feature name', backgroundFeatureNameInput),
              labelInput('Feature description', backgroundFeatureInput),
            ]),
          ]
        ),
      },
      {
        id: 'abilities',
        label: 'Abilities & Skills',
        panel: h(
          'div',
          {
            className: 'dialog-tabpanel',
            id: 'edit-panel-abilities',
            role: 'tabpanel',
            hidden: true,
            dataset: { editPanel: 'abilities' },
          },
          [
            h('fieldset', {}, [
              h('legend', { textContent: 'Ability scores' }),
              h(
                'div',
                { className: 'form-grid ability-form-grid' },
                ABILITY_KEYS.map((key, index) => labelInput(ABILITIES[key], scores[index]))
              ),
            ]),
            h('fieldset', { className: 'proficiency-fieldset' }, [
              h('legend', { textContent: 'Saving throw proficiencies' }),
              h('div', { className: 'proficiency-status' }, [savingThrowsNote, resetSavingThrows]),
              h(
                'div',
                { className: 'form-grid save-settings' },
                saveInputs.map(({ ability, proficient, adjustment }) =>
                  h('div', { className: 'save-setting' }, [
                    h('label', { className: 'save-proficient' }, [
                      h('span', { textContent: ABILITIES[ability] }),
                      proficient,
                    ]),
                    labelInput('Adjustment', adjustment),
                  ])
                )
              ),
            ]),
            h('fieldset', {}, [
              h('legend', { textContent: 'Skill proficiencies' }),
              classSkillsNote,
              backgroundSkillsNote,
              h(
                'div',
                { className: 'checkbox-grid' },
                SKILL_NAMES.map((skill, index) =>
                  h('label', {}, [checkboxes[index], document.createTextNode(skill)])
                )
              ),
            ]),
          ]
        ),
      },
      {
        id: 'proficiencies',
        label: 'Proficiencies & Gear',
        panel: h(
          'div',
          {
            className: 'dialog-tabpanel',
            id: 'edit-panel-proficiencies',
            role: 'tabpanel',
            hidden: true,
            dataset: { editPanel: 'proficiencies' },
          },
          [
            h('fieldset', { className: 'proficiency-fieldset' }, [
              h('legend', { textContent: 'Armor & weapon proficiencies' }),
              h('div', { className: 'proficiency-status' }, [proficiencyNote, resetProficiencies]),
              h('div', { className: 'proficiency-editor-group' }, [
                h('span', { className: 'small-label proficiency-label', textContent: 'Armor' }),
                h(
                  'div',
                  { className: 'checkbox-grid proficiency-checkbox-grid' },
                  ARMOR_PROFICIENCIES.map((armorType, index) =>
                    h('label', {}, [armorCheckboxes[index], document.createTextNode(armorType)])
                  )
                ),
              ]),
              h('div', { className: 'proficiency-editor-group' }, [
                h('span', { className: 'small-label proficiency-label', textContent: 'Weapons' }),
                h(
                  'div',
                  { className: 'checkbox-grid proficiency-checkbox-grid' },
                  WEAPON_PROFICIENCIES.map((weaponType, index) =>
                    h('label', {}, [weaponCheckboxes[index], document.createTextNode(weaponType)])
                  )
                ),
                labelInput('Specific weapons (comma-separated)', specificWeapons),
              ]),
            ]),
            h('fieldset', { className: 'proficiency-fieldset' }, [
              h('legend', { textContent: 'Tools & languages' }),
              h('div', { className: 'proficiency-status' }, [
                backgroundToolsNote,
                resetBackgroundTools,
              ]),
              h('div', { className: 'entry-form-grid' }, [
                labelInput('Tool proficiencies (comma-separated)', toolProficienciesInput),
                labelInput('Languages (comma-separated)', languagesInput),
              ]),
            ]),
            h('fieldset', { className: 'proficiency-fieldset' }, [
              h('legend', { textContent: 'Starting equipment' }),
              startingEquipmentList,
              existing ? existingEquipmentActions : applyStartingOnCreateField,
              startingEquipmentStatus,
            ]),
            h('fieldset', { className: 'proficiency-fieldset' }, [
              h('legend', { textContent: 'Starting features' }),
              startingFeaturesPreview,
              existing ? existingStartingFeatureActions : applyStartingFeaturesOnCreateField,
              startingFeaturesStatus,
            ]),
          ]
        ),
      },
    ];

    const tabButtons: HTMLButtonElement[] = [];
    const selectEditTab = (targetId: string, moveFocus = false) => {
      editTabs.forEach((tab, index) => {
        const active = tab.id === targetId;
        tab.panel.hidden = !active;
        const tabButton = tabButtons[index];
        tabButton.setAttribute('aria-selected', String(active));
        tabButton.tabIndex = active ? 0 : -1;
        if (active && moveFocus) tabButton.focus();
      });
    };
    editTabs.forEach((tab, index) => {
      const tabButton = h('button', {
        type: 'button',
        className: 'sheet-tab dialog-tab',
        id: `edit-tab-${tab.id}`,
        role: 'tab',
        tabIndex: index === 0 ? 0 : -1,
        textContent: tab.label,
        onclick: () => selectEditTab(tab.id),
      });
      tabButton.setAttribute('aria-selected', String(index === 0));
      tabButton.setAttribute('aria-controls', tab.panel.id);
      tab.panel.setAttribute('aria-labelledby', tabButton.id);
      tabButton.addEventListener('keydown', event => {
        let nextIndex = -1;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % editTabs.length;
        else if (event.key === 'ArrowLeft')
          nextIndex = (index - 1 + editTabs.length) % editTabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = editTabs.length - 1;
        if (nextIndex !== -1) {
          event.preventDefault();
          selectEditTab(editTabs[nextIndex].id, true);
        }
      });
      tabButtons.push(tabButton);
    });
    const tabList = h(
      'div',
      {
        className: 'sheet-tabs dialog-tabs',
        role: 'tablist',
        ariaLabel: 'Edit character sections',
      },
      tabButtons
    );

    const form = h('form', { className: 'sheet-form', autocomplete: 'off', noValidate: true }, [
      tabList,
      ...editTabs.map(tab => tab.panel),
      saveError,
      actions,
    ]);
    const focusInvalid = (control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
      const panelId = control.closest<HTMLElement>('[data-edit-panel]')?.dataset.editPanel;
      if (panelId) selectEditTab(panelId);
      control.reportValidity();
      control.focus();
    };
    name.addEventListener('input', () => name.setCustomValidity(''));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (save.disabled) return;
      if (!name.value.trim()) {
        name.setCustomValidity('Enter a character name.');
        focusInvalid(name);
        return;
      }
      if (
        backgroundSelect.value === CUSTOM_BACKGROUND_VALUE &&
        !customBackgroundName.value.trim()
      ) {
        customBackgroundName.setCustomValidity('Enter a custom background name.');
        focusInvalid(customBackgroundName);
        return;
      }
      for (const control of form.elements) {
        if (
          (control instanceof HTMLInputElement ||
            control instanceof HTMLSelectElement ||
            control instanceof HTMLTextAreaElement) &&
          !control.disabled &&
          !control.checkValidity()
        ) {
          focusInvalid(control);
          return;
        }
      }
      save.disabled = backgroundFile.disabled = removeBackground.disabled = true;
      const file = backgroundFile.files?.[0];
      const selectedAncestry = ancestry.value.trim();
      const selectedRole = role.value.trim();
      const roleDefaults = classProficiencies(selectedRole);
      const editedProficiencies = readFormProficiencies();
      const selectedBackground = resolvedBackgroundName();
      const backgroundPreset = backgroundDetails(selectedBackground);
      const editedBackground = readFormBackgroundDetails();
      const selectedSize = sizeSelect.value as CharacterSize;
      const startingItems = startingEquipmentFor(selectedRole, selectedBackground).combined;
      const nextInventory = existing
        ? stagedInventory
          ? stagedInventory.value
          : character.inventory
        : applyStartingOnCreate.checked && startingItems.length
          ? formatStartingEquipment(startingItems)
          : character.inventory;
      const startingFeatureTemplates = startingFeaturesFor(
        selectedRole,
        level.valueAsNumber,
        selectedBackground
      ).combined;
      const nextFeatures = existing
        ? (stagedFeatures ?? character.features)
        : applyStartingFeaturesOnCreate.checked && startingFeatureTemplates.length
          ? startingFeatureTemplates.map(
              (template): ClassFeature => ({
                id: v4(),
                name: template.name,
                description: template.description,
                rolls: template.rolls ? [...template.rolls] : [],
              })
            )
          : character.features;
      const draft: Character = {
        ...character,
        name: name.value.trim(),
        ancestry: selectedAncestry,
        ancestrySubtype: ancestryHasSubtype(ancestry.value) ? ancestrySubtype.value.trim() : '',
        role: selectedRole,
        subclass: subclass.value.trim(),
        background: selectedBackground,
        backgroundFeatureName: textOverride(
          editedBackground.featureName,
          backgroundPreset?.featureName ?? ''
        ),
        backgroundFeature: textOverride(editedBackground.feature, backgroundPreset?.feature ?? ''),
        level: level.valueAsNumber,
        hp: hp.valueAsNumber,
        maxHp: maxHp.valueAsNumber,
        armor: armor.valueAsNumber,
        size: selectedSize === ancestryDefaultSize(selectedAncestry) ? undefined : selectedSize,
        speed: speed.valueAsNumber,
        inventory: nextInventory,
        features: nextFeatures,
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
        armorProficiencies: proficiencyOverride(
          editedProficiencies.armor,
          roleDefaults.armor,
          ARMOR_PROFICIENCIES
        ),
        weaponProficiencies: proficiencyOverride(
          editedProficiencies.weapons,
          roleDefaults.weapons,
          WEAPON_PROFICIENCIES
        ),
        toolProficiencies: proficiencyOverride(
          editedBackground.tools,
          defaultToolProficiencies(selectedRole, selectedBackground)
        ),
        languages: proficiencyOverride(
          editedBackground.languages,
          backgroundPreset?.languages ?? []
        ),
      };
      try {
        if (file) draft.backgroundImage = await prepareBackgroundImage(file);
      } catch {
        save.disabled = backgroundFile.disabled = removeBackground.disabled = false;
        if (form.isConnected && this.#dialog.open) {
          backgroundFile.setCustomValidity('Choose a readable JPEG, PNG, or WebP image.');
          focusInvalid(backgroundFile);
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
        if (existing && stagedInventory) {
          this.#drafts.set(character.id, 'inventory', null);
        }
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
