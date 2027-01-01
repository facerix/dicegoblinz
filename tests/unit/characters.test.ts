import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import {
  ANCESTRIES,
  CLASSES,
  CLASS_BACKGROUND_IMAGES,
  SUBCLASSES,
  ancestryHasSubtype,
  characterBackgroundImage,
  characterTitle,
  classBackgroundImage,
  customBackgroundImage,
  newCharacter,
  picklistOptions,
  sampleCharacter,
  subclassesForClass,
} from '../../src/characters.ts';

test('defines the Dark Matter 5e ancestries and core classes', () => {
  assert.deepEqual(ANCESTRIES, [
    'Amoeboid',
    'Avia-ra',
    'Dwarf',
    'Elf',
    'Gnome',
    'Human',
    'Nautilid',
    'Near-Human',
    'Orc',
    'Skathári',
    'Vect',
    'Wrothian',
  ]);
  assert.deepEqual(CLASSES, [
    'Barbarian',
    'Bard',
    'Cleric',
    'Druid',
    'Fighter',
    'Monk',
    'Paladin',
    'Ranger',
    'Rogue',
    'Sorcerer',
    'Warlock',
    'Wizard',
  ]);
});

test('maps every core class to its SRD subclass options and handles unknown classes', () => {
  for (const role of CLASSES) {
    assert.ok(SUBCLASSES[role].length > 0, `expected subclasses for ${role}`);
    assert.deepEqual(subclassesForClass(role), SUBCLASSES[role]);
  }
  assert.deepEqual(subclassesForClass('Rogue'), ['Thief', 'Infiltrator', 'Jumper']);
  assert.deepEqual(subclassesForClass('Wizard'), ['School of Evocation', 'School of Automata']);
  assert.deepEqual(subclassesForClass(''), []);
  assert.deepEqual(subclassesForClass('Gadgeteer'), []);
  assert.deepEqual(subclassesForClass('toString'), []);
});

test('ancestryHasSubtype is true only for Near-Human', () => {
  assert.equal(ancestryHasSubtype('Near-Human'), true);
  assert.equal(ancestryHasSubtype('Human'), false);
  assert.equal(ancestryHasSubtype(''), false);
});

test('picklistOptions preserves non-standard saved values without duplicates', () => {
  assert.deepEqual(picklistOptions(['Human', 'Orc'], ''), ['Human', 'Orc']);
  assert.deepEqual(picklistOptions(['Human', 'Orc'], 'Human'), ['Human', 'Orc']);
  assert.deepEqual(picklistOptions(['Human', 'Orc'], '  Tiefling  '), ['Human', 'Orc', 'Tiefling']);
});

test('characterTitle includes Near-Human subtype and class/subclass formatting', () => {
  const base = newCharacter();
  assert.equal(characterTitle(base), 'Level 1');
  assert.equal(
    characterTitle({
      ...base,
      level: 5,
      ancestry: 'Near-Human',
      ancestrySubtype: 'Spacer',
      role: 'Rogue',
      subclass: 'Thief',
    }),
    'Level 5 · Near-Human (Spacer) · Rogue / Thief'
  );
  assert.equal(
    characterTitle({
      ...base,
      level: 3,
      ancestry: 'Near-Human',
      ancestrySubtype: '',
      role: 'Wizard',
    }),
    'Level 3 · Near-Human · Wizard'
  );
  assert.equal(
    characterTitle({
      ...base,
      level: 2,
      ancestry: 'Vect',
      ancestrySubtype: 'Ignored',
      role: 'Fighter',
      subclass: 'Champion',
    }),
    'Level 2 · Vect · Fighter / Champion'
  );
});

test('falls back to class placeholder artwork unless custom artwork is set', () => {
  const base = newCharacter();
  for (const role of CLASSES) {
    assert.equal(classBackgroundImage(role), CLASS_BACKGROUND_IMAGES[role]);
    assert.equal(characterBackgroundImage({ ...base, role }), CLASS_BACKGROUND_IMAGES[role]);
    const assetUrl = new URL(`../..${CLASS_BACKGROUND_IMAGES[role]}`, import.meta.url);
    assert.equal(existsSync(assetUrl), true, `missing class placeholder asset for ${role}`);
  }
  assert.equal(classBackgroundImage(''), null);
  assert.equal(classBackgroundImage('Gadgeteer'), null);
  assert.equal(characterBackgroundImage(base), null);

  // Sample character uses its class placeholder (Rogue) and has no custom artwork.
  const sample = sampleCharacter();
  assert.equal(customBackgroundImage(sample), null);
  assert.equal(characterBackgroundImage(sample), CLASS_BACKGROUND_IMAGES.Rogue);

  // Legacy Asha Drift path in existing localStorage falls back to the class placeholder.
  const legacy = { ...sample, backgroundImage: '/images/asha-drift.jpg' };
  assert.equal(customBackgroundImage(legacy), null);
  assert.equal(characterBackgroundImage(legacy), CLASS_BACKGROUND_IMAGES.Rogue);

  // Explicit user-uploaded artwork takes precedence over the class placeholder.
  const custom = { ...base, role: 'Wizard', backgroundImage: 'data:image/jpeg;base64,abc' };
  assert.equal(customBackgroundImage(custom), 'data:image/jpeg;base64,abc');
  assert.equal(characterBackgroundImage(custom), 'data:image/jpeg;base64,abc');

  // Clearing custom artwork (null) reverts to the class placeholder.
  assert.equal(
    characterBackgroundImage({ ...base, role: 'Wizard', backgroundImage: null }),
    CLASS_BACKGROUND_IMAGES.Wizard
  );
});
