import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import {
  ANCESTRIES,
  ARMOR_PROFICIENCIES,
  BACKGROUNDS,
  BACKGROUND_DETAILS,
  CLASSES,
  CLASS_BACKGROUND_IMAGES,
  CLASS_PROFICIENCIES,
  DARK_MATTER_BACKGROUNDS,
  SKILLS,
  STANDARD_BACKGROUNDS,
  SUBCLASSES,
  WEAPON_PROFICIENCIES,
  ancestryHasSubtype,
  backgroundDetails,
  characterBackgroundDetails,
  characterBackgroundImage,
  characterProficiencies,
  characterTitle,
  classBackgroundImage,
  classProficiencies,
  customBackgroundImage,
  hasCustomBackgroundDetails,
  hasCustomBackgroundProficiencies,
  hasCustomProficiencies,
  isCharacterBackground,
  newCharacter,
  normalizeProficiencyList,
  parseProficiencyText,
  picklistOptions,
  proficiencyOverride,
  sameProficiencyList,
  sampleCharacter,
  subclassesForClass,
  textOverride,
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

test('maps every core class to its SRD 5.1 armor and weapon proficiencies', () => {
  for (const role of CLASSES) {
    assert.deepEqual(classProficiencies(role), CLASS_PROFICIENCIES[role]);
  }
  assert.deepEqual(classProficiencies('Barbarian'), {
    armor: ['Light armor', 'Medium armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
  });
  assert.deepEqual(classProficiencies('Fighter'), {
    armor: ['Light armor', 'Medium armor', 'Heavy armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
  });
  assert.deepEqual(classProficiencies('Rogue'), {
    armor: ['Light armor'],
    weapons: ['Simple weapons', 'Hand crossbows', 'Longswords', 'Rapiers', 'Shortswords'],
  });
  assert.deepEqual(classProficiencies('Monk'), {
    armor: [],
    weapons: ['Simple weapons', 'Shortswords'],
  });
  assert.deepEqual(classProficiencies('Wizard'), {
    armor: [],
    weapons: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light crossbows'],
  });
  assert.deepEqual(classProficiencies(''), { armor: [], weapons: [] });
  assert.deepEqual(classProficiencies('Gadgeteer'), { armor: [], weapons: [] });
  assert.deepEqual(classProficiencies('toString'), { armor: [], weapons: [] });
});

test('derives character proficiencies from class and supports custom overrides', () => {
  const base = newCharacter();
  assert.deepEqual(characterProficiencies(base), { armor: [], weapons: [] });
  assert.equal(hasCustomProficiencies(base), false);

  // Sample Rogue derives Rogue SRD proficiencies without stored overrides.
  const sample = sampleCharacter();
  assert.deepEqual(characterProficiencies(sample), CLASS_PROFICIENCIES.Rogue);
  assert.equal(hasCustomProficiencies(sample), false);

  // Adding a weapon proficiency marks the character as customized while preserving armor defaults.
  const withBlasters = {
    ...sample,
    weaponProficiencies: [...CLASS_PROFICIENCIES.Rogue.weapons, 'Blasters'],
  };
  assert.deepEqual(characterProficiencies(withBlasters), {
    armor: ['Light armor'],
    weapons: [
      'Simple weapons',
      'Hand crossbows',
      'Longswords',
      'Rapiers',
      'Shortswords',
      'Blasters',
    ],
  });
  assert.equal(hasCustomProficiencies(withBlasters), true);

  // Explicitly clearing armor on a Fighter keeps an empty list instead of falling back to defaults.
  const unarmoredFighter = { ...base, role: 'Fighter', armorProficiencies: [] };
  assert.deepEqual(characterProficiencies(unarmoredFighter), {
    armor: [],
    weapons: ['Simple weapons', 'Martial weapons'],
  });
  assert.equal(hasCustomProficiencies(unarmoredFighter), true);
});

test('normalizes proficiency lists and drops overrides that match class defaults', () => {
  assert.deepEqual(parseProficiencyText(' Blasters, , Shortswords\nRapiers '), [
    'Blasters',
    'Shortswords',
    'Rapiers',
  ]);
  assert.deepEqual(
    normalizeProficiencyList(
      ['Shields', 'light armor', 'LIGHT ARMOR', 'Powered armor', 'powered armor'],
      ARMOR_PROFICIENCIES
    ),
    ['Light armor', 'Shields', 'Powered armor']
  );
  assert.deepEqual(
    normalizeProficiencyList(
      ['Blasters', 'martial weapons', 'Simple weapons', 'blasters'],
      WEAPON_PROFICIENCIES
    ),
    ['Simple weapons', 'Martial weapons', 'Blasters']
  );
  assert.equal(sameProficiencyList(['Light armor'], ['Light armor']), true);
  assert.equal(sameProficiencyList(['Light armor'], ['Medium armor']), false);

  assert.equal(
    proficiencyOverride(
      ['Shields', 'Light armor', 'Medium armor'],
      CLASS_PROFICIENCIES.Barbarian.armor,
      ARMOR_PROFICIENCIES
    ),
    undefined
  );
  assert.deepEqual(
    proficiencyOverride(
      ['Light armor', 'Medium armor', 'Heavy armor', 'Shields'],
      CLASS_PROFICIENCIES.Barbarian.armor,
      ARMOR_PROFICIENCIES
    ),
    ['Light armor', 'Medium armor', 'Heavy armor', 'Shields']
  );
  assert.deepEqual(
    proficiencyOverride([], CLASS_PROFICIENCIES.Fighter.armor, ARMOR_PROFICIENCIES),
    []
  );
});

test('defines standard 5e and Dark Matter 5e backgrounds with valid skills and features', () => {
  assert.deepEqual(BACKGROUNDS, [...DARK_MATTER_BACKGROUNDS, ...STANDARD_BACKGROUNDS]);
  for (const name of BACKGROUNDS) {
    assert.equal(isCharacterBackground(name), true);
    const details = backgroundDetails(name);
    assert.deepEqual(details, BACKGROUND_DETAILS[name]);
    assert.ok(details);
    assert.ok(details.skills.length > 0, `expected skills for ${name}`);
    for (const skill of details.skills) {
      assert.ok(Object.hasOwn(SKILLS, skill), `unknown skill ${skill} on ${name}`);
    }
    assert.ok(details.featureName.length > 0, `expected featureName for ${name}`);
    assert.ok(details.feature.length > 0, `expected feature for ${name}`);
  }
  assert.deepEqual(backgroundDetails('Criminal')?.skills, ['Deception', 'Stealth']);
  assert.deepEqual(backgroundDetails('Sage')?.skills, ['Arcana', 'History']);
  assert.deepEqual(backgroundDetails('Commercial Pilot')?.skills, ['Perception', 'Piloting']);
  assert.equal(backgroundDetails(''), null);
  assert.equal(backgroundDetails('Bounty Hunter'), null);
  assert.equal(backgroundDetails('toString'), null);
});

test('derives background details, supports custom overrides, and formats characterTitle', () => {
  const base = newCharacter();
  assert.deepEqual(characterBackgroundDetails(base), {
    name: '',
    featureName: '',
    feature: '',
    tools: [],
    languages: [],
  });
  assert.equal(hasCustomBackgroundDetails(base), false);

  const sample = sampleCharacter();
  assert.equal(sample.background, 'Commercial Pilot');
  assert.equal(characterTitle(sample), 'Level 4 · Human · Rogue · Commercial Pilot');
  assert.deepEqual(characterBackgroundDetails(sample), {
    name: 'Commercial Pilot',
    featureName: BACKGROUND_DETAILS['Commercial Pilot'].featureName,
    feature: BACKGROUND_DETAILS['Commercial Pilot'].feature,
    tools: ['Ship maintenance tools'],
    languages: ['One of your choice'],
  });
  assert.equal(hasCustomBackgroundDetails(sample), false);
  assert.equal(hasCustomBackgroundProficiencies(sample), false);

  // Customizing a preset background preserves unspecified defaults while tracking overrides.
  const customized = {
    ...sample,
    languages: ['Common', 'Vect'],
    backgroundFeature: 'You know every docking master in the outer rim.',
  };
  assert.deepEqual(characterBackgroundDetails(customized), {
    name: 'Commercial Pilot',
    featureName: 'Take-off Checklist',
    feature: 'You know every docking master in the outer rim.',
    tools: ['Ship maintenance tools'],
    languages: ['Common', 'Vect'],
  });
  assert.equal(hasCustomBackgroundDetails(customized), true);
  assert.equal(hasCustomBackgroundProficiencies(customized), true);

  // Explicitly clearing tools and feature on a preset background respects empty overrides.
  const cleared = {
    ...base,
    background: 'Criminal',
    toolProficiencies: [],
    backgroundFeatureName: '',
    backgroundFeature: '',
  };
  assert.deepEqual(characterBackgroundDetails(cleared), {
    name: 'Criminal',
    featureName: '',
    feature: '',
    tools: [],
    languages: [],
  });
  assert.equal(hasCustomBackgroundDetails(cleared), true);
  assert.equal(hasCustomBackgroundProficiencies(cleared), true);

  // Custom homebrew background keeps user-authored feature, tools, and languages.
  const homebrew = {
    ...base,
    background: 'Bounty Hunter',
    backgroundFeatureName: 'Guild License',
    backgroundFeature: 'You can pull active warrants from any sector terminal.',
    toolProficiencies: ['Tracking kit'],
    languages: ['Undercommon'],
  };
  assert.equal(characterTitle(homebrew), 'Level 1 · Bounty Hunter');
  assert.deepEqual(characterBackgroundDetails(homebrew), {
    name: 'Bounty Hunter',
    featureName: 'Guild License',
    feature: 'You can pull active warrants from any sector terminal.',
    tools: ['Tracking kit'],
    languages: ['Undercommon'],
  });
  assert.equal(hasCustomBackgroundDetails(homebrew), true);

  assert.equal(textOverride('  Researcher  ', 'Researcher'), undefined);
  assert.equal(textOverride('  Archivist  ', 'Researcher'), 'Archivist');
  assert.equal(textOverride('   ', 'Researcher'), '');
});
