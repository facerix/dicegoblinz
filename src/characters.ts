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

const LEGACY_SAMPLE_BACKGROUND_IMAGE = '/images/asha-drift.jpg';

export function classBackgroundImage(role: string): string | null {
  return isCharacterClass(role) ? CLASS_BACKGROUND_IMAGES[role] : null;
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
  level: number;
  abilities: Record<Ability, number>;
  proficient: Skill[];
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
  return [`Level ${character.level}`, ancestry, role].filter(Boolean).join(' · ');
}
