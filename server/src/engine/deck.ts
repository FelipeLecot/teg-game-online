import {
  EFFECT_CARD_COPIES,
  EFFECT_CARD_LIST,
  type EffectCardInstance,
} from '@teg/shared';
import { shuffle, type Rng } from './random.ts';

export function createEffectDeck(rng: Rng): EffectCardInstance[] {
  const cards: EffectCardInstance[] = [];
  for (const definition of EFFECT_CARD_LIST) {
    for (let copy = 0; copy < EFFECT_CARD_COPIES; copy += 1) {
      cards.push({ id: `${definition.kind}-${copy + 1}`, kind: definition.kind });
    }
  }
  return shuffle(cards, rng);
}
