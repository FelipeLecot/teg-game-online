import type { EffectCardDef, EffectCardKind } from './types.ts';

export const EFFECT_CARDS: Record<EffectCardKind, EffectCardDef> = {
  spy: {
    kind: 'spy',
    name: { en: 'Spy', es: 'Espía' },
    description: {
      en: 'Look at the target player hand.',
      es: 'Mirá la mano del jugador elegido.',
    },
    timing: 'anytime',
    target: 'player',
  },
  steal: {
    kind: 'steal',
    name: { en: 'Steal Card', es: 'Robar carta' },
    description: {
      en: 'Steal a random card from the target player.',
      es: 'Robá una carta al azar del jugador elegido.',
    },
    timing: 'anytime',
    target: 'player',
  },
  'extra-dice': {
    kind: 'extra-dice',
    name: { en: 'Extra Dice', es: 'Dados extra' },
    description: {
      en: 'Draw two extra dice cards.',
      es: 'Robá dos cartas de dados extra.',
    },
    timing: 'anytime',
    target: 'none',
  },
  'instant-conquer': {
    kind: 'instant-conquer',
    name: { en: 'Instant Conquest', es: 'Conquista instantánea' },
    description: {
      en: 'Conquer a country that borders one of your own.',
      es: 'Conquistá un país limítrofe con uno tuyo.',
    },
    timing: 'anytime',
    target: 'country',
  },
  'block-attack': {
    kind: 'block-attack',
    name: { en: 'Block Attack', es: 'Bloquear ataque' },
    description: {
      en: 'Cancel an attack against you. The attacker still loses their card.',
      es: 'Cancelá un ataque contra vos. El atacante igual pierde su carta.',
    },
    timing: 'battle',
    target: 'none',
  },
  'conditional-conquer': {
    kind: 'conditional-conquer',
    name: { en: 'Conditional Conquest', es: 'Conquista condicional' },
    description: {
      en: 'Conquer the last country in a continent where you own every other country.',
      es: 'Conquistá el último país de un continente donde ya poseas todos los demás.',
    },
    timing: 'own-turn',
    target: 'country',
  },
};

export const EFFECT_CARD_LIST: EffectCardDef[] = Object.values(EFFECT_CARDS);

export const EFFECT_CARD_COPIES = 3;

export function getEffectCardDef(kind: EffectCardKind): EffectCardDef {
  return EFFECT_CARDS[kind];
}
