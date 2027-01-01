import { ABILITIES, CharacterEditError } from '/src/characters.js';
import type {
  Ability,
  Attack,
  Character,
  ClassFeature,
  NamedRoll,
  Spell,
  SpellSlots,
  UseCounter,
} from '/src/characters.js';
import { formatDice, formatModifier, parseDice } from '/src/dice.js';
import type { DiceFormula } from '/src/dice.js';
import { h } from '/src/domUtils.js';
import { button, labelInput, required, showCharacterDialog } from '/src/ui.js';
import { v4 } from '/src/uuid.js';

type EntryLists = {
  attacks: Attack[];
  features: ClassFeature[];
  useCounters: UseCounter[];
  spells: Spell[];
  spellSlots: SpellSlots[];
};
type EntryKey = keyof EntryLists;
type Entry<K extends EntryKey> = EntryLists[K][number];
type Editor<T> = { fields: HTMLElement[]; read: () => Omit<T, 'id'> };
type UpdateCharacter = (id: string, change: (latest: Character) => Character) => Promise<boolean>;
type Roll = (formula: DiceFormula, label: string) => void;

const entryNames = {
  attacks: 'attack',
  features: 'feature',
  useCounters: 'use counter',
  spells: 'spell',
  spellSlots: 'spell slots',
} as const;

function entries<K extends EntryKey>(character: Character, key: K): EntryLists[K] {
  return (character[key] ?? []) as EntryLists[K];
}

function textInput(value = '', maxLength = 120, required = false) {
  return h('input', { type: 'text', value, maxLength, required });
}

function numberInput(value: number | undefined, min: number, max: number, required = false) {
  return h('input', {
    type: 'number',
    value: value === undefined ? '' : String(value),
    min: String(min),
    max: String(max),
    step: '1',
    required,
  });
}

function notesInput(value = '') {
  return h('textarea', { value, rows: 4, maxLength: 20000 });
}

function optionalNumber(input: HTMLInputElement): number | undefined {
  return input.value === '' ? undefined : input.valueAsNumber;
}

function choice<T extends string>(
  value: T,
  options: ReadonlyArray<readonly [T, string]>
): HTMLSelectElement {
  return h(
    'select',
    {},
    options.map(([key, textContent]) =>
      h('option', { value: key, textContent, selected: key === value })
    )
  );
}

function grid(...fields: HTMLElement[]) {
  return h('div', { className: 'entry-form-grid' }, fields);
}

function heading(name: string, action: HTMLButtonElement) {
  return h('div', { className: 'entry-heading' }, [h('h3', { textContent: name }), action]);
}

function section(title: string, action: HTMLButtonElement, rows: HTMLElement[], empty: string) {
  return h('section', { className: 'panel sheet-entries', ariaLabel: title }, [
    heading(title, action),
    ...(rows.length ? rows : [h('p', { className: 'muted', textContent: empty })]),
  ]);
}

function entry(
  name: string,
  metadata: string[],
  description: string,
  controls: HTMLElement[],
  edit: HTMLButtonElement
) {
  const details = metadata.filter(Boolean).join(' · ');
  return h('article', { className: 'sheet-entry' }, [
    h('div', { className: 'entry-heading' }, [h('h4', { textContent: name }), edit]),
    ...(details ? [h('p', { className: 'entry-meta muted', textContent: details })] : []),
    ...(description ? [h('p', { className: 'entry-description', textContent: description })] : []),
    ...(controls.length ? [h('div', { className: 'entry-controls' }, controls)] : []),
  ]);
}

function requiredName(input: HTMLInputElement) {
  const value = input.value.trim();
  if (!value) throw new Error('Enter a name.');
  return value;
}

function rollFields(initial: NamedRoll[], damage = false) {
  const rows: { element: HTMLElement; name: HTMLInputElement; formula: HTMLInputElement }[] = [];
  const list = h('div', { className: 'roll-fields' });
  const add = button(
    damage ? 'Add damage roll' : 'Add roll',
    'button subtle',
    () => append().focus(),
    'plus'
  );
  const append = (roll?: NamedRoll) => {
    const name = textInput(roll?.name, 40, true);
    const formula = textInput(roll?.formula, 30, true);
    formula.placeholder = '2d6+3';
    const remove = button(
      '',
      'icon-button',
      () => {
        const index = rows.findIndex(row => row.element === element);
        rows.splice(index, 1);
        element.remove();
        (rows[index]?.name ?? rows[index - 1]?.name ?? add).focus();
      },
      'minus'
    );
    remove.ariaLabel = damage ? 'Remove damage roll' : 'Remove roll';
    const element = h('div', { className: 'roll-fields-row' }, [
      labelInput(damage ? 'Damage type' : 'Roll name', name),
      labelInput('Dice formula', formula),
      remove,
    ]);
    rows.push({ element, name, formula });
    list.append(element);
    return name;
  };
  initial.forEach(append);
  return {
    element: h('fieldset', { className: 'roll-fieldset' }, [
      h('legend', { textContent: damage ? 'Damage rolls' : 'Rolls' }),
      list,
      add,
    ]),
    read: () =>
      rows.map(({ name, formula }) => {
        const rollName = requiredName(name);
        const parsed = parseDice(formula.value);
        if (!parsed) throw new Error(`Enter a dice formula like 2d6+3 for ${rollName}.`);
        return { name: rollName, formula: formatDice(parsed) };
      }),
  };
}

function attackEditor(attack?: Attack): Editor<Attack> {
  const name = textInput(attack?.name, 60, true);
  const attackBonus = numberInput(attack?.attackBonus, -999, 999);
  const range = textInput(attack?.range);
  const notes = notesInput(attack?.notes);
  const damage = rollFields(attack?.damage ?? [], true);
  return {
    fields: [
      grid(
        labelInput('Name', name),
        labelInput('To-hit bonus', attackBonus),
        labelInput('Range or reach', range)
      ),
      labelInput('Notes', notes),
      damage.element,
    ],
    read: () => ({
      name: requiredName(name),
      attackBonus: optionalNumber(attackBonus),
      range: range.value.trim(),
      notes: notes.value.trim(),
      damage: damage.read(),
    }),
  };
}

function featureEditor(counters: UseCounter[], feature?: ClassFeature): Editor<ClassFeature> {
  const name = textInput(feature?.name, 60, true);
  const description = notesInput(feature?.description);
  const counter = choice(feature?.counterId ?? '', [
    ['', 'No counter'],
    ...counters.map(item => [item.id, item.name] as const),
  ]);
  const rolls = rollFields(feature?.rolls ?? []);
  return {
    fields: [
      grid(labelInput('Name', name), labelInput('Use counter', counter)),
      labelInput('Description', description),
      rolls.element,
    ],
    read: () => ({
      name: requiredName(name),
      description: description.value.trim(),
      counterId: counter.value || undefined,
      rolls: rolls.read(),
    }),
  };
}

function countFields(counter?: UseCounter | SpellSlots) {
  const maximum = numberInput(counter?.maximum ?? 1, 0, 999, true);
  const remaining = numberInput(counter?.remaining ?? 1, 0, 999, true);
  return {
    fields: [labelInput('Maximum', maximum), labelInput('Remaining', remaining)],
    read: () => {
      if (remaining.valueAsNumber > maximum.valueAsNumber)
        throw new Error('Remaining cannot exceed the maximum.');
      return { remaining: remaining.valueAsNumber, maximum: maximum.valueAsNumber };
    },
  };
}

function counterEditor(counter?: UseCounter): Editor<UseCounter> {
  const name = textInput(counter?.name, 60, true);
  const recovery = textInput(counter?.recovery);
  const count = countFields(counter);
  return {
    fields: [
      labelInput('Name', name),
      grid(...count.fields),
      labelInput('When uses return', recovery),
    ],
    read: () => ({ name: requiredName(name), ...count.read(), recovery: recovery.value.trim() }),
  };
}

function slotsEditor(slots?: SpellSlots): Editor<SpellSlots> {
  const level = numberInput(slots?.level ?? 1, 1, 9, true);
  const count = countFields(slots);
  return {
    fields: [grid(labelInput('Slot level', level), ...count.fields)],
    read: () => ({ level: level.valueAsNumber, ...count.read() }),
  };
}

function spellEditor(spell?: Spell): Editor<Spell> {
  const name = textInput(spell?.name, 60, true);
  const level = numberInput(spell?.level ?? 0, 0, 9, true);
  const castingTime = textInput(spell?.castingTime);
  const range = textInput(spell?.range);
  const components = textInput(spell?.components);
  const duration = textInput(spell?.duration);
  const concentration = h('input', { type: 'checkbox', checked: spell?.concentration ?? false });
  const ritual = h('input', { type: 'checkbox', checked: spell?.ritual ?? false });
  const preparation = choice(spell?.prepared === undefined ? '' : String(spell.prepared), [
    ['', 'Untracked'],
    ['true', 'Prepared'],
    ['false', 'Unprepared'],
  ]);
  const description = notesInput(spell?.description);
  const attackBonus = numberInput(spell?.attackBonus, -999, 999);
  const saveAbility = choice(spell?.save?.ability ?? '', [
    ['', 'None'],
    ...(Object.entries(ABILITIES) as [Ability, string][]),
  ]);
  const dc = numberInput(spell?.save?.dc, 1, 999);
  const rolls = rollFields(spell?.rolls ?? []);
  return {
    fields: [
      grid(
        labelInput('Name', name),
        labelInput('Level (0 for cantrip)', level),
        labelInput('Casting time', castingTime),
        labelInput('Range', range),
        labelInput('Components', components),
        labelInput('Duration', duration)
      ),
      h('div', { className: 'checkbox-grid' }, [
        h('label', {}, [concentration, document.createTextNode('Concentration')]),
        h('label', {}, [ritual, document.createTextNode('Ritual')]),
      ]),
      grid(
        labelInput('Preparation', preparation),
        labelInput('To-hit bonus', attackBonus),
        labelInput('Save ability', saveAbility),
        labelInput('Save DC', dc)
      ),
      labelInput('Description', description),
      rolls.element,
    ],
    read: () => {
      const saveDc = optionalNumber(dc);
      if (Boolean(saveAbility.value) !== (saveDc !== undefined))
        throw new Error('Enter both a save ability and a save DC.');
      return {
        name: requiredName(name),
        level: level.valueAsNumber,
        castingTime: castingTime.value.trim(),
        range: range.value.trim(),
        components: components.value.trim(),
        duration: duration.value.trim(),
        concentration: concentration.checked,
        ritual: ritual.checked,
        description: description.value.trim(),
        prepared: preparation.value === '' ? undefined : preparation.value === 'true',
        attackBonus: optionalNumber(attackBonus),
        save:
          saveDc === undefined ? undefined : { ability: saveAbility.value as Ability, dc: saveDc },
        rolls: rolls.read(),
      };
    },
  };
}

// The room stores up to 80 UTF-16 units. Keep the roll action visible even for long entry names.
function rollLabel(name: string, action: string): string {
  const separator = ' · ';
  const available = 80 - separator.length - action.length;
  const shortened =
    name.length > available
      ? name.slice(0, available - 1).replace(/[\uD800-\uDBFF]$/, '') + '…'
      : name;
  return shortened + separator + action;
}

export class CharacterEntries {
  #dialog: HTMLDialogElement;
  #update: UpdateCharacter;
  #roll: Roll;

  constructor(dialog: HTMLDialogElement, update: UpdateCharacter, roll: Roll) {
    this.#dialog = dialog;
    this.#update = update;
    this.#roll = roll;
  }

  attacks(character: Character) {
    const rows = entries(character, 'attacks').map(attack =>
      entry(
        attack.name,
        [attack.range],
        attack.notes,
        this.#rollControls(attack.name, attack.damage, attack.attackBonus, true),
        this.#editButton(character, 'attacks', attack, attackEditor)
      )
    );
    return section(
      'Attacks',
      this.#addButton(character, 'attacks', attackEditor),
      rows,
      'No attacks yet.'
    );
  }

  features(character: Character) {
    const counters = entries(character, 'useCounters');
    const editor = (feature?: ClassFeature) => featureEditor(counters, feature);
    const features = entries(character, 'features').map(feature => {
      const counter = counters.find(item => item.id === feature.counterId);
      const count = counter
        ? `${counter.name} · ${counter.remaining} / ${counter.maximum} uses`
        : feature.counterId
          ? 'Use counter is missing'
          : '';
      return entry(
        feature.name,
        [count],
        feature.description,
        this.#rollControls(feature.name, feature.rolls),
        this.#editButton(character, 'features', feature, editor)
      );
    });
    const counterRows = counters.map(counter =>
      entry(
        counter.name,
        [],
        counter.recovery,
        this.#countControls(character, 'useCounters', counter, counter.name),
        this.#editButton(character, 'useCounters', counter, counterEditor)
      )
    );
    return [
      section(
        'Class Features',
        this.#addButton(character, 'features', editor),
        features,
        'No class features yet.'
      ),
      section(
        'Use Counters',
        this.#addButton(character, 'useCounters', counterEditor),
        counterRows,
        'No use counters yet.'
      ),
    ];
  }

  spells(character: Character) {
    const slots = entries(character, 'spellSlots')
      .slice()
      .sort((a, b) => a.level - b.level);
    const slotRows = slots.map(slot => {
      const name = `Level ${slot.level} slots`;
      return entry(
        name,
        [],
        '',
        this.#countControls(character, 'spellSlots', slot, name),
        this.#editButton(character, 'spellSlots', slot, slotsEditor)
      );
    });
    const spells = entries(character, 'spells')
      .slice()
      .sort((a, b) => a.level - b.level);
    const spellRows = spells.map(spell => {
      const metadata = [
        spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`,
        spell.castingTime,
        spell.range,
        spell.components && `Components ${spell.components}`,
        spell.duration,
        spell.concentration ? 'Concentration' : '',
        spell.ritual ? 'Ritual' : '',
        spell.save ? `${ABILITIES[spell.save.ability]} save DC ${spell.save.dc}` : '',
      ];
      const controls = this.#rollControls(spell.name, spell.rolls, spell.attackBonus);
      if (spell.prepared !== undefined) {
        const toggle = button(
          spell.prepared ? 'Prepared' : 'Unprepared',
          'button subtle preparation-button',
          () => {
            void this.#update(character.id, latest => {
              const current = this.#current(latest, 'spells', spell.id);
              if (current.prepared === undefined)
                throw new CharacterEditError('Preparation is no longer tracked for this spell.');
              return this.#replace(latest, 'spells', { ...current, prepared: !current.prepared });
            });
          }
        );
        toggle.setAttribute('aria-pressed', String(spell.prepared));
        toggle.ariaLabel = `Prepared: ${spell.name}`;
        toggle.dataset.focus = `spells-prepared-${spell.id}`;
        controls.unshift(toggle);
      }
      return entry(
        spell.name,
        metadata,
        spell.description,
        controls,
        this.#editButton(character, 'spells', spell, spellEditor)
      );
    });
    return [
      section(
        'Spell Slots',
        this.#addButton(character, 'spellSlots', slotsEditor, 'Add slot level'),
        slotRows,
        'No spell slots tracked.'
      ),
      section(
        'Spells',
        this.#addButton(character, 'spells', spellEditor),
        spellRows,
        'No spells yet.'
      ),
    ];
  }

  #rollControls(name: string, rolls: NamedRoll[], attackBonus?: number, damage = false) {
    const control = (action: string, value: string, formula: DiceFormula | null) => {
      const label = rollLabel(name, action);
      if (!formula)
        return h('span', { className: 'field-error', textContent: `Invalid roll: ${label}` });
      const roll = button(`${action} ${value}`, 'button subtle entry-roll', () =>
        this.#roll(formula, label)
      );
      roll.ariaLabel = `Roll ${label}, ${formatDice(formula)}`;
      roll.dataset.sheetRoll = '';
      return roll;
    };
    return [
      ...(attackBonus === undefined
        ? []
        : [
            control('To hit', formatModifier(attackBonus), {
              count: 1,
              sides: 20,
              modifier: attackBonus,
            }),
          ]),
      ...rolls.map(roll =>
        control(damage ? `${roll.name} damage` : roll.name, roll.formula, parseDice(roll.formula))
      ),
    ];
  }

  #countControls<K extends 'useCounters' | 'spellSlots'>(
    character: Character,
    key: K,
    item: Entry<K>,
    name: string
  ) {
    const adjust = (delta: number) =>
      void this.#update(character.id, latest => {
        const current = this.#current(latest, key, item.id);
        const remaining = Math.min(current.maximum, Math.max(0, current.remaining + delta));
        return remaining === current.remaining
          ? latest
          : this.#replace(latest, key, { ...current, remaining });
      });
    const less = button('', 'icon-button', () => adjust(-1), 'minus');
    const more = button('', 'icon-button', () => adjust(1), 'plus');
    less.ariaLabel = `Spend one: ${name}`;
    more.ariaLabel = `Restore one: ${name}`;
    less.dataset.focus = `${key}-less-${item.id}`;
    more.dataset.focus = `${key}-more-${item.id}`;
    // Keep the control focusable after the last use or the last restore.
    less.setAttribute('aria-disabled', String(item.remaining === 0));
    more.setAttribute('aria-disabled', String(item.remaining === item.maximum));
    return [
      h('div', { className: 'entry-counter' }, [
        less,
        h('output', {
          ariaLabel: `Remaining: ${name}`,
          textContent: `${item.remaining} / ${item.maximum}`,
        }),
        more,
      ]),
    ];
  }

  #addButton<K extends EntryKey>(
    character: Character,
    key: K,
    editor: (item?: Entry<K>) => Editor<Entry<K>>,
    title = `Add ${entryNames[key]}`
  ) {
    const add = button(title, 'button subtle', () => this.#edit(character, key, editor()), 'plus');
    add.dataset.focus = `${key}-add`;
    return add;
  }

  #editButton<K extends EntryKey>(
    character: Character,
    key: K,
    item: Entry<K>,
    editor: (item?: Entry<K>) => Editor<Entry<K>>
  ) {
    const edit = button(
      'Edit',
      'button subtle',
      () => this.#edit(character, key, editor(item), item),
      'edit'
    );
    edit.ariaLabel = `Edit ${'name' in item ? item.name : `level ${item.level} spell slots`}`;
    edit.dataset.focus = `${key}-edit-${item.id}`;
    return edit;
  }

  #current<K extends EntryKey>(character: Character, key: K, id: string): Entry<K> {
    const item = entries(character, key).find(row => row.id === id);
    if (!item) throw new CharacterEditError(`This ${entryNames[key]} entry no longer exists.`);
    return item;
  }

  #replace<K extends EntryKey>(character: Character, key: K, entry: Entry<K>): Character {
    return {
      ...character,
      [key]: entries(character, key).map(item => (item.id === entry.id ? entry : item)),
    };
  }

  #edit<K extends EntryKey>(
    character: Character,
    key: K,
    editor: Editor<Entry<K>>,
    existing?: Entry<K>
  ) {
    const id = existing?.id ?? v4();
    const save = h('button', { type: 'submit', className: 'button primary', textContent: 'Save' });
    const error = h('p', { className: 'field-error', role: 'alert', hidden: true });
    const showError = (message: string) => {
      error.textContent = message;
      error.hidden = false;
    };
    const close = (focus: string) => {
      // A save rebuilds the sheet, including the button that originally opened this dialog.
      if (!form.isConnected || !this.#dialog.open) return;
      this.#dialog.close();
      [...required('character-sheet').querySelectorAll<HTMLElement>('[data-focus]')]
        .find(element => element.dataset.focus === focus)
        ?.focus({ preventScroll: true });
    };
    const submit = async (change: (latest: Character) => Character, focus: string) => {
      if (save.disabled) return;
      save.disabled = true;
      error.hidden = true;
      const saved = await this.#update(character.id, latest =>
        form.isConnected && this.#dialog.open ? change(latest) : latest
      );
      save.disabled = false;
      if (saved) close(focus);
      else showError(required('app-error').textContent ?? 'Could not save the entry.');
    };
    const actions = h('div', { className: 'dialog-actions' }, [
      button('Cancel', 'button subtle', () => this.#dialog.close()),
      save,
    ]);
    if (existing) {
      actions.prepend(
        button('Remove', 'button danger-button', () => {
          if (!confirm(`Remove this ${entryNames[key]} entry?`)) return;
          void submit(latest => {
            if (this.#current(latest, key, id) !== existing)
              throw new CharacterEditError('This entry changed. Reopen it before removing it.');
            if (
              key === 'useCounters' &&
              entries(latest, 'features').some(feature => feature.counterId === id)
            )
              throw new CharacterEditError(
                'Unlink this counter from its class features before removing it.'
              );
            return { ...latest, [key]: entries(latest, key).filter(item => item.id !== id) };
          }, `${key}-add`);
        })
      );
    }
    const form = h('form', { className: 'sheet-form', autocomplete: 'off' }, [
      ...editor.fields,
      error,
      actions,
    ]);
    form.addEventListener('submit', event => {
      event.preventDefault();
      let candidate: Entry<K>;
      try {
        candidate = { ...editor.read(), id } as Entry<K>;
      } catch (cause) {
        if (!(cause instanceof Error)) throw cause;
        showError(cause.message);
        return;
      }
      void submit(latest => {
        if (existing && this.#current(latest, key, id) !== existing)
          throw new CharacterEditError('This entry changed. Reopen it before saving.');
        if (
          key === 'spellSlots' &&
          'level' in candidate &&
          entries(latest, 'spellSlots').some(
            slot => slot.id !== id && slot.level === candidate.level
          )
        )
          throw new CharacterEditError('This slot level already has a counter.');
        if ('counterId' in candidate && candidate.counterId)
          this.#current(latest, 'useCounters', candidate.counterId);
        return existing
          ? this.#replace(latest, key, candidate)
          : {
              ...latest,
              [key]: [...entries(latest, key), candidate],
            };
      }, `${key}-edit-${id}`);
    });
    showCharacterDialog(this.#dialog, `${existing ? 'Edit' : 'Add'} ${entryNames[key]}`, form);
  }
}
