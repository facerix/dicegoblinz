import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import {
  ABILITIES,
  ANCESTRIES,
  ANCESTRY_SIZES,
  ARMOR_PROFICIENCIES,
  BACKGROUNDS,
  BACKGROUND_DETAILS,
  CLASSES,
  CLASS_DETAILS,
  DARK_MATTER_BACKGROUNDS,
  KADE_ACADEMY_BACKGROUNDS,
  NEAR_HUMAN_SUBTYPES,
  SIZES,
  SKILLS,
  STANDARD_BACKGROUNDS,
  WEAPON_PROFICIENCIES,
  ancestryDefaultSize,
  ancestryHasSubtype,
  appendStartingEquipment,
  backgroundDetails,
  backgroundFeaturesFor,
  backgroundStartingEquipment,
  characterBackgroundDetails,
  characterBackgroundImage,
  characterProficiencies,
  characterSavingThrowProficient,
  characterSize,
  characterTitle,
  classBackgroundImage,
  classDetails,
  classFeaturesFor,
  classHitDie,
  classProficiencies,
  classSavingThrows,
  classStartingEquipment,
  classToolProficiencies,
  combineStartingEquipment,
  customBackgroundImage,
  defaultToolProficiencies,
  formatStartingEquipment,
  hasCustomBackgroundDetails,
  hasCustomBackgroundProficiencies,
  hasCustomProficiencies,
  isCharacterBackground,
  isCharacterSize,
  newCharacter,
  normalizeProficiencyList,
  parseProficiencyText,
  picklistOptions,
  proficiencyOverride,
  sameProficiencyList,
  sampleCharacter,
  savingThrowBonus,
  startingEquipmentFor,
  startingFeaturesFor,
  startingHitPoints,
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
    assert.deepEqual(classDetails(role), CLASS_DETAILS[role]);
    assert.ok(CLASS_DETAILS[role].subclasses.length > 0, `expected subclasses for ${role}`);
    assert.deepEqual(subclassesForClass(role), CLASS_DETAILS[role].subclasses);
  }
  assert.deepEqual(subclassesForClass('Rogue'), ['Thief', 'Infiltrator', 'Jumper']);
  assert.deepEqual(subclassesForClass('Wizard'), ['School of Evocation', 'School of Automata']);
  assert.deepEqual(subclassesForClass(''), []);
  assert.deepEqual(subclassesForClass('Gadgeteer'), []);
  assert.deepEqual(subclassesForClass('toString'), []);
  assert.equal(classDetails(''), null);
  assert.equal(classDetails('toString'), null);
});

test('ancestryHasSubtype is true only for Near-Human and defines preset subtypes', () => {
  assert.equal(ancestryHasSubtype('Near-Human'), true);
  assert.equal(ancestryHasSubtype('Human'), false);
  assert.equal(ancestryHasSubtype(''), false);
  assert.deepEqual(NEAR_HUMAN_SUBTYPES, [
    'Android',
    'Aquatic',
    'Beastman',
    'Green skin',
    'Grue',
    'Porterling',
    'Proto-man',
    'Reptiloid',
    'Roguean',
    'Simian',
    'Warped',
  ]);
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
    assert.equal(classBackgroundImage(role), CLASS_DETAILS[role].backgroundImage);
    assert.equal(characterBackgroundImage({ ...base, role }), CLASS_DETAILS[role].backgroundImage);
    const assetUrl = new URL(`../..${CLASS_DETAILS[role].backgroundImage}`, import.meta.url);
    assert.equal(existsSync(assetUrl), true, `missing class placeholder asset for ${role}`);
  }
  assert.equal(classBackgroundImage(''), null);
  assert.equal(classBackgroundImage('Gadgeteer'), null);
  assert.equal(characterBackgroundImage(base), null);

  // Sample character uses its class placeholder (Rogue) and has no custom artwork.
  const sample = sampleCharacter();
  assert.equal(customBackgroundImage(sample), null);
  assert.equal(characterBackgroundImage(sample), CLASS_DETAILS.Rogue.backgroundImage);

  // Legacy Asha Drift path in existing localStorage falls back to the class placeholder.
  const legacy = { ...sample, backgroundImage: '/images/asha-drift.jpg' };
  assert.equal(customBackgroundImage(legacy), null);
  assert.equal(characterBackgroundImage(legacy), CLASS_DETAILS.Rogue.backgroundImage);

  // Explicit user-uploaded artwork takes precedence over the class placeholder.
  const custom = { ...base, role: 'Wizard', backgroundImage: 'data:image/jpeg;base64,abc' };
  assert.equal(customBackgroundImage(custom), 'data:image/jpeg;base64,abc');
  assert.equal(characterBackgroundImage(custom), 'data:image/jpeg;base64,abc');

  // Clearing custom artwork (null) reverts to the class placeholder.
  assert.equal(
    characterBackgroundImage({ ...base, role: 'Wizard', backgroundImage: null }),
    CLASS_DETAILS.Wizard.backgroundImage
  );
});

test('maps every core class to its SRD 5.1 armor and weapon proficiencies', () => {
  for (const role of CLASSES) {
    assert.deepEqual(classProficiencies(role), {
      armor: CLASS_DETAILS[role].armor,
      weapons: CLASS_DETAILS[role].weapons,
    });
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
  assert.deepEqual(characterProficiencies(sample), {
    armor: CLASS_DETAILS.Rogue.armor,
    weapons: CLASS_DETAILS.Rogue.weapons,
  });
  assert.equal(hasCustomProficiencies(sample), false);

  // Adding a weapon proficiency marks the character as customized while preserving armor defaults.
  const withBlasters = {
    ...sample,
    weaponProficiencies: [...CLASS_DETAILS.Rogue.weapons, 'Blasters'],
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
      CLASS_DETAILS.Barbarian.armor,
      ARMOR_PROFICIENCIES
    ),
    undefined
  );
  assert.deepEqual(
    proficiencyOverride(
      ['Light armor', 'Medium armor', 'Heavy armor', 'Shields'],
      CLASS_DETAILS.Barbarian.armor,
      ARMOR_PROFICIENCIES
    ),
    ['Light armor', 'Medium armor', 'Heavy armor', 'Shields']
  );
  assert.deepEqual(proficiencyOverride([], CLASS_DETAILS.Fighter.armor, ARMOR_PROFICIENCIES), []);
});

test('defines class saving throws, tool proficiencies, skill choices, and starting features', () => {
  for (const role of CLASSES) {
    const details = CLASS_DETAILS[role];
    assert.equal(details.savingThrows.length, 2, `expected 2 saving throws for ${role}`);
    assert.notEqual(details.savingThrows[0], details.savingThrows[1]);
    for (const ability of details.savingThrows) {
      assert.ok(Object.hasOwn(ABILITIES, ability), `invalid save ability ${ability} for ${role}`);
    }
    assert.deepEqual(classSavingThrows(role), details.savingThrows);
    assert.deepEqual(classToolProficiencies(role), details.tools);
    assert.ok(details.skillChoices.count > 0);
    assert.ok(details.skillChoices.options.length >= details.skillChoices.count);
    for (const skill of details.skillChoices.options) {
      assert.ok(Object.hasOwn(SKILLS, skill), `unknown skill option ${skill} on ${role}`);
    }
    assert.ok(classFeaturesFor(role, 1).length > 0, `expected level-1 features for ${role}`);
  }
  assert.deepEqual(classSavingThrows('Barbarian'), ['str', 'con']);
  assert.deepEqual(classSavingThrows('Rogue'), ['dex', 'int']);
  assert.deepEqual(classSavingThrows('Wizard'), ['int', 'wis']);
  assert.deepEqual(classSavingThrows(''), []);
  assert.deepEqual(classSavingThrows('toString'), []);
  assert.deepEqual(
    classFeaturesFor('Barbarian', 1).map(f => f.name),
    ['Rage', 'Unarmored Defense']
  );
  assert.deepEqual(classFeaturesFor('Barbarian', 0), []);
  assert.deepEqual(classFeaturesFor('toString', 5), []);

  // Saving throw proficiency derives from class when unset and respects explicit overrides.
  const sample = sampleCharacter();
  assert.equal(characterSavingThrowProficient(sample, 'dex'), true);
  assert.equal(characterSavingThrowProficient(sample, 'int'), true);
  assert.equal(characterSavingThrowProficient(sample, 'str'), false);
  // Sample Rogue: level 4 (+2 prof), DEX 14 (+2), INT 16 (+3), STR 8 (-1).
  assert.equal(savingThrowBonus(sample, 'dex'), 4);
  assert.equal(savingThrowBonus(sample, 'int'), 5);
  assert.equal(savingThrowBonus(sample, 'str'), -1);

  const overriddenSaves = {
    ...sample,
    savingThrows: {
      dex: { proficient: false, adjustment: 1 },
      wis: { proficient: true, adjustment: 0 },
    },
  };
  assert.equal(characterSavingThrowProficient(overriddenSaves, 'dex'), false);
  assert.equal(characterSavingThrowProficient(overriddenSaves, 'wis'), true);
  assert.equal(savingThrowBonus(overriddenSaves, 'dex'), 3);
  assert.equal(savingThrowBonus(overriddenSaves, 'wis'), 3);

  // Tool proficiencies combine class and background without duplicates.
  assert.deepEqual(defaultToolProficiencies('Rogue', 'Commercial Pilot'), [
    "Thieves' tools",
    'Ship maintenance tools',
  ]);
  assert.deepEqual(defaultToolProficiencies('Rogue', 'Criminal'), [
    "Thieves' tools",
    'One gaming set',
  ]);
});

test('defines standard 5e and Dark Matter 5e backgrounds with valid skills and features', () => {
  assert.deepEqual(BACKGROUNDS, [
    ...KADE_ACADEMY_BACKGROUNDS,
    ...DARK_MATTER_BACKGROUNDS,
    ...STANDARD_BACKGROUNDS,
  ]);
  for (const name of BACKGROUNDS) {
    assert.equal(isCharacterBackground(name), true);
    const details = backgroundDetails(name);
    assert.deepEqual(details, BACKGROUND_DETAILS[name]);
    assert.ok(details);
    assert.ok(
      details.skills.length > 0 || (details.skillChoices?.count ?? 0) > 0,
      `expected skills or skillChoices for ${name}`
    );
    for (const skill of details.skills) {
      assert.ok(Object.hasOwn(SKILLS, skill), `unknown skill ${skill} on ${name}`);
    }
    if (details.skillChoices) {
      assert.ok(details.skillChoices.count > 0, `invalid skillChoices count on ${name}`);
      assert.ok(
        details.skillChoices.options.length >= details.skillChoices.count,
        `too few skillChoices options on ${name}`
      );
      for (const skill of details.skillChoices.options) {
        assert.ok(Object.hasOwn(SKILLS, skill), `unknown skill option ${skill} on ${name}`);
      }
    }
    // Tools and languages round-trip cleanly through the comma-separated proficiency editor.
    assert.deepEqual(
      normalizeProficiencyList(parseProficiencyText(details.tools.join(', '))),
      normalizeProficiencyList(details.tools),
      `tools should not split on commas for ${name}`
    );
    assert.deepEqual(
      normalizeProficiencyList(parseProficiencyText(details.languages.join(', '))),
      normalizeProficiencyList(details.languages),
      `languages should not split on commas for ${name}`
    );
    assert.ok(details.featureName.length > 0, `expected featureName for ${name}`);
    assert.ok(details.feature.length > 0, `expected feature for ${name}`);
  }
  assert.deepEqual(backgroundDetails('Criminal')?.skills, ['Deception', 'Stealth']);
  assert.deepEqual(backgroundDetails('Sage')?.skills, ['Arcana', 'History']);
  assert.deepEqual(backgroundDetails('Commercial Pilot')?.skills, ['Perception', 'Piloting']);

  // Kade Academy Cadet tracks share the cadet core and add track-specific choices and gear.
  assert.equal(KADE_ACADEMY_BACKGROUNDS.length, 5);
  for (const track of KADE_ACADEMY_BACKGROUNDS) {
    const details = backgroundDetails(track);
    assert.ok(details);
    assert.deepEqual(details.skills, ['Athletics']);
    assert.equal(details.skillChoices?.count, 1);
    assert.equal(details.skillChoices?.options.length, 2);
    assert.deepEqual(details.languages, []);
    assert.equal(details.featureName, 'Seamless Doctrine');
    assert.deepEqual(
      backgroundFeaturesFor(track).map(feature => feature.name),
      ['Imperial Standard (Military Code/Sign)', 'Short-Hand Comms', 'Squad Readiness Pool']
    );
    assert.deepEqual(backgroundFeaturesFor(track)[2].rolls, [
      { name: 'Readiness Die', formula: '1d6' },
    ]);
    assert.equal(details.equipment.at(-1), '50 CR');
  }
  assert.deepEqual(backgroundFeaturesFor('Commercial Pilot'), []);
  assert.deepEqual(backgroundFeaturesFor(''), []);
  assert.deepEqual(backgroundFeaturesFor('toString'), []);

  const fighterCadet = startingFeaturesFor(
    'Fighter',
    1,
    'Kade Academy Cadet: Tactical / Line Command'
  );
  assert.deepEqual(
    fighterCadet.classFeatures.map(feature => feature.name),
    ['Fighting Style', 'Second Wind']
  );
  assert.deepEqual(
    fighterCadet.backgroundFeatures.map(feature => feature.name),
    ['Imperial Standard (Military Code/Sign)', 'Short-Hand Comms', 'Squad Readiness Pool']
  );
  assert.deepEqual(
    fighterCadet.combined.map(feature => feature.name),
    [
      'Fighting Style',
      'Second Wind',
      'Imperial Standard (Military Code/Sign)',
      'Short-Hand Comms',
      'Squad Readiness Pool',
    ]
  );
  assert.deepEqual(backgroundDetails('Kade Academy Cadet: Tactical / Line Command')?.skillChoices, {
    count: 1,
    options: ['Intimidation', 'Persuasion'],
  });
  assert.deepEqual(backgroundDetails('Kade Academy Cadet: Engineering & Void Ops')?.skillChoices, {
    count: 1,
    options: ['Data', 'Technology'],
  });
  assert.deepEqual(backgroundDetails('Kade Academy Cadet: Recon & Xenobiology')?.skillChoices, {
    count: 1,
    options: ['Perception', 'Survival'],
  });
  assert.deepEqual(backgroundDetails('Kade Academy Cadet: Medical & Support')?.skillChoices, {
    count: 1,
    options: ['Medicine', 'Insight'],
  });
  assert.deepEqual(backgroundDetails('Kade Academy Cadet: Signals & Intelligence')?.skillChoices, {
    count: 1,
    options: ['Deception', 'Data'],
  });
  assert.equal(
    backgroundDetails('Kade Academy Cadet: Medical & Support')?.equipment.includes(
      '2 Emergency Stim-patches'
    ),
    true
  );

  assert.equal(backgroundDetails(''), null);
  assert.equal(backgroundDetails('Kade Academy Cadet'), null);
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
    tools: ["Thieves' tools", 'Ship maintenance tools'],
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
    tools: ["Thieves' tools", 'Ship maintenance tools'],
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

test('derives character Size from ancestry with optional overrides', () => {
  assert.deepEqual(SIZES, ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan']);
  for (const ancestry of ANCESTRIES) {
    assert.equal(ancestryDefaultSize(ancestry), ANCESTRY_SIZES[ancestry]);
    assert.equal(isCharacterSize(ANCESTRY_SIZES[ancestry]), true);
  }
  assert.equal(ancestryDefaultSize('Gnome'), 'Small');
  assert.equal(ancestryDefaultSize('Human'), 'Medium');
  assert.equal(ancestryDefaultSize(''), 'Medium');
  assert.equal(ancestryDefaultSize('toString'), 'Medium');
  assert.equal(isCharacterSize('Colossal'), false);

  const base = newCharacter();
  assert.equal(characterSize(base), 'Medium');
  assert.equal(characterSize({ ...base, ancestry: 'Gnome' }), 'Small');
  assert.equal(characterSize({ ...base, ancestry: 'Amoeboid', size: 'Small' }), 'Small');
  assert.equal(characterSize({ ...base, ancestry: 'Gnome', size: 'Medium' }), 'Medium');
});

test('provides SRD starting equipment by class and background and formats inventory additions', () => {
  for (const role of CLASSES) {
    assert.deepEqual(classStartingEquipment(role), CLASS_DETAILS[role].equipment);
    assert.ok(CLASS_DETAILS[role].equipment.length > 0, `expected starting gear for ${role}`);
  }
  assert.deepEqual(classStartingEquipment('Barbarian'), [
    'Greataxe',
    '4 Handaxes',
    "Explorer's Pack",
    '15 CR',
  ]);
  assert.deepEqual(backgroundStartingEquipment('Soldier'), [
    'Spear',
    'Shortbow',
    '20 Arrows',
    'Gaming Set',
    "Healer's Kit",
    'Quiver',
    "Traveler's Clothes",
    '14 CR',
  ]);
  assert.deepEqual(classStartingEquipment(''), []);
  assert.deepEqual(classStartingEquipment('toString'), []);
  assert.deepEqual(backgroundStartingEquipment('Bounty Hunter'), []);
  assert.deepEqual(backgroundStartingEquipment('toString'), []);

  const barbarianSoldier = startingEquipmentFor('Barbarian', 'Soldier');
  assert.deepEqual(barbarianSoldier.combined, [
    'Greataxe',
    '4 Handaxes',
    "Explorer's Pack",
    'Spear',
    'Shortbow',
    '20 Arrows',
    'Gaming Set',
    "Healer's Kit",
    'Quiver',
    "Traveler's Clothes",
    '29 CR',
  ]);

  assert.deepEqual(combineStartingEquipment(['Blaster', '10 CR', '15 GP', '25 CR']), [
    'Blaster',
    '35 CR',
    '15 GP',
  ]);
  assert.equal(formatStartingEquipment(['Greataxe', '15 CR']), 'Greataxe\n15 CR');
  assert.equal(appendStartingEquipment('', ['Greataxe', '15 CR']), 'Greataxe\n15 CR');
  assert.equal(
    appendStartingEquipment('Blaster\n', ['Greataxe', '15 CR']),
    'Blaster\nGreataxe\n15 CR'
  );
});

test('calculates starting HP from class hit die, Constitution, and level', () => {
  for (const role of CLASSES) {
    const hitDie = CLASS_DETAILS[role].hitDie;
    assert.equal(classHitDie(role), hitDie);
    assert.equal(startingHitPoints(role), hitDie);
    assert.equal(startingHitPoints(role, 14, 1), hitDie + 2);
  }
  assert.equal(classHitDie(''), null);
  assert.equal(classHitDie('Gadgeteer'), null);
  assert.equal(classHitDie('toString'), null);

  // Level 1 across hit dice and positive/negative Constitution modifiers.
  assert.equal(startingHitPoints('Barbarian', 16, 1), 15);
  assert.equal(startingHitPoints('Fighter', 12, 1), 11);
  assert.equal(startingHitPoints('Wizard', 8, 1), 5);

  // Higher-level characters use fixed SRD progression: hitDie + conMod at level 1,
  // then (hitDie / 2 + 1) + conMod for each additional level.
  assert.equal(startingHitPoints('Barbarian', 16, 5), 55);
  assert.equal(startingHitPoints('Fighter', 12, 3), 25);
  assert.equal(startingHitPoints('Wizard', 14, 4), 26);

  // Matches sample character Asha Drift (Level 4 Rogue, CON 14 -> 10 + 3 * 7 = 31).
  const sample = sampleCharacter();
  assert.equal(startingHitPoints(sample.role, sample.abilities.con, sample.level), sample.maxHp);

  // Enforces a minimum of 1 HP gained per level for very low Constitution.
  assert.equal(startingHitPoints('Wizard', 1, 1), 1);
  assert.equal(startingHitPoints('Wizard', 1, 3), 3);

  // Returns null for unknown classes or invalid level/Constitution inputs.
  assert.equal(startingHitPoints('', 10, 1), null);
  assert.equal(startingHitPoints('Gadgeteer', 14, 1), null);
  assert.equal(startingHitPoints('toString', 14, 1), null);
  assert.equal(startingHitPoints('Fighter', 10, 0), null);
  assert.equal(startingHitPoints('Fighter', 10, -1), null);
  assert.equal(startingHitPoints('Fighter', Number.NaN, 1), null);
  assert.equal(startingHitPoints('Fighter', 10, Number.NaN), null);
});
