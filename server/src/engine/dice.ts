import type { DiceCard } from '@teg/shared';
import { shuffle, type Rng } from './random.ts';

/**
 * The 56 unique dice cards. Every card is a multiset of three values from 1 to 6,
 * stored from highest to lowest (666, 654, 611, 111, ...).
 */
export const ALL_DICE_CARDS: DiceCard[] = (() => {
  const cards: DiceCard[] = [];
  for (let first = 6; first >= 1; first -= 1) {
    for (let second = first; second >= 1; second -= 1) {
      for (let third = second; third >= 1; third -= 1) {
        cards.push([first, second, third]);
      }
    }
  }
  return cards;
})();

export function diceCardId(card: DiceCard): string {
  return card.join('');
}

export function isValidDiceCard(card: unknown): card is DiceCard {
  if (!Array.isArray(card) || card.length !== 3) return false;
  if (!card.every((value) => Number.isInteger(value) && value >= 1 && value <= 6)) return false;
  return card[0] >= card[1] && card[1] >= card[2];
}

export function sameDiceCard(left: DiceCard, right: DiceCard): boolean {
  return (
    Array.isArray(right) &&
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

export function createDiceDeck(rng: Rng): DiceCard[] {
  return shuffle(ALL_DICE_CARDS, rng);
}

export interface DiceComparison {
  attackerWinsSlots: number;
  defenderWinsSlots: number;
  attackerWins: boolean;
}

/** Higher value wins each slot; the defender wins ties. Majority takes the battle. */
export function compareDice(attackCard: DiceCard, defenseCard: DiceCard): DiceComparison {
  let attackerWinsSlots = 0;
  let defenderWinsSlots = 0;
  for (let slot = 0; slot < 3; slot += 1) {
    if (attackCard[slot] > defenseCard[slot]) {
      attackerWinsSlots += 1;
    } else {
      defenderWinsSlots += 1;
    }
  }
  return {
    attackerWinsSlots,
    defenderWinsSlots,
    attackerWins: attackerWinsSlots > defenderWinsSlots,
  };
}
