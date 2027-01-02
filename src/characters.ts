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

// SRD 5.1 subclasses by class. Extend each class's list with campaign-specific subclasses.
export const SUBCLASSES = {
  Barbarian: ['Path of the Berserker', 'Path of the Dreadnought', 'Path of the Wrecker'],
  Bard: ['College of Lore', 'College of the Spheres'],
  Cleric: ['Life Domain', 'Sun Above Domain', 'Void Domain'],
  Druid: ['Circle of the Land', 'Circle of Configuration', 'Circle of the Obelisk'],
  Fighter: ['Champion', 'Space Marine'],
  Monk: ['Way of the Open Hand', 'Way of Gravity'],
  Paladin: ['Oath of Devotion', 'Oatth of the Sepulcher'],
  Ranger: ['Hunter', 'Deadeye Sniper'],
  Rogue: ['Thief', 'Infiltrator', 'Jumper'],
  Sorcerer: ['Draconic Bloodline', 'Nanite Host', 'Radiation Freak'],
  Warlock: ['The Fiend', 'The Singularity', 'The Star'],
  Wizard: ['School of Evocation', 'School of Automata'],
} as const satisfies Record<CharacterClass, readonly string[]>;

export function isCharacterClass(value: string): value is CharacterClass {
  return Object.hasOwn(SUBCLASSES, value);
}

export function subclassesForClass(role: string): readonly string[] {
  return isCharacterClass(role) ? SUBCLASSES[role] : [];
}

export function ancestryHasSubtype(ancestry: string): boolean {
  return ancestry === NEAR_HUMAN_ANCESTRY;
}

export function picklistOptions(values: readonly string[], current?: string): string[] {
  const trimmed = current?.trim() ?? '';
  return trimmed && !values.includes(trimmed) ? [...values, trimmed] : [...values];
}

export const CLASS_BACKGROUND_IMAGES: Record<CharacterClass, string> = {
  Barbarian: '/images/classes/barbarian.jpg',
  Bard: '/images/classes/bard.jpg',
  Cleric: '/images/classes/cleric.jpg',
  Druid: '/images/classes/druid.jpg',
  Fighter: '/images/classes/fighter.jpg',
  Monk: '/images/classes/monk.jpg',
  Paladin: '/images/classes/paladin.jpg',
  Ranger: '/images/classes/ranger.jpg',
  Rogue: '/images/classes/rogue.jpg',
  Sorcerer: '/images/classes/sorcerer.jpg',
  Warlock: '/images/classes/warlock.jpg',
  Wizard: '/images/classes/wizard.jpg',
};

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

// SRD 5.1 armor and weapon proficiencies by class.
export const CLASS_PROFICIENCIES = {
  Barbarian: {
    armor: ['Light armor', 'Medium armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
  },
  Bard: {
    armor: ['Light armor'],
    weapons: ['Simple weapons', 'Hand crossbows', 'Longswords', 'Rapiers', 'Shortswords'],
  },
  Cleric: {
    armor: ['Light armor', 'Medium armor', 'Shields'],
    weapons: ['Simple weapons'],
  },
  Druid: {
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
  },
  Fighter: {
    armor: ['Light armor', 'Medium armor', 'Heavy armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
  },
  Monk: {
    armor: [],
    weapons: ['Simple weapons', 'Shortswords'],
  },
  Paladin: {
    armor: ['Light armor', 'Medium armor', 'Heavy armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
  },
  Ranger: {
    armor: ['Light armor', 'Medium armor', 'Shields'],
    weapons: ['Simple weapons', 'Martial weapons'],
  },
  Rogue: {
    armor: ['Light armor'],
    weapons: ['Simple weapons', 'Hand crossbows', 'Longswords', 'Rapiers', 'Shortswords'],
  },
  Sorcerer: {
    armor: [],
    weapons: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light crossbows'],
  },
  Warlock: {
    armor: ['Light armor'],
    weapons: ['Simple weapons'],
  },
  Wizard: {
    armor: [],
    weapons: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light crossbows'],
  },
} as const satisfies Record<CharacterClass, EquipmentProficiencies>;

const EMPTY_PROFICIENCIES: EquipmentProficiencies = { armor: [], weapons: [] };

export function classProficiencies(role: string): EquipmentProficiencies {
  return isCharacterClass(role) ? CLASS_PROFICIENCIES[role] : EMPTY_PROFICIENCIES;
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
  return isCharacterClass(role) ? CLASS_BACKGROUND_IMAGES[role] : null;
}

export const DARK_MATTER_BACKGROUNDS = [
  'Kade Academy Cadet',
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

export const BACKGROUNDS = [...DARK_MATTER_BACKGROUNDS, ...STANDARD_BACKGROUNDS] as const;

export type CharacterBackground = (typeof BACKGROUNDS)[number];

export interface BackgroundDefinition {
  source: '5e' | 'Dark Matter';
  skills: readonly Skill[];
  tools: readonly string[];
  languages: readonly string[];
  featureName: string;
  feature: string;
}

// Standard 5e and Dark Matter 5e backgrounds with skill, tool, language, and feature defaults.
export const BACKGROUND_DETAILS = {
  'Kade Academy Cadet': {
    source: 'Dark Matter',
    skills: ['Athletics'],
    tools: ['One of: Ship Maintenance Tools, Circuitry Kit, or Mechanist’s tools'],
    languages: ['Imperial Standard (Military Code/Sign)'],
    featureName: 'Seamless Doctrine',
    feature: `Four years of identical drills, SOPs, and shared trauma have forged your squad into a single
tactical unit. Because every member of your party shares the Lakshay Academy Cadet
background, you replace standard individual background features with this shared squad perk:
● Short-Hand Comms: As long as you can see or hear a squadmate who shares this
background, you can communicate basic tactical intent (flank, breach, hold fire, fall back,
cover me, target priority) as a free action using silent academy hand signals or coded
comm-clicks—no full-sentence speech required.
● Squad Readiness Pool: Your squad shares a communal pool of d6s equal to the
number of cadets in the party. The pool refreshes completely when the squad finishes
a long rest.
○ Any cadet can expend 1 die from the pool as a reaction to roll it and add the result to
an ally’s saving throw, initiative roll, or vehicle/starship check, provided they can see
or hear that ally.
○ Narrative Restriction: You can only spend a Readiness Die when acting in accordance
with academy training, direct squad coordination, or standard operating procedure.`,
  },
  'Commercial Pilot': {
    source: 'Dark Matter',
    skills: ['Perception', 'Piloting'],
    tools: ['Ship maintenance tools'],
    languages: ['One of your choice'],
    featureName: 'Take-off Checklist',
    feature:
      'Your commercial flight training makes pre-flight checks, docking procedures, and routine starship navigation second nature.',
  },
  Exile: {
    source: 'Dark Matter',
    skills: ['Deception', 'Survival'],
    tools: [],
    languages: ['Two of your choice'],
    featureName: "Outcast's Instinct",
    feature:
      'Having survived far from home, you quickly spot fellow outsiders, safe havens, and ways to keep a low profile in unfamiliar ports.',
  },
  Interpreter: {
    source: 'Dark Matter',
    skills: ['Insight', 'Persuasion'],
    tools: [],
    languages: ['Two of your choice'],
    featureName: 'Cultural Liaison',
    feature:
      'Your experience translating across species and factions helps you navigate etiquette, locate translators, and secure diplomatic introductions.',
  },
  'Low-Worlder': {
    source: 'Dark Matter',
    skills: ['Persuasion', 'Survival'],
    tools: ["One artisan's tools", 'One gaming set'],
    languages: [],
    featureName: 'Fresh Eyes',
    feature:
      'Growing up on a pre-FTL world gives you an approachable outsider perspective that disarms locals and helps you adapt to unfamiliar customs.',
  },
  "Ship's Doctor": {
    source: 'Dark Matter',
    skills: ['Investigation', 'Medicine'],
    tools: ["Alchemist's supplies", 'Herbalism kit'],
    languages: [],
    featureName: 'Medical Clearance',
    feature:
      "Your credentials as a ship's physician earn trust at clinics, spaceports, and quarantine checkpoints, granting access to medical supplies and patient records.",
  },
  Acolyte: {
    source: '5e',
    skills: ['Insight', 'Religion'],
    tools: [],
    languages: ['Two of your choice'],
    featureName: 'Shelter of the Faithful',
    feature:
      'You command respect among those who share your faith; you and your companions can receive free healing and care at temples of your faith.',
  },
  Charlatan: {
    source: '5e',
    skills: ['Deception', 'Sleight of Hand'],
    tools: ['Disguise kit', 'Forgery kit'],
    languages: [],
    featureName: 'False Identity',
    feature:
      'You maintain a second identity complete with documentation, acquaintances, and disguises, and can convincingly forge official papers.',
  },
  Criminal: {
    source: '5e',
    skills: ['Deception', 'Stealth'],
    tools: ['One gaming set', "Thieves' tools"],
    languages: [],
    featureName: 'Criminal Contact',
    feature:
      'You have a reliable contact who acts as your liaison to a network of other criminals and can get messages across great distances.',
  },
  Entertainer: {
    source: '5e',
    skills: ['Acrobatics', 'Performance'],
    tools: ['Disguise kit', 'One musical instrument'],
    languages: [],
    featureName: 'By Popular Demand',
    feature:
      'You can always find a venue to perform and receive modest lodging and food in return for performing each night.',
  },
  'Folk Hero': {
    source: '5e',
    skills: ['Animal Handling', 'Survival'],
    tools: ["One artisan's tools", 'Vehicles (land)'],
    languages: [],
    featureName: 'Rustic Hospitality',
    feature:
      'Common folk readily shelter, hide, or assist you and your companions, though they will not risk their lives for you.',
  },
  'Guild Artisan': {
    source: '5e',
    skills: ['Insight', 'Persuasion'],
    tools: ["One artisan's tools"],
    languages: ['One of your choice'],
    featureName: 'Guild Membership',
    feature:
      'Your guild offers lodging, political connections, and legal backing in exchange for regular membership dues.',
  },
  Hermit: {
    source: '5e',
    skills: ['Medicine', 'Religion'],
    tools: ['Herbalism kit'],
    languages: ['One of your choice'],
    featureName: 'Discovery',
    feature:
      'Your time in seclusion revealed a unique, momentous secret about the cosmos, ancient history, or a hidden threat.',
  },
  Noble: {
    source: '5e',
    skills: ['History', 'Persuasion'],
    tools: ['One gaming set'],
    languages: ['One of your choice'],
    featureName: 'Position of Privilege',
    feature:
      'Your title opens doors in high society; common folk defer to you and you can secure audiences with local officials and elites.',
  },
  Outlander: {
    source: '5e',
    skills: ['Athletics', 'Survival'],
    tools: ['One musical instrument'],
    languages: ['One of your choice'],
    featureName: 'Wanderer',
    feature:
      'You have an excellent memory for maps and terrain, and can forage enough food and fresh water each day for up to six people.',
  },
  Sage: {
    source: '5e',
    skills: ['Arcana', 'History'],
    tools: [],
    languages: ['Two of your choice'],
    featureName: 'Researcher',
    feature:
      'When you do not know a piece of lore, you usually know where and from whom you can obtain it.',
  },
  Sailor: {
    source: '5e',
    skills: ['Athletics', 'Perception'],
    tools: ["Navigator's tools", 'Vehicles (water)'],
    languages: [],
    featureName: "Ship's Passage",
    feature:
      'You can secure free passage on a vessel for yourself and your companions in exchange for assisting the crew.',
  },
  Soldier: {
    source: '5e',
    skills: ['Athletics', 'Intimidation'],
    tools: ['One gaming set', 'Vehicles (land)'],
    languages: [],
    featureName: 'Military Rank',
    feature:
      'Personnel loyal to your former military organization recognize your rank, granting access to friendly encampments and basic supplies.',
  },
  Urchin: {
    source: '5e',
    skills: ['Sleight of Hand', 'Stealth'],
    tools: ['Disguise kit', "Thieves' tools"],
    languages: [],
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

export function characterBackgroundDetails(
  character: Pick<
    Character,
    'background' | 'backgroundFeatureName' | 'backgroundFeature' | 'toolProficiencies' | 'languages'
  >
): {
  name: string;
  featureName: string;
  feature: string;
  tools: string[];
  languages: string[];
} {
  const name = character.background?.trim() ?? '';
  const preset = backgroundDetails(name);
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
        ? [...(preset?.tools ?? [])]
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
  >
): boolean {
  const current = characterBackgroundDetails(character);
  const preset = backgroundDetails(current.name);
  return (
    current.featureName !== (preset?.featureName ?? '') ||
    current.feature !== (preset?.feature ?? '') ||
    !sameProficiencyList(current.tools, preset?.tools ?? []) ||
    !sameProficiencyList(current.languages, preset?.languages ?? [])
  );
}

export function hasCustomBackgroundProficiencies(
  character: Pick<Character, 'background' | 'toolProficiencies' | 'languages'>
): boolean {
  const current = characterBackgroundDetails(character);
  const preset = backgroundDetails(current.name);
  return (
    !sameProficiencyList(current.tools, preset?.tools ?? []) ||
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

export function savingThrowBonus(character: Character, ability: Ability): number {
  const save = character.savingThrows?.[ability];
  const proficiency = save?.proficient ? proficiencyBonus(character.level) : 0;
  return abilityModifier(character.abilities[ability]) + proficiency + (save?.adjustment ?? 0);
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
