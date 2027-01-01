import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDice, rollDice } from '../../src/dice.ts';

test('parses standard polyhedral notation and bounded modifiers', () => {
  assert.deepEqual(parseDice(' 2D6 + 3 '), { count: 2, sides: 6, modifier: 3 });
  assert.deepEqual(parseDice('d% - 1'), { count: 1, sides: 100, modifier: -1 });
  for (const text of ['0d20', '101d6', '2d12+1000', '2d3', 'd20+1d4', 'a d20']) {
    assert.equal(parseDice(text), null, text);
  }
});

test('rolls each die independently and applies the modifier once', () => {
  const samples = [0, 0.999, 0.5];
  assert.deepEqual(
    rollDice({ count: 3, sides: 6, modifier: -2 }, () => samples.shift()!),
    {
      dice: [1, 6, 4],
      total: 9,
    }
  );
});
