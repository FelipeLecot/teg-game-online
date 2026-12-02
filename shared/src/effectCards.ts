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
      en: 'Conquer a country in a continent you fully control.',
      es: 'Conquistá un país de un continente que controles por completo.',
    },
    timing: 'own-turn',
    target: 'country',
  },
  salvage: {
    kind: 'salvage',
    name: { en: 'Salvage', es: 'Rescatar' },
    description: {
      en: 'Recover a random card from the discard pile.',
      es: 'Recuperá una carta al azar del descarte.',
    },
    timing: 'anytime',
    target: 'none',
  },
  sabotage: {
    kind: 'sabotage',
    name: { en: 'Sabotage', es: 'Sabotaje' },
    description: {
      en: 'Force a player to discard a random card.',
      es: 'Hacé que un jugador descarte una carta al azar.',
    },
    timing: 'anytime',
    target: 'player',
  },
  rally: {
    kind: 'rally',
    name: { en: 'Rally', es: 'Arenga' },
    description: {
      en: '+1 to your attack values until the end of your turn.',
      es: '+1 a tus valores de ataque hasta el final de tu turno.',
    },
    timing: 'own-turn',
    target: 'none',
  },
  fortify: {
    kind: 'fortify',
    name: { en: 'Fortify', es: 'Fortificar' },
    description: {
      en: '+1 defence to one of your countries until the end of the round.',
      es: '+1 a la defensa de un país tuyo hasta el final de la ronda.',
    },
    timing: 'anytime',
    target: 'country',
  },
  'sabotage-country': {
    kind: 'sabotage-country',
    name: { en: 'Sabotage Country', es: 'Sabotear país' },
    description: {
      en: '-1 defence to an enemy country until the end of the round.',
      es: '-1 a la defensa de un país enemigo hasta el final de la ronda.',
    },
    timing: 'anytime',
    target: 'country',
  },
  'weaken-player': {
    kind: 'weaken-player',
    name: { en: 'Weaken Player', es: 'Debilitar jugador' },
    description: {
      en: '-1 to all battles for a player until the end of the round.',
      es: '-1 a todas las batallas de un jugador hasta el final de la ronda.',
    },
    timing: 'anytime',
    target: 'player',
  },
  truce: {
    kind: 'truce',
    name: { en: 'Truce', es: 'Tregua' },
    description: {
      en: 'No attacks until the end of the round.',
      es: 'No hay ataques hasta el final de la ronda.',
    },
    timing: 'anytime',
    target: 'none',
  },
};

export const EFFECT_CARD_LIST: EffectCardDef[] = Object.values(EFFECT_CARDS);

export const EFFECT_CARD_COPIES = 3;

export function getEffectCardDef(kind: EffectCardKind): EffectCardDef {
  return EFFECT_CARDS[kind];
}
