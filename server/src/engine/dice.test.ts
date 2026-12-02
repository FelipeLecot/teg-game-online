import { describe, expect, it } from 'vitest';
import { ALL_DICE_CARDS, compareDice, createDiceDeck, isValidDiceCard } from './dice.ts';
import { createRng } from './random.ts';

describe('dice deck', () => {
  it('contains exactly the 56 unique descending cards', () => {
    expect(ALL_DICE_CARDS).toHaveLength(56);
    expect(new Set(ALL_DICE_CARDS.map((card) => card.join(''))).size).toBe(56);
    expect(ALL_DICE_CARDS.every(isValidDiceCard)).toBe(true);
    expect(ALL_DICE_CARDS).toContainEqual([6, 6, 6]);
    expect(ALL_DICE_CARDS).toContainEqual([1, 1, 1]);
    expect(ALL_DICE_CARDS).toContainEqual([6, 5, 4]);
    expect(ALL_DICE_CARDS).not.toContainEqual([4, 5, 6]);
  });

  it('shuffles deterministically for the same seed', () => {
    const first = createDiceDeck(createRng('seed'));
    const second = createDiceDeck(createRng('seed'));
    expect(first).toEqual(second);
    expect(first).not.toEqual(ALL_DICE_CARDS);
  });

  it('gives ties to the defender', () => {
    expect(compareDice([3, 3, 3], [3, 3, 3])).toMatchObject({
      attackerWinsSlots: 0,
      defenderWinsSlots: 3,
      attackerWins: false,
    });
  });

  it('counts each slot independently', () => {
    expect(compareDice([6, 1, 1], [5, 5, 5])).toMatchObject({
      attackerWinsSlots: 1,
      defenderWinsSlots: 2,
      attackerWins: false,
    });
    expect(compareDice([6, 6, 1], [5, 1, 1])).toMatchObject({
      attackerWinsSlots: 2,
      defenderWinsSlots: 1,
      attackerWins: true,
    });
  });
});
