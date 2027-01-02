import type { DataRecord } from '/src/DataStore.js';

export const ABILITIES = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
} as const;

export type Ability = keyof typeof ABILITIES;

export const SKILLS = {
  Acrobatics: 'dex',
  'Animal Handling': 'wis',
  Arcana: 'int',
  Athletics: 'str',
  Data: 'int',
  Deception: 'cha',
  History: 'int',
  Insight: 'wis',
  Intimidation: 'cha',
  Investigation: 'int',
  Medicine: 'wis',
  Nature: 'int',
  Perception: 'wis',
  Performance: 'cha',
  Persuasion: 'cha',
  Piloting: 'dex',
  Religion: 'int',
  'Sleight of Hand': 'dex',
  Stealth: 'dex',
  Survival: 'wis',
  Technology: 'int',
} as const satisfies Record<string, Ability>;

export type Skill = keyof typeof SKILLS;

export const ANCESTRIES = [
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
] as const;

export type Ancestry = (typeof ANCESTRIES)[number];

export const NEAR_HUMAN_ANCESTRY: Ancestry = 'Near-Human';

export const NEAR_HUMAN_SUBTYPES = [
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
] as const;

export type NearHumanSubtype = (typeof NEAR_HUMAN_SUBTYPES)[number];

export const SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'] as const;

export type CharacterSize = (typeof SIZES)[number];

export const DEFAULT_SIZE: CharacterSize = 'Medium';

export const ANCESTRY_SIZES = {
  Amoeboid: 'Medium',
  'Avia-ra': 'Medium',
  Dwarf: 'Medium',
  Elf: 'Medium',
  Gnome: 'Small',
  Human: 'Medium',
  Nautilid: 'Medium',
  'Near-Human': 'Medium',
  Orc: 'Medium',
  Skathári: 'Medium',
  Vect: 'Medium',
  Wrothian: 'Medium',
} as const satisfies Record<Ancestry, CharacterSize>;

export function isCharacterSize(value: string): value is CharacterSize {
  return (SIZES as readonly string[]).includes(value);
}

export function ancestryDefaultSize(ancestry: string): CharacterSize {
  return Object.hasOwn(ANCESTRY_SIZES, ancestry)
    ? ANCESTRY_SIZES[ancestry as Ancestry]
    : DEFAULT_SIZE;
}

export const CLASSES = [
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
] as const;

export type CharacterClass = (typeof CLASSES)[number];

export const ARMOR_PROFICIENCIES = [
  'Light armor',
  'Medium armor',
  'Heavy armor',
  'Shields',
] as const;

export type ArmorProficiency = (typeof ARMOR_PROFICIENCIES)[number];

export const WEAPON_PROFICIENCIES = ['Simple weapons', 'Martial weapons'] as const;

export type WeaponProficiency = (typeof WEAPON_PROFICIENCIES)[number];

export interface EquipmentProficiencies {
  armor: readonly string[];
  weapons: readonly string[];
}

export interface FeatureTemplate {
  name: string;
  description: string;
  rolls?: readonly NamedRoll[];
}

export interface ClassFeatureTemplate extends FeatureTemplate {
  level: number;
}

export interface SkillChoices {
  count: number;
  options: readonly Skill[];
}

export type ClassSkillChoices = SkillChoices;

export interface ClassDefinition {
  subclasses: readonly string[];
  backgroundImage: string;
  hitDie: 6 | 8 | 10 | 12;
  savingThrows: readonly [Ability, Ability];
  armor: readonly string[];
  weapons: readonly string[];
  tools: readonly string[];
  skillChoices: ClassSkillChoices;
  equipment: readonly string[];
  features: readonly ClassFeatureTemplate[];
}

const ALL_SKILLS = Object.keys(SKILLS) as readonly Skill[];

// SRD class definitions (subclasses, artwork, hit die, saves, proficiencies, starting gear, and features).
// Extend subclasses, equipment, or features with campaign-specific options as needed.
export const CLASS_DETAILS = {
  Barbarian: {
    subclasses: ['Path of the Berserker', 'Path of the Dreadnought', 'Path of the Wrecker'],
    backgroundImage: '/images/classes/barbarian.jpg',
    hitDie: 12,
    savingThrows: ['str', 'con'],
    armor: ['Light armor', 'Medium armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
    tools: [],
    skillChoices: {
      count: 2,
      options: ['Animal Handling', 'Athletics', 'Intimidation', 'Nature', 'Perception', 'Survival'],
    },
    equipment: ['Greataxe', '4 Handaxes', "Explorer's Pack", '15 CR'],
    features: [
      {
        level: 1,
        name: 'Rage',
        description:
          'Enter a furious rage as a bonus action, gaining advantage on Strength checks and saving throws, bonus melee damage, and resistance to bludgeoning, piercing, and slashing damage.',
      },
      {
        level: 1,
        name: 'Unarmored Defense',
        description:
          'While not wearing armor, your Armor Class equals 10 + your Dexterity modifier + your Constitution modifier. You can still use a shield.',
      },
    ],
  },
  Bard: {
    subclasses: ['College of Lore', 'College of the Spheres'],
    backgroundImage: '/images/classes/bard.jpg',
    hitDie: 8,
    savingThrows: ['dex', 'cha'],
    armor: ['Light armor'],
    weapons: ['Simple weapons', 'Hand crossbows', 'Longswords', 'Rapiers', 'Shortswords'],
    tools: ['Three musical instruments'],
    skillChoices: {
      count: 3,
      options: ALL_SKILLS,
    },
    equipment: ['Leather Armor', '2 Daggers', 'Musical Instrument', "Entertainer's Pack", '19 CR'],
    features: [
      {
        level: 1,
        name: 'Bardic Inspiration',
        description:
          'Use a bonus action to inspire a creature within 60 feet with a Bardic Inspiration die it can add to an ability check, attack roll, or saving throw.',
      },
      {
        level: 1,
        name: 'Spellcasting',
        description: 'Cast bard spells using Charisma as your spellcasting ability.',
      },
    ],
  },
  Cleric: {
    subclasses: ['Life Domain', 'Sun Above Domain', 'Void Domain'],
    backgroundImage: '/images/classes/cleric.jpg',
    hitDie: 8,
    savingThrows: ['wis', 'cha'],
    armor: ['Light armor', 'Medium armor', 'Shields'],
    weapons: ['Simple weapons'],
    tools: [],
    skillChoices: {
      count: 2,
      options: ['History', 'Insight', 'Medicine', 'Persuasion', 'Religion'],
    },
    equipment: ['Chain Shirt', 'Shield', 'Mace', 'Holy Symbol', "Priest's Pack", '7 CR'],
    features: [
      {
        level: 1,
        name: 'Spellcasting',
        description: 'Prepare and cast cleric spells using Wisdom as your spellcasting ability.',
      },
      {
        level: 1,
        name: 'Divine Order',
        description:
          'Choose Protector (martial weapons and heavy armor) or Thaumaturge (an extra cantrip and a Wisdom bonus to Arcana and Religion checks).',
      },
    ],
  },
  Druid: {
    subclasses: ['Circle of the Land', 'Circle of Configuration', 'Circle of the Obelisk'],
    backgroundImage: '/images/classes/druid.jpg',
    hitDie: 8,
    savingThrows: ['int', 'wis'],
    armor: ['Light armor', 'Medium armor', 'Shields'],
    weapons: [
      'Clubs',
      'Daggers',
      'Darts',
      'Javelins',
      'Maces',
      'Quarterstaffs',
      'Scimitars',
      'Sickles',
      'Slings',
      'Spears',
    ],
    tools: ['Herbalism kit'],
    skillChoices: {
      count: 2,
      options: [
        'Arcana',
        'Animal Handling',
        'Insight',
        'Medicine',
        'Nature',
        'Perception',
        'Religion',
        'Survival',
      ],
    },
    equipment: [
      'Leather Armor',
      'Shield',
      'Sickle',
      'Druidic Focus (Quarterstaff)',
      "Explorer's Pack",
      'Herbalism Kit',
      '9 CR',
    ],
    features: [
      {
        level: 1,
        name: 'Druidic',
        description:
          'You know Druidic, the secret language of druids, and always have Speak with Animals prepared.',
      },
      {
        level: 1,
        name: 'Spellcasting',
        description: 'Prepare and cast druid spells using Wisdom as your spellcasting ability.',
      },
      {
        level: 1,
        name: 'Primal Order',
        description:
          'Choose Magician (an extra cantrip and a Wisdom bonus to Arcana and Nature checks) or Warden (martial weapons and medium armor).',
      },
    ],
  },
  Fighter: {
    subclasses: ['Champion', 'Space Marine'],
    backgroundImage: '/images/classes/fighter.jpg',
    hitDie: 10,
    savingThrows: ['str', 'con'],
    armor: ['Light armor', 'Medium armor', 'Heavy armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
    tools: [],
    skillChoices: {
      count: 2,
      options: [
        'Acrobatics',
        'Animal Handling',
        'Athletics',
        'History',
        'Insight',
        'Intimidation',
        'Perception',
        'Persuasion',
        'Survival',
      ],
    },
    equipment: ['Chain Mail', 'Greatsword', 'Flail', '8 Javelins', "Dungeoneer's Pack", '4 CR'],
    features: [
      {
        level: 1,
        name: 'Fighting Style',
        description:
          'Adopt a specialized combat style suited to your preferred weapons and tactics.',
      },
      {
        level: 1,
        name: 'Second Wind',
        description:
          'Use a bonus action to draw on your stamina and regain 1d10 + your fighter level hit points.',
      },
    ],
  },
  Monk: {
    subclasses: ['Way of the Open Hand', 'Way of Gravity'],
    backgroundImage: '/images/classes/monk.jpg',
    hitDie: 8,
    savingThrows: ['str', 'dex'],
    armor: [],
    weapons: ['Simple weapons', 'Shortswords'],
    tools: ["One artisan's tools or musical instrument"],
    skillChoices: {
      count: 2,
      options: ['Acrobatics', 'Athletics', 'History', 'Insight', 'Religion', 'Stealth'],
    },
    equipment: [
      'Spear',
      '5 Daggers',
      "Artisan's Tools or Musical Instrument",
      "Explorer's Pack",
      '11 CR',
    ],
    features: [
      {
        level: 1,
        name: 'Martial Arts',
        description:
          'Use Dexterity for unarmed strikes and monk weapons, roll your Martial Arts die for damage, and make an unarmed strike as a bonus action.',
      },
      {
        level: 1,
        name: 'Unarmored Defense',
        description:
          'While wearing no armor and not wielding a shield, your Armor Class equals 10 + your Dexterity modifier + your Wisdom modifier.',
      },
    ],
  },
  Paladin: {
    subclasses: ['Oath of Devotion', 'Oatth of the Sepulcher'],
    backgroundImage: '/images/classes/paladin.jpg',
    hitDie: 10,
    savingThrows: ['wis', 'cha'],
    armor: ['Light armor', 'Medium armor', 'Heavy armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
    tools: [],
    skillChoices: {
      count: 2,
      options: ['Athletics', 'Insight', 'Intimidation', 'Medicine', 'Persuasion', 'Religion'],
    },
    equipment: [
      'Chain Mail',
      'Shield',
      'Longsword',
      '6 Javelins',
      'Holy Symbol',
      "Priest's Pack",
      '9 CR',
    ],
    features: [
      {
        level: 1,
        name: 'Lay on Hands',
        description:
          'Maintain a healing pool equal to 5 × your paladin level to restore hit points or neutralize poison with a touch.',
      },
      {
        level: 1,
        name: 'Spellcasting',
        description: 'Prepare and cast paladin spells using Charisma as your spellcasting ability.',
      },
    ],
  },
  Ranger: {
    subclasses: ['Hunter', 'Deadeye Sniper'],
    backgroundImage: '/images/classes/ranger.jpg',
    hitDie: 10,
    savingThrows: ['str', 'dex'],
    armor: ['Light armor', 'Medium armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
    tools: [],
    skillChoices: {
      count: 3,
      options: [
        'Animal Handling',
        'Athletics',
        'Insight',
        'Investigation',
        'Nature',
        'Perception',
        'Stealth',
        'Survival',
      ],
    },
    equipment: [
      'Studded Leather Armor',
      'Scimitar',
      'Shortsword',
      'Longbow',
      '20 Arrows',
      'Quiver',
      'Druidic Focus (Sprig of Mistletoe)',
      "Explorer's Pack",
      '7 CR',
    ],
    features: [
      {
        level: 1,
        name: 'Favored Enemy',
        description:
          "Always have Hunter's Mark prepared and cast it a limited number of times without expending a spell slot.",
      },
      {
        level: 1,
        name: 'Spellcasting',
        description: 'Prepare and cast ranger spells using Wisdom as your spellcasting ability.',
      },
    ],
  },
  Rogue: {
    subclasses: ['Thief', 'Infiltrator', 'Jumper'],
    backgroundImage: '/images/classes/rogue.jpg',
    hitDie: 8,
    savingThrows: ['dex', 'int'],
    armor: ['Light armor'],
    weapons: ['Simple weapons', 'Hand crossbows', 'Longswords', 'Rapiers', 'Shortswords'],
    tools: ["Thieves' tools"],
    skillChoices: {
      count: 4,
      options: [
        'Acrobatics',
        'Athletics',
        'Deception',
        'Insight',
        'Intimidation',
        'Investigation',
        'Perception',
        'Persuasion',
        'Sleight of Hand',
        'Stealth',
      ],
    },
    equipment: [
      'Leather Armor',
      '2 Daggers',
      'Shortsword',
      'Shortbow',
      '20 Arrows',
      'Quiver',
      "Thieves' Tools",
      "Burglar's Pack",
      '8 CR',
    ],
    features: [
      {
        level: 1,
        name: 'Expertise',
        description: 'Double your proficiency bonus for two chosen skill proficiencies.',
      },
      {
        level: 1,
        name: 'Sneak Attack',
        description:
          'Once per turn, deal extra 1d6 damage when you hit with a finesse or ranged weapon with advantage or an ally adjacent to the target.',
      },
      {
        level: 1,
        name: "Thieves' Cant",
        description:
          'Communicate in secret criminal jargon, ciphers, and hidden symbols understood by fellow rogues.',
      },
    ],
  },
  Sorcerer: {
    subclasses: ['Draconic Bloodline', 'Nanite Host', 'Radiation Freak'],
    backgroundImage: '/images/classes/sorcerer.jpg',
    hitDie: 6,
    savingThrows: ['con', 'cha'],
    armor: [],
    weapons: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light crossbows'],
    tools: [],
    skillChoices: {
      count: 2,
      options: ['Arcana', 'Deception', 'Insight', 'Intimidation', 'Persuasion', 'Religion'],
    },
    equipment: ['Spear', '2 Daggers', 'Arcane Focus (Crystal)', "Dungeoneer's Pack", '28 CR'],
    features: [
      {
        level: 1,
        name: 'Innate Sorcery',
        description:
          'Use a bonus action to unleash raw magic for 1 minute, raising your sorcerer spell save DC by 1 and granting advantage on sorcerer spell attack rolls.',
      },
      {
        level: 1,
        name: 'Spellcasting',
        description: 'Cast sorcerer spells using Charisma as your spellcasting ability.',
      },
    ],
  },
  Warlock: {
    subclasses: ['The Fiend', 'The Singularity', 'The Star'],
    backgroundImage: '/images/classes/warlock.jpg',
    hitDie: 8,
    savingThrows: ['wis', 'cha'],
    armor: ['Light armor'],
    weapons: ['Simple weapons'],
    tools: [],
    skillChoices: {
      count: 2,
      options: [
        'Arcana',
        'Deception',
        'History',
        'Intimidation',
        'Investigation',
        'Nature',
        'Religion',
      ],
    },
    equipment: [
      'Leather Armor',
      'Sickle',
      '2 Daggers',
      'Arcane Focus (Orb)',
      'Book (Occult Lore)',
      "Scholar's Pack",
      '15 CR',
    ],
    features: [
      {
        level: 1,
        name: 'Eldritch Invocations',
        description: 'Learn forbidden magical talents that enhance your spells and abilities.',
      },
      {
        level: 1,
        name: 'Pact Magic',
        description:
          'Cast warlock spells using Charisma; your spell slots recharge on a short or long rest.',
      },
    ],
  },
  Wizard: {
    subclasses: ['School of Evocation', 'School of Automata'],
    backgroundImage: '/images/classes/wizard.jpg',
    hitDie: 6,
    savingThrows: ['int', 'wis'],
    armor: [],
    weapons: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light crossbows'],
    tools: [],
    skillChoices: {
      count: 2,
      options: ['Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Nature', 'Religion'],
    },
    equipment: [
      '2 Daggers',
      'Arcane Focus (Quarterstaff)',
      'Robe',
      'Spellbook',
      "Scholar's Pack",
      '5 CR',
    ],
    features: [
      {
        level: 1,
        name: 'Arcane Recovery',
        description:
          'Once per day during a short rest, recover expended spell slots with a combined level up to half your wizard level (rounded up).',
      },
      {
        level: 1,
        name: 'Ritual Adept',
        description:
          'Cast any spell with the Ritual tag from your spellbook as a ritual without preparing it.',
      },
      {
        level: 1,
        name: 'Spellcasting',
        description:
          'Prepare and cast wizard spells from your spellbook using Intelligence as your spellcasting ability.',
      },
    ],
  },
} as const satisfies Record<CharacterClass, ClassDefinition>;

export function isCharacterClass(value: string): value is CharacterClass {
  return Object.hasOwn(CLASS_DETAILS, value);
}

export function classDetails(role?: string): ClassDefinition | null {
  const trimmed = role?.trim() ?? '';
  return isCharacterClass(trimmed) ? CLASS_DETAILS[trimmed] : null;
}

export function subclassesForClass(role: string): readonly string[] {
  return classDetails(role)?.subclasses ?? [];
}

export function ancestryHasSubtype(ancestry: string): boolean {
  return ancestry === NEAR_HUMAN_ANCESTRY;
}

export function picklistOptions(values: readonly string[], current?: string): string[] {
  const trimmed = current?.trim() ?? '';
  return trimmed && !values.includes(trimmed) ? [...values, trimmed] : [...values];
}

const EMPTY_PROFICIENCIES: EquipmentProficiencies = { armor: [], weapons: [] };

export function classProficiencies(role: string): EquipmentProficiencies {
  const details = classDetails(role);
  return details ? { armor: details.armor, weapons: details.weapons } : EMPTY_PROFICIENCIES;
}

export function classHitDie(role: string): ClassDefinition['hitDie'] | null {
  return classDetails(role)?.hitDie ?? null;
}

export function classSavingThrows(role: string): readonly Ability[] {
  return classDetails(role)?.savingThrows ?? [];
}

export function classToolProficiencies(role: string): readonly string[] {
  return classDetails(role)?.tools ?? [];
}

export function classStartingEquipment(role: string): readonly string[] {
  return classDetails(role)?.equipment ?? [];
}

export function classFeaturesFor(role: string, level: number): readonly ClassFeatureTemplate[] {
  return (classDetails(role)?.features ?? []).filter(feature => feature.level <= level);
}

export function parseProficiencyText(text: string): string[] {
  return text
    .split(/[,\n]+/)
    .map(item => item.trim())
    .filter(Boolean);
}

export function normalizeProficiencyList(
  values: readonly string[],
  canonical: readonly string[] = []
): string[] {
  const canonicalByKey = new Map(canonical.map(item => [item.toLowerCase(), item]));
  const matchedCanonical = new Set<string>();
  const custom: string[] = [];
  const seenCustom = new Set<string>();
  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    const standard = canonicalByKey.get(key);
    if (standard) {
      matchedCanonical.add(standard);
    } else if (!seenCustom.has(key)) {
      seenCustom.add(key);
      custom.push(trimmed);
    }
  }
  return [...canonical.filter(item => matchedCanonical.has(item)), ...custom];
}

export function sameProficiencyList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

export function proficiencyOverride(
  values: readonly string[],
  defaults: readonly string[],
  canonical: readonly string[] = []
): string[] | undefined {
  const normalized = normalizeProficiencyList(values, canonical);
  return sameProficiencyList(normalized, defaults) ? undefined : normalized;
}

const LEGACY_SAMPLE_BACKGROUND_IMAGE = '/images/asha-drift.jpg';

export function classBackgroundImage(role: string): string | null {
  return classDetails(role)?.backgroundImage ?? null;
}

export const KADE_ACADEMY_BACKGROUNDS = [
  'Kade Academy Cadet: Tactical / Line Command',
  'Kade Academy Cadet: Engineering & Void Ops',
  'Kade Academy Cadet: Recon & Xenobiology',
  'Kade Academy Cadet: Medical & Support',
  'Kade Academy Cadet: Signals & Intelligence',
] as const;

export const DARK_MATTER_BACKGROUNDS = [
  'Commercial Pilot',
  'Exile',
  'Interpreter',
  'Low-Worlder',
  "Ship's Doctor",
] as const;

export const STANDARD_BACKGROUNDS = [
  'Acolyte',
  'Charlatan',
  'Criminal',
  'Entertainer',
  'Folk Hero',
  'Guild Artisan',
  'Hermit',
  'Noble',
  'Outlander',
  'Sage',
  'Sailor',
  'Soldier',
  'Urchin',
] as const;

export const BACKGROUNDS = [
  ...KADE_ACADEMY_BACKGROUNDS,
  ...DARK_MATTER_BACKGROUNDS,
  ...STANDARD_BACKGROUNDS,
] as const;

export type CharacterBackground = (typeof BACKGROUNDS)[number];

export interface BackgroundDefinition {
  source: '5e' | 'Dark Matter';
  skills: readonly Skill[];
  skillChoices?: SkillChoices;
  tools: readonly string[];
  languages: readonly string[];
  equipment: readonly string[];
  featureName: string;
  feature: string;
  features?: readonly FeatureTemplate[];
}

const KADE_CADET_CORE_TOOL = "One of: Ship Maintenance Tools / Circuitry Kit / Mechanist's tools";
const KADE_CADET_CORE_GEAR = [
  'Dress uniform',
  'Utility fatigues',
  'Academy insignia/ring',
  'Encrypted datapad',
  'Magnetic boots',
  'Basic trauma medkit',
] as const;
const KADE_CADET_FEATURE_NAME = 'Seamless Doctrine';
const KADE_CADET_FEATURE =
  'Four years of identical drills, SOPs, and shared trauma have forged your squad into a single tactical unit. Because every member of your party shares the Lakshay Academy Cadet background, you replace standard individual background features with your shared squad perks: Imperial Standard (Military Code/Sign), Short-Hand Comms, and the Squad Readiness Pool.';
const KADE_CADET_FEATURES: readonly FeatureTemplate[] = [
  {
    name: 'Imperial Standard (Military Code/Sign)',
    description:
      'You know imperial military tactical brevity codes, silent hand signals, and encrypted squad jargon understood by fellow Kade Academy cadets and imperial personnel.',
  },
  {
    name: 'Short-Hand Comms',
    description:
      'As long as you can see or hear a squadmate who shares the Kade Academy Cadet background, you can communicate basic tactical intent (flank, breach, hold fire, fall back, cover me, target priority) as a free action using silent academy hand signals or coded comm-clicks—no full-sentence speech required.',
  },
  {
    name: 'Squad Readiness Pool',
    description:
      "Your squad shares a communal pool of d6s equal to the number of cadets in the party, refreshing completely when the squad finishes a long rest. Any cadet can expend 1 die from the pool as a reaction to roll it and add the result to an ally's saving throw, initiative roll, or vehicle/starship check, provided they can see or hear that ally. You can only spend a Readiness Die when acting in accordance with academy training, direct squad coordination, or standard operating procedure.",
    rolls: [{ name: 'Readiness Die', formula: '1d6' }],
  },
];

function kadeCadetTrack(track: {
  skillOptions: readonly [Skill, Skill];
  trackProficiency: string;
  specialtyGear: readonly string[];
}): BackgroundDefinition {
  return {
    source: 'Dark Matter',
    skills: ['Athletics'],
    skillChoices: { count: 1, options: track.skillOptions },
    tools: [KADE_CADET_CORE_TOOL, track.trackProficiency],
    languages: [],
    equipment: [...KADE_CADET_CORE_GEAR, ...track.specialtyGear, '50 CR'],
    featureName: KADE_CADET_FEATURE_NAME,
    feature: KADE_CADET_FEATURE,
    features: KADE_CADET_FEATURES,
  };
}

// Standard 5e and Dark Matter 5e backgrounds with skill, tool, language, equipment, and feature defaults.
export const BACKGROUND_DETAILS = {
  'Kade Academy Cadet: Tactical / Line Command': kadeCadetTrack({
    skillOptions: ['Intimidation', 'Persuasion'],
    trackProficiency:
      'Gaming Set (Tactical Sims) or 1 Diplomatic Language (Elvish / Dwarven / Gnomish)',
    specialtyGear: ['Binocular visor', 'Quick-draw sidearm holster'],
  }),
  'Kade Academy Cadet: Engineering & Void Ops': kadeCadetTrack({
    skillOptions: ['Data', 'Technology'],
    trackProficiency: "One of: Mechanist's tools / Ship Maintenance Tools",
    specialtyGear: ['Omnitool', 'Vent tape'],
  }),
  'Kade Academy Cadet: Recon & Xenobiology': kadeCadetTrack({
    skillOptions: ['Perception', 'Survival'],
    trackProficiency:
      "Cartographer's Tools or 1 Xeno-Language (Amoeboid / Avia-Ra / Aquan / Skathári)",
    specialtyGear: ['Interface rig', 'Quadcorder'],
  }),
  'Kade Academy Cadet: Medical & Support': kadeCadetTrack({
    skillOptions: ['Medicine', 'Insight'],
    trackProficiency: "One of: Alchemist's supplies / Herbalist's kit",
    specialtyGear: [
      '2 Emergency Stim-patches',
      'Hypospray (can be loaded with any liquid, e.g. potion of healing)',
    ],
  }),
  'Kade Academy Cadet: Signals & Intelligence': kadeCadetTrack({
    skillOptions: ['Deception', 'Data'],
    trackProficiency: 'Interface Rig or 1 Strategic Language (Orc / Goblin / Wrothian)',
    specialtyGear: ['Comm Set', 'Interface rig'],
  }),
  'Commercial Pilot': {
    source: 'Dark Matter',
    skills: ['Perception', 'Piloting'],
    tools: ['Ship maintenance tools'],
    languages: ['One of your choice'],
    equipment: [
      'Partial Star System Map',
      'Flight School Insignia',
      'Aviator Glasses',
      "Traveler's Clothes",
      '15 CR',
    ],
    featureName: 'Take-off Checklist',
    feature:
      'Your commercial flight training makes pre-flight checks, docking procedures, and routine starship navigation second nature.',
  },
  Exile: {
    source: 'Dark Matter',
    skills: ['Deception', 'Survival'],
    tools: [],
    languages: ['Two of your choice'],
    equipment: ['Dagger', 'Small Strongbox', 'Homeland Memento', 'Common Clothes', '5 CR'],
    featureName: "Outcast's Instinct",
    feature:
      'Having survived far from home, you quickly spot fellow outsiders, safe havens, and ways to keep a low profile in unfamiliar ports.',
  },
  Interpreter: {
    source: 'Dark Matter',
    skills: ['Insight', 'Persuasion'],
    tools: [],
    languages: ['Two of your choice'],
    equipment: [
      'Phrasebook',
      'Identification Documents',
      'Small Recording Device',
      'Fine Clothes',
      '10 CR',
    ],
    featureName: 'Cultural Liaison',
    feature:
      'Your experience translating across species and factions helps you navigate etiquette, locate translators, and secure diplomatic introductions.',
  },
  'Low-Worlder': {
    source: 'Dark Matter',
    skills: ['Persuasion', 'Survival'],
    tools: ["One artisan's tools", 'One gaming set'],
    languages: [],
    equipment: ['Homeworld Token', 'Common Clothes', 'Homeworld Currency Pouch', '10 CR'],
    featureName: 'Fresh Eyes',
    feature:
      'Growing up on a pre-FTL world gives you an approachable outsider perspective that disarms locals and helps you adapt to unfamiliar customs.',
  },
  "Ship's Doctor": {
    source: 'Dark Matter',
    skills: ['Investigation', 'Medicine'],
    tools: ["Alchemist's supplies", 'Herbalism kit'],
    languages: [],
    equipment: ["Healer's Kit", 'Book of Physiology', 'Medical Needle', 'Common Clothes', '10 CR'],
    featureName: 'Medical Clearance',
    feature:
      "Your credentials as a ship's physician earn trust at clinics, spaceports, and quarantine checkpoints, granting access to medical supplies and patient records.",
  },
  Acolyte: {
    source: '5e',
    skills: ['Insight', 'Religion'],
    tools: [],
    languages: ['Two of your choice'],
    equipment: [
      "Calligrapher's Supplies",
      'Book (Prayers)',
      'Holy Symbol',
      '10 Sheets of Parchment',
      'Robe',
      '8 CR',
    ],
    featureName: 'Shelter of the Faithful',
    feature:
      'You command respect among those who share your faith; you and your companions can receive free healing and care at temples of your faith.',
  },
  Charlatan: {
    source: '5e',
    skills: ['Deception', 'Sleight of Hand'],
    tools: ['Disguise kit', 'Forgery kit'],
    languages: [],
    equipment: ['Forgery Kit', 'Costume', 'Fine Clothes', '15 CR'],
    featureName: 'False Identity',
    feature:
      'You maintain a second identity complete with documentation, acquaintances, and disguises, and can convincingly forge official papers.',
  },
  Criminal: {
    source: '5e',
    skills: ['Deception', 'Stealth'],
    tools: ['One gaming set', "Thieves' tools"],
    languages: [],
    equipment: [
      '2 Daggers',
      "Thieves' Tools",
      'Crowbar',
      '2 Pouches',
      "Traveler's Clothes",
      '16 CR',
    ],
    featureName: 'Criminal Contact',
    feature:
      'You have a reliable contact who acts as your liaison to a network of other criminals and can get messages across great distances.',
  },
  Entertainer: {
    source: '5e',
    skills: ['Acrobatics', 'Performance'],
    tools: ['Disguise kit', 'One musical instrument'],
    languages: [],
    equipment: [
      'Musical Instrument',
      '2 Costumes',
      'Mirror',
      'Perfume',
      "Traveler's Clothes",
      '11 CR',
    ],
    featureName: 'By Popular Demand',
    feature:
      'You can always find a venue to perform and receive modest lodging and food in return for performing each night.',
  },
  'Folk Hero': {
    source: '5e',
    skills: ['Animal Handling', 'Survival'],
    tools: ["One artisan's tools", 'Vehicles (land)'],
    languages: [],
    equipment: ["Artisan's Tools", 'Shovel', 'Iron Pot', 'Common Clothes', '10 CR'],
    featureName: 'Rustic Hospitality',
    feature:
      'Common folk readily shelter, hide, or assist you and your companions, though they will not risk their lives for you.',
  },
  'Guild Artisan': {
    source: '5e',
    skills: ['Insight', 'Persuasion'],
    tools: ["One artisan's tools"],
    languages: ['One of your choice'],
    equipment: ["Artisan's Tools", '2 Pouches', "Traveler's Clothes", '32 CR'],
    featureName: 'Guild Membership',
    feature:
      'Your guild offers lodging, political connections, and legal backing in exchange for regular membership dues.',
  },
  Hermit: {
    source: '5e',
    skills: ['Medicine', 'Religion'],
    tools: ['Herbalism kit'],
    languages: ['One of your choice'],
    equipment: [
      'Quarterstaff',
      'Herbalism Kit',
      'Book (Philosophy)',
      'Lamp',
      '3 Flasks of Oil',
      "Traveler's Clothes",
      '16 CR',
    ],
    featureName: 'Discovery',
    feature:
      'Your time in seclusion revealed a unique, momentous secret about the cosmos, ancient history, or a hidden threat.',
  },
  Noble: {
    source: '5e',
    skills: ['History', 'Persuasion'],
    tools: ['One gaming set'],
    languages: ['One of your choice'],
    equipment: ['Gaming Set', 'Fine Clothes', 'Perfume', '29 CR'],
    featureName: 'Position of Privilege',
    feature:
      'Your title opens doors in high society; common folk defer to you and you can secure audiences with local officials and elites.',
  },
  Outlander: {
    source: '5e',
    skills: ['Athletics', 'Survival'],
    tools: ['One musical instrument'],
    languages: ['One of your choice'],
    equipment: ['Staff', 'Hunting Trap', 'Animal Trophy', "Traveler's Clothes", '10 CR'],
    featureName: 'Wanderer',
    feature:
      'You have an excellent memory for maps and terrain, and can forage enough food and fresh water each day for up to six people.',
  },
  Sage: {
    source: '5e',
    skills: ['Arcana', 'History'],
    tools: [],
    languages: ['Two of your choice'],
    equipment: [
      'Quarterstaff',
      "Calligrapher's Supplies",
      'Book (History)',
      '8 Sheets of Parchment',
      'Robe',
      '8 CR',
    ],
    featureName: 'Researcher',
    feature:
      'When you do not know a piece of lore, you usually know where and from whom you can obtain it.',
  },
  Sailor: {
    source: '5e',
    skills: ['Athletics', 'Perception'],
    tools: ["Navigator's tools", 'Vehicles (water)'],
    languages: [],
    equipment: ['Dagger', "Navigator's Tools", 'Rope', "Traveler's Clothes", '20 CR'],
    featureName: "Ship's Passage",
    feature:
      'You can secure free passage on a vessel for yourself and your companions in exchange for assisting the crew.',
  },
  Soldier: {
    source: '5e',
    skills: ['Athletics', 'Intimidation'],
    tools: ['One gaming set', 'Vehicles (land)'],
    languages: [],
    equipment: [
      'Spear',
      'Shortbow',
      '20 Arrows',
      'Gaming Set',
      "Healer's Kit",
      'Quiver',
      "Traveler's Clothes",
      '14 CR',
    ],
    featureName: 'Military Rank',
    feature:
      'Personnel loyal to your former military organization recognize your rank, granting access to friendly encampments and basic supplies.',
  },
  Urchin: {
    source: '5e',
    skills: ['Sleight of Hand', 'Stealth'],
    tools: ['Disguise kit', "Thieves' tools"],
    languages: [],
    equipment: ['Small Knife', 'City Map', 'Pet Mouse', 'Common Clothes', '10 CR'],
    featureName: 'City Secrets',
    feature:
      'You know the hidden alleys and shortcuts of urban areas, letting you and your companions travel between city locations at twice normal speed out of combat.',
  },
} as const satisfies Record<CharacterBackground, BackgroundDefinition>;

export function isCharacterBackground(value: string): value is CharacterBackground {
  return Object.hasOwn(BACKGROUND_DETAILS, value);
}

export function backgroundDetails(background?: string): BackgroundDefinition | null {
  const trimmed = background?.trim() ?? '';
  return isCharacterBackground(trimmed) ? BACKGROUND_DETAILS[trimmed] : null;
}

export function backgroundStartingEquipment(background?: string): readonly string[] {
  return backgroundDetails(background)?.equipment ?? [];
}

export function backgroundFeaturesFor(background?: string): readonly FeatureTemplate[] {
  return backgroundDetails(background)?.features ?? [];
}

export function startingFeaturesFor(
  role: string,
  level: number,
  background?: string
): {
  classFeatures: readonly ClassFeatureTemplate[];
  backgroundFeatures: readonly FeatureTemplate[];
  combined: FeatureTemplate[];
} {
  const classFeatures = classFeaturesFor(role, level);
  const backgroundFeatures = backgroundFeaturesFor(background);
  const seen = new Set<string>();
  const combined: FeatureTemplate[] = [];
  for (const feature of [...classFeatures, ...backgroundFeatures]) {
    const key = feature.name.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(feature);
  }
  return { classFeatures, backgroundFeatures, combined };
}

const CURRENCY_PATTERN = /^(\d+)\s*(GP|CR)$/i;

export function combineStartingEquipment(items: readonly string[]): string[] {
  const gear: string[] = [];
  const currency = new Map<string, number>();
  for (const raw of items) {
    const item = raw.trim();
    if (!item) continue;
    const match = CURRENCY_PATTERN.exec(item);
    if (match) {
      const unit = match[2].toUpperCase();
      currency.set(unit, (currency.get(unit) ?? 0) + Number(match[1]));
    } else {
      gear.push(item);
    }
  }
  for (const [unit, total] of currency) {
    if (total > 0) gear.push(`${total} ${unit}`);
  }
  return gear;
}

export function startingEquipmentFor(
  role: string,
  background?: string
): {
  classItems: readonly string[];
  backgroundItems: readonly string[];
  combined: string[];
} {
  const classItems = classStartingEquipment(role);
  const backgroundItems = backgroundStartingEquipment(background);
  return {
    classItems,
    backgroundItems,
    combined: combineStartingEquipment([...classItems, ...backgroundItems]),
  };
}

export function formatStartingEquipment(items: readonly string[]): string {
  return items.join('\n');
}

export function appendStartingEquipment(
  currentInventory: string,
  items: readonly string[]
): string {
  const addition = formatStartingEquipment(items);
  if (!addition) return currentInventory;
  const trimmed = currentInventory.trimEnd();
  return trimmed ? `${trimmed}\n${addition}` : addition;
}

export function textOverride(value: string, defaultValue: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === defaultValue ? undefined : trimmed;
}

export interface SavingThrow {
  proficient: boolean;
  adjustment: number;
}

export interface NamedRoll {
  name: string;
  formula: string;
}

export interface Attack {
  id: string;
  name: string;
  attackBonus?: number;
  range: string;
  notes: string;
  damage: NamedRoll[];
}

export interface ClassFeature {
  id: string;
  name: string;
  description: string;
  rolls: NamedRoll[];
  counterId?: string;
}

export interface UseCounter {
  id: string;
  name: string;
  remaining: number;
  maximum: number;
  recovery: string;
}

export interface Spell {
  id: string;
  name: string;
  level: number;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  description: string;
  prepared?: boolean;
  attackBonus?: number;
  save?: { ability: Ability; dc: number };
  rolls: NamedRoll[];
}

export interface SpellSlots {
  id: string;
  level: number;
  remaining: number;
  maximum: number;
}

export class CharacterEditError extends Error {}

export interface Character extends DataRecord {
  kind: 'character';
  name: string;
  ancestry: string;
  ancestrySubtype?: string;
  role: string;
  subclass?: string;
  background?: string;
  backgroundFeatureName?: string;
  backgroundFeature?: string;
  level: number;
  abilities: Record<Ability, number>;
  proficient: Skill[];
  armorProficiencies?: string[];
  weaponProficiencies?: string[];
  toolProficiencies?: string[];
  languages?: string[];
  savingThrows?: Partial<Record<Ability, SavingThrow>>;
  attacks?: Attack[];
  features?: ClassFeature[];
  useCounters?: UseCounter[];
  spells?: Spell[];
  spellSlots?: SpellSlots[];
  hp: number;
  maxHp: number;
  armor: number;
  size?: CharacterSize;
  speed: number;
  inventory: string;
  notes: string;
  backgroundImage?: string | null;
  sample?: boolean;
}

export function isCharacter(record: DataRecord): record is Character {
  return record.kind === 'character';
}

export function newCharacter(): Character {
  return {
    id: '',
    kind: 'character',
    name: '',
    ancestry: '',
    role: '',
    level: 1,
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    proficient: [],
    hp: 8,
    maxHp: 8,
    armor: 10,
    speed: 30,
    inventory: '',
    notes: '',
  };
}

export function sampleCharacter(): Character {
  return {
    ...newCharacter(),
    sample: true,
    name: 'Asha Drift',
    ancestry: 'Human',
    role: 'Rogue',
    background: 'Commercial Pilot',
    level: 4,
    abilities: { str: 8, dex: 14, con: 14, int: 16, wis: 13, cha: 10 },
    proficient: ['Data', 'Perception', 'Piloting', 'Stealth'],
    hp: 24,
    maxHp: 31,
    armor: 14,
    speed: 30,
    inventory: 'Blaster\nArmored flight jacket\nHandheld scanner\nSalvage tether',
    notes:
      'Asha scouts derelict ships, flies the shuttle, and keeps a log of strange distress calls.',
  };
}

export function customBackgroundImage(character: Character): string | null {
  if (!character.backgroundImage || character.backgroundImage === LEGACY_SAMPLE_BACKGROUND_IMAGE) {
    return null;
  }
  return character.backgroundImage;
}

export function characterBackgroundImage(character: Character): string | null {
  return customBackgroundImage(character) ?? classBackgroundImage(character.role);
}

export function characterSize(character: Pick<Character, 'size' | 'ancestry'>): CharacterSize {
  return character.size && isCharacterSize(character.size)
    ? character.size
    : ancestryDefaultSize(character.ancestry);
}

export function characterProficiencies(
  character: Pick<Character, 'role' | 'armorProficiencies' | 'weaponProficiencies'>
): { armor: string[]; weapons: string[] } {
  const defaults = classProficiencies(character.role);
  return {
    armor:
      character.armorProficiencies === undefined
        ? [...defaults.armor]
        : normalizeProficiencyList(character.armorProficiencies, ARMOR_PROFICIENCIES),
    weapons:
      character.weaponProficiencies === undefined
        ? [...defaults.weapons]
        : normalizeProficiencyList(character.weaponProficiencies, WEAPON_PROFICIENCIES),
  };
}

export function hasCustomProficiencies(
  character: Pick<Character, 'role' | 'armorProficiencies' | 'weaponProficiencies'>
): boolean {
  const defaults = classProficiencies(character.role);
  const current = characterProficiencies(character);
  return (
    !sameProficiencyList(current.armor, defaults.armor) ||
    !sameProficiencyList(current.weapons, defaults.weapons)
  );
}

export function defaultToolProficiencies(role: string, background?: string): string[] {
  return normalizeProficiencyList([
    ...classToolProficiencies(role),
    ...(backgroundDetails(background)?.tools ?? []),
  ]);
}

export function characterBackgroundDetails(
  character: Pick<
    Character,
    'background' | 'backgroundFeatureName' | 'backgroundFeature' | 'toolProficiencies' | 'languages'
  > & { role?: string }
): {
  name: string;
  featureName: string;
  feature: string;
  tools: string[];
  languages: string[];
} {
  const name = character.background?.trim() ?? '';
  const preset = backgroundDetails(name);
  const defaultTools = defaultToolProficiencies(character.role ?? '', name);
  return {
    name,
    featureName:
      character.backgroundFeatureName === undefined
        ? (preset?.featureName ?? '')
        : character.backgroundFeatureName.trim(),
    feature:
      character.backgroundFeature === undefined
        ? (preset?.feature ?? '')
        : character.backgroundFeature.trim(),
    tools:
      character.toolProficiencies === undefined
        ? defaultTools
        : normalizeProficiencyList(character.toolProficiencies),
    languages:
      character.languages === undefined
        ? [...(preset?.languages ?? [])]
        : normalizeProficiencyList(character.languages),
  };
}

export function hasCustomBackgroundDetails(
  character: Pick<
    Character,
    'background' | 'backgroundFeatureName' | 'backgroundFeature' | 'toolProficiencies' | 'languages'
  > & { role?: string }
): boolean {
  const current = characterBackgroundDetails(character);
  const preset = backgroundDetails(current.name);
  const defaultTools = defaultToolProficiencies(character.role ?? '', current.name);
  return (
    current.featureName !== (preset?.featureName ?? '') ||
    current.feature !== (preset?.feature ?? '') ||
    !sameProficiencyList(current.tools, defaultTools) ||
    !sameProficiencyList(current.languages, preset?.languages ?? [])
  );
}

export function hasCustomBackgroundProficiencies(
  character: Pick<Character, 'background' | 'toolProficiencies' | 'languages'> & { role?: string }
): boolean {
  const current = characterBackgroundDetails(character);
  const preset = backgroundDetails(current.name);
  const defaultTools = defaultToolProficiencies(character.role ?? '', current.name);
  return (
    !sameProficiencyList(current.tools, defaultTools) ||
    !sameProficiencyList(current.languages, preset?.languages ?? [])
  );
}

export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function proficiencyBonus(level: number): number {
  return 2 + Math.floor((level - 1) / 4);
}

export function skillBonus(character: Character, skill: Skill): number {
  const bonus = character.proficient.includes(skill) ? proficiencyBonus(character.level) : 0;
  return abilityModifier(character.abilities[SKILLS[skill]]) + bonus;
}

export function characterSavingThrowProficient(
  character: Pick<Character, 'role' | 'savingThrows'>,
  ability: Ability
): boolean {
  const save = character.savingThrows?.[ability];
  return save ? save.proficient : classSavingThrows(character.role).includes(ability);
}

export function savingThrowBonus(character: Character, ability: Ability): number {
  const save = character.savingThrows?.[ability];
  const proficiency = characterSavingThrowProficient(character, ability)
    ? proficiencyBonus(character.level)
    : 0;
  return abilityModifier(character.abilities[ability]) + proficiency + (save?.adjustment ?? 0);
}

export function startingHitPoints(role: string, conScore = 10, level = 1): number | null {
  const hitDie = classHitDie(role);
  if (hitDie === null || !Number.isFinite(conScore) || !Number.isFinite(level) || level < 1) {
    return null;
  }
  const levels = Math.floor(level);
  const conMod = abilityModifier(conScore);
  const levelOne = Math.max(1, hitDie + conMod);
  const perLevel = Math.max(1, hitDie / 2 + 1 + conMod);
  return levelOne + (levels - 1) * perLevel;
}

export function adjustHitPoints(character: Character, delta: number): Character {
  return { ...character, hp: Math.max(0, Math.min(character.maxHp, character.hp + delta)) };
}

export function characterTitle(character: Character): string {
  const ancestry =
    ancestryHasSubtype(character.ancestry) && character.ancestrySubtype
      ? `${character.ancestry} (${character.ancestrySubtype})`
      : character.ancestry;
  const role = [character.role, character.subclass].filter(Boolean).join(' / ');
  const background = character.background?.trim() ?? '';
  return [`Level ${character.level}`, ancestry, role, background].filter(Boolean).join(' · ');
}
