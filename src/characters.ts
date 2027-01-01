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

export const SAMPLE_BACKGROUND_IMAGE = '/images/asha-drift.jpg';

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
    backgroundImage: SAMPLE_BACKGROUND_IMAGE,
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

export function characterBackgroundImage(character: Character): string | null {
  if (character.backgroundImage !== undefined) return character.backgroundImage;
  return character.sample ? SAMPLE_BACKGROUND_IMAGE : null;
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
