export const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
export type DiceSides = (typeof DICE_SIDES)[number];

export interface DiceFormula {
  count: number;
  sides: DiceSides;
  modifier: number;
}

export interface RollResult {
  dice: number[];
  total: number;
}

export interface Roll extends RollResult {
  id: string;
  expression: string;
  player: string;
  label: string;
  time: number;
}

export interface Room {
  code: string;
  name: string;
  rolls: Roll[];
}

export function formatModifier(value: number): string {
  return value < 0 ? String(value) : `+${value}`;
}

export function parseDice(expression: string): DiceFormula | null {
  const match = expression
    .trim()
    .match(/^(\d{0,3})d(4|6|8|10|12|20|100|%)(?:\s*([+-])\s*(\d{1,3}))?$/i);
  if (!match) return null;
  const count = Number(match[1] || 1);
  if (count < 1 || count > 100) return null;
  const sides = (match[2] === '%' ? 100 : Number(match[2])) as DiceSides;
  const modifier = Number(match[4] ?? 0) * (match[3] === '-' ? -1 : 1);
  return { count, sides, modifier: modifier || 0 };
}

export function formatDice({ count, sides, modifier }: DiceFormula): string {
  return `${count}d${sides}${modifier ? formatModifier(modifier) : ''}`;
}

export function rollDice(formula: DiceFormula, random = Math.random): RollResult {
  const dice = Array.from(
    { length: formula.count },
    () => 1 + Math.floor(random() * formula.sides)
  );
  return { dice, total: dice.reduce((sum, die) => sum + die, formula.modifier) };
}
