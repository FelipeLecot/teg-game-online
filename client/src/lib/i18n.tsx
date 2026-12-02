import React from 'react';
import type { Language } from '@teg/shared';

type Dictionary = Record<string, { en: string; es: string }>;

const DICTIONARY: Dictionary = {
  appName: { en: 'TEG Online', es: 'TEG Online' },
  tagline: {
    en: 'Conquer the world. Complete your secret objective.',
    es: 'Conquistá el mundo. Cumplí tu objetivo secreto.',
  },
  createGame: { en: 'Create game', es: 'Crear partida' },
  joinGame: { en: 'Join game', es: 'Unirse' },
  playerName: { en: 'Your name', es: 'Tu nombre' },
  namePlaceholder: { en: 'e.g. Napoleon', es: 'ej. Napoleón' },
  gameCode: { en: 'Game code', es: 'Código de partida' },
  codePlaceholder: { en: '5 letters', es: '5 letras' },
  create: { en: 'Create', es: 'Crear' },
  join: { en: 'Join', es: 'Unirme' },
  back: { en: 'Back', es: 'Volver' },
  leave: { en: 'Leave', es: 'Salir' },
  copy: { en: 'Copy', es: 'Copiar' },
  copied: { en: 'Copied!', es: '¡Copiado!' },
  loading: { en: 'Loading…', es: 'Cargando…' },
  connecting: { en: 'Connecting…', es: 'Conectando…' },
  connected: { en: 'Connected', es: 'Conectado' },
  disconnected: { en: 'Connection lost. Reconnecting…', es: 'Se perdió la conexión. Reconectando…' },
  waitingRoom: { en: 'Waiting room', es: 'Sala de espera' },
  players: { en: 'Players', es: 'Jugadores' },
  host: { en: 'Host', es: 'Anfitrión' },
  you: { en: 'You', es: 'Vos' },
  waitingForPlayers: { en: 'Waiting for at least one more player…', es: 'Esperando al menos a otro jugador…' },
  startGame: { en: 'Start game', es: 'Empezar partida' },
  needPlayers: { en: 'At least two players are needed.', es: 'Se necesitan al menos dos jugadores.' },
  settings: { en: 'Game settings', es: 'Ajustes de partida' },
  mapMode: { en: 'Map', es: 'Mapa' },
  standardMap: { en: 'Standard TEG map', es: 'Mapa TEG estándar' },
  randomMap: { en: 'Random map', es: 'Mapa aleatorio' },
  maxPlayers: { en: 'Maximum players', es: 'Máximo de jugadores' },
  startingDice: { en: 'Starting dice cards', es: 'Cartas de dados iniciales' },
  startingEffects: { en: 'Starting special cards', es: 'Cartas especiales iniciales' },
  eliminationObjectives: { en: 'Elimination objectives', es: 'Objetivos de eliminación' },
  pregamePhase: { en: 'Pre-game special cards phase', es: 'Fase previa de cartas especiales' },
  randomSeed: { en: 'Random seed (optional)', es: 'Semilla aleatoria (opcional)' },
  advanced: { en: 'Advanced', es: 'Avanzado' },
  hostOnly: { en: 'Only the host can change these settings.', es: 'Solo el anfitrión puede cambiar estos ajustes.' },
  round: { en: 'Round', es: 'Ronda' },
  turn: { en: 'Turn', es: 'Turno' },
  turnOf: { en: "It's {name}'s turn", es: 'Turno de {name}' },
  yourTurn: { en: 'Your turn', es: 'Tu turno' },
  waiting: { en: 'Waiting…', es: 'Esperando…' },
  endTurn: { en: 'End turn', es: 'Terminar turno' },
  attack: { en: 'Attack', es: 'Atacar' },
  cancel: { en: 'Cancel', es: 'Cancelar' },
  chooseCard: { en: 'Choose a dice card', es: 'Elegí una carta de dados' },
  chooseOrigin: { en: 'Choose one of your countries', es: 'Elegí uno de tus países' },
  chooseTarget: { en: 'Choose a bordering enemy country', es: 'Elegí un país enemigo limítrofe' },
  selectedOrigin: { en: 'From: {name}', es: 'Desde: {name}' },
  selectedTarget: { en: 'To: {name}', es: 'Hacia: {name}' },
  objective: { en: 'Your secret objective', es: 'Tu objetivo secreto' },
  progress: { en: 'Progress', es: 'Progreso' },
  countries: { en: 'Countries', es: 'Países' },
  diceCards: { en: 'Dice cards', es: 'Cartas de dados' },
  effectCards: { en: 'Special cards', es: 'Cartas especiales' },
  noCards: { en: 'No cards', es: 'Sin cartas' },
  play: { en: 'Play', es: 'Jugar' },
  defensive: { en: 'Defence only', es: 'Solo defensa' },
  choosePlayer: { en: 'Choose a player', es: 'Elegí un jugador' },
  chooseCountry: { en: 'Choose a country', es: 'Elegí un país' },
  waitingForDefense: { en: 'Waiting for {name} to defend…', es: 'Esperando la defensa de {name}…' },
  attackInProgress: { en: 'Battle in progress', es: 'Batalla en curso' },
  defenseTitle: { en: 'Incoming attack!', es: '¡Ataque entrante!' },
  attackCard: { en: "Attacker's card", es: 'Carta del atacante' },
  defenseCard: { en: 'Defence card', es: 'Carta de defensa' },
  drawRandom: { en: 'Draw a random card', es: 'Robar una carta al azar' },
  useOwnCard: { en: 'Use one of your cards', es: 'Usar una de tus cartas' },
  blockAttack: { en: 'Block with special card', es: 'Bloquear con carta especial' },
  result: { en: 'Result', es: 'Resultado' },
  attackerWins: { en: 'The attacker wins the battle', es: 'El atacante gana la batalla' },
  defenderWins: { en: 'The defender holds the country', es: 'El defensor conserva el país' },
  blocked: { en: 'The attack was blocked', es: 'El ataque fue bloqueado' },
  conquered: { en: 'Country conquered', es: 'País conquistado' },
  held: { en: 'Country held', es: 'País defendido' },
  discardTitle: { en: 'Discard down to the hand limit', es: 'Descartá hasta el límite de mano' },
  discardHint: {
    en: 'Choose at least {count} card(s) to discard. You can discard more.',
    es: 'Elegí al menos {count} carta(s) para descartar. Podés descartar más.',
  },
  discardSelected: { en: 'Discard selected', es: 'Descartar seleccionadas' },
  waitingForOthers: { en: 'Waiting for other players to discard…', es: 'Esperando a que los demás descarten…' },
  pregameTitle: { en: 'Pre-game special cards', es: 'Cartas especiales previas' },
  pregameHint: {
    en: 'You may play special cards now or save them. Cards are played in reverse turn order.',
    es: 'Podés jugar cartas especiales ahora o guardarlas. Se juegan en orden inverso al turno.',
  },
  pass: { en: 'Pass', es: 'Pasar' },
  spyTitle: { en: 'Spy report', es: 'Informe del espía' },
  spyHand: { en: "You saw {name}'s hand", es: 'Viste la mano de {name}' },
  stealTitle: { en: 'Card stolen', es: 'Carta robada' },
  stole: { en: 'You stole {card} from {name}.', es: 'Le robaste {card} a {name}.' },
  sabotageTitle: { en: 'Sabotage', es: 'Sabotaje' },
  sabotaged: {
    en: 'You made {name} discard {card}.',
    es: 'Hiciste que {name} descarte {card}.',
  },
  salvageTitle: { en: 'Salvage', es: 'Rescatar' },
  salvagedCard: {
    en: 'You recovered {card} from the discard pile.',
    es: 'Recuperaste {card} del descarte.',
  },
  truceBanner: {
    en: 'Truce: no attacks until the end of the round.',
    es: 'Tregua: no hay ataques hasta el final de la ronda.',
  },
  close: { en: 'Close', es: 'Cerrar' },
  gameOver: { en: 'Game over', es: 'Fin de la partida' },
  winner: { en: '{name} wins!', es: '¡{name} gana!' },
  winningObjective: { en: 'Winning objective', es: 'Objetivo ganador' },
  allObjectives: { en: 'All objectives', es: 'Todos los objetivos' },
  backToLobby: { en: 'Back to the lobby', es: 'Volver a la sala' },
  log: { en: 'Battle log', es: 'Registro de batalla' },
  noLog: { en: 'No events yet.', es: 'Todavía no hay eventos.' },
  offline: { en: 'offline', es: 'sin conexión' },
  eliminated: { en: 'eliminated', es: 'eliminado' },
  countryCount: { en: '{count} countries', es: '{count} países' },
  cardCount: { en: '{count} cards', es: '{count} cartas' },
  controls: { en: 'controls', es: 'controla' },
  bonus: { en: '+{bonus}', es: '+{bonus}' },
  roundSummary: {
    en: 'Round end: +1 die per 2 countries, +1 special per conquest, +1 per continent.',
    es: 'Fin de ronda: +1 dado por cada 2 países, +1 especial por conquista, +1 por continente.',
  },
  handLimit: { en: 'Hand limit: {count} cards', es: 'Límite de mano: {count} cartas' },
  attackHelp: { en: 'Select one of your countries, then a bordering enemy country and a dice card.', es: 'Elegí un país tuyo, después un país enemigo limítrofe y una carta de dados.' },
  waitingDefenseHelp: { en: 'The defender is choosing how to respond.', es: 'El defensor está eligiendo cómo responder.' },
  discardWaiting: { en: 'Waiting for these players to discard: {names}', es: 'Esperando que descarten: {names}' },
  pregameWaiting: { en: 'Waiting for {name} to play or pass.', es: 'Esperando que {name} juegue o pase.' },
  pregameYourTurn: { en: 'Your pre-game turn: play special cards or pass.', es: 'Tu turno previo: jugá cartas especiales o pasá.' },
  objectiveDone: { en: 'Objective complete!', es: '¡Objetivo cumplido!' },
  destroyTarget: { en: 'Eliminate {name}', es: 'Eliminar a {name}' },
  targetEliminated: { en: 'Eliminated', es: 'Eliminado' },
  noTargets: { en: 'No valid targets right now.', es: 'No hay objetivos válidos en este momento.' },
  yourCards: { en: 'Your cards', es: 'Tus cartas' },
  random: { en: 'Random', es: 'Aleatoria' },
  confirm: { en: 'Confirm', es: 'Confirmar' },
  error: { en: 'Something went wrong', es: 'Algo salió mal' },
  joinHint: { en: 'Ask the host for the 5-letter code.', es: 'Pedile al anfitrión el código de 5 letras.' },
  createHint: { en: 'You will get a code to share with your friends.', es: 'Vas a recibir un código para compartir con tus amigos.' },
  language: { en: 'Language', es: 'Idioma' },
  objectiveDestroyProgress: { en: 'Target: {name}', es: 'Objetivo: {name}' },
  actionFailed: { en: 'Action failed', es: 'La acción falló' },
  youWereEliminated: { en: 'You were eliminated. You can watch the rest of the game.', es: 'Fuiste eliminado. Podés mirar el resto de la partida.' },
  spectating: { en: 'Spectating', es: 'Espectando' },
  noObjective: { en: 'No objective', es: 'Sin objetivo' },
  standard: { en: 'Standard', es: 'Estándar' },
  randomMapShort: { en: 'Random', es: 'Aleatorio' },
  totalCountries: { en: 'Total countries', es: 'Países en total' },
  connectedCountries: { en: 'Connected countries', es: 'Países conectados' },
  lastBattle: { en: 'Last battle', es: 'Última batalla' },
  attacker: { en: 'Attacker', es: 'Atacante' },
  defender: { en: 'Defender', es: 'Defensor' },
  fromCountry: { en: 'From', es: 'Desde' },
  toCountry: { en: 'To', es: 'Hacia' },
  targetingCountry: { en: 'Choose a country for {card}', es: 'Elegí un país para {card}' },
  targetingPlayer: { en: 'Choose a player for {card}', es: 'Elegí un jugador para {card}' },
  cancelTargeting: { en: 'Cancel targeting', es: 'Cancelar selección' },
  cardsInHand: { en: 'Cards in hand', es: 'Cartas en mano' },
  turnOrder: { en: 'Turn order', es: 'Orden de turno' },
  waitingFor: { en: 'Waiting for {name}', es: 'Esperando a {name}' },
  noEffectCards: { en: 'No special cards', es: 'Sin cartas especiales' },
  noDiceCards: { en: 'No dice cards', es: 'Sin cartas de dados' },
  battle: { en: 'Battle', es: 'Batalla' },
  win: { en: 'Win', es: 'Victoria' },
  loss: { en: 'Loss', es: 'Derrota' },
  battleResolved: { en: 'Battle resolved', es: 'Batalla resuelta' },
  waitingForDiscard: { en: 'Waiting for discards', es: 'Esperando descartes' },
  selectCardsToDiscard: { en: 'Select cards to discard', es: 'Elegí cartas para descartar' },
  selected: { en: 'Selected', es: 'Seleccionadas' },
  required: { en: 'Required', es: 'Requeridas' },
  anyTime: { en: 'Any time', es: 'Cualquier momento' },
  ownTurn: { en: 'Your turn', es: 'Tu turno' },
  battleCard: { en: 'In battle', es: 'En batalla' },
  defend: { en: 'Defend', es: 'Defender' },
  playSpecialFirst: { en: 'Play a special card first', es: 'Jugar una carta especial primero' },
  phaseTurn: { en: 'Turn', es: 'Turno' },
  phaseDefense: { en: 'Defence', es: 'Defensa' },
  phaseDiscard: { en: 'Discard', es: 'Descarte' },
  phasePregame: { en: 'Pre-game', es: 'Previa' },
  phaseEnded: { en: 'Ended', es: 'Terminada' },
};

type Replacements = Record<string, string | number>;

export const translate = (lang: Language, key: string, replacements?: Replacements): string => {
  const entry = DICTIONARY[key];
  let value = entry ? entry[lang] : key;
  if (replacements) {
    for (const [name, replacement] of Object.entries(replacements)) {
      value = value.split(`{${name}}`).join(String(replacement));
    }
  }
  return value;
};

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string, replacements?: Replacements) => string;
}

const I18nContext = React.createContext<I18nContextValue | null>(null);

const STORAGE_KEY = 'teg-online-language';

const initialLanguage = (): Language => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'en' || stored === 'es') return stored;
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
};

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Language>(initialLanguage);

  const setLang = React.useCallback((next: Language) => {
    setLangState(next);
    localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = React.useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      t: (key, replacements) => translate(lang, key, replacements),
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = (): I18nContextValue => {
  const value = React.useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
};
