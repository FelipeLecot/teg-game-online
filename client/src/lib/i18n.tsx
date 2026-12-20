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
  seedPlaceholder: { en: 'e.g. my-seed', es: 'ej. mi-semilla' },
  advanced: { en: 'Advanced', es: 'Avanzado' },
  hostOnly: { en: 'Only the host can change these settings.', es: 'Solo el anfitrión puede cambiar estos ajustes.' },
  round: { en: 'Round', es: 'Ronda' },
  turnOf: { en: "It's {name}'s turn", es: 'Turno de {name}' },
  yourTurn: { en: 'Your turn', es: 'Tu turno' },
  waiting: { en: 'Waiting…', es: 'Esperando…' },
  endTurn: { en: 'End turn', es: 'Terminar turno' },
  attack: { en: 'Attack', es: 'Atacar' },
  cancel: { en: 'Cancel', es: 'Cancelar' },
  chooseCard: { en: 'Choose a dice card', es: 'Elegí una carta de dados' },
  selectedOrigin: { en: 'From: {name}', es: 'Desde: {name}' },
  selectedTarget: { en: 'To: {name}', es: 'Hacia: {name}' },
  objective: { en: 'Your secret objective', es: 'Tu objetivo secreto' },
  countries: { en: 'Countries', es: 'Países' },
  diceCards: { en: 'Dice cards', es: 'Cartas de dados' },
  effectCards: { en: 'Special cards', es: 'Cartas especiales' },
  play: { en: 'Play', es: 'Jugar' },
  waitingForDefense: { en: 'Waiting for {name} to defend…', es: 'Esperando la defensa de {name}…' },
  attackInProgress: { en: 'Battle in progress', es: 'Batalla en curso' },
  defenseTitle: { en: 'Incoming attack!', es: '¡Ataque entrante!' },
  attackCard: { en: "Attacker's card", es: 'Carta del atacante' },
  defenseCard: { en: 'Defence card', es: 'Carta de defensa' },
  drawRandom: { en: 'Draw a random card', es: 'Robar una carta al azar' },
  useOwnCard: { en: 'Use one of your cards', es: 'Usar una de tus cartas' },
  blockAttack: { en: 'Block with special card', es: 'Bloquear con carta especial' },
  attackerWins: { en: 'The attacker wins the battle', es: 'El atacante gana la batalla' },
  defenderWins: { en: 'The defender holds the country', es: 'El defensor conserva el país' },
  blocked: { en: 'The attack was blocked', es: 'El ataque fue bloqueado' },
  discardTitle: { en: 'Discard down to the hand limit', es: 'Descartá hasta el límite de mano' },
  discardHint: {
    en: 'Choose at least {count} card(s) to discard. You can discard more.',
    es: 'Elegí al menos {count} carta(s) para descartar. Podés descartar más.',
  },
  discardSelected: { en: 'Discard selected', es: 'Descartar seleccionadas' },
  pregameTitle: { en: 'Pre-game special cards', es: 'Cartas especiales previas' },
  pass: { en: 'Pass', es: 'Pasar' },
  spyTitle: { en: 'Spy report', es: 'Informe del espía' },
  spyHand: { en: "You saw {name}'s hand", es: 'Viste la mano de {name}' },
  stealTitle: { en: 'Card stolen', es: 'Carta robada' },
  stole: { en: 'You stole {card} from {name}.', es: 'Le robaste {card} a {name}.' },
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
  controls: { en: 'controls', es: 'controla' },
  bonus: { en: '+{bonus}', es: '+{bonus}' },
  roundSummary: {
    en: 'Round end: +1 die per 2 countries, +1 special per conquest, +1 per continent.',
    es: 'Fin de ronda: +1 dado por cada 2 países, +1 especial por conquista, +1 por continente.',
  },
  handLimit: { en: 'Hand limit: {count} cards', es: 'Límite de mano: {count} cartas' },
  attackHelp: { en: 'Select one of your countries, then a bordering enemy country and a dice card.', es: 'Elegí un país tuyo, después un país enemigo limítrofe y una carta de dados.' },
  discardWaiting: { en: 'Waiting for these players to discard: {names}', es: 'Esperando que descarten: {names}' },
  pregameWaiting: { en: 'Waiting for {name} to play or pass.', es: 'Esperando que {name} juegue o pase.' },
  pregameYourTurn: { en: 'Your pre-game turn: play special cards or pass.', es: 'Tu turno previo: jugá cartas especiales o pasá.' },
  objectiveDone: { en: 'Objective complete!', es: '¡Objetivo cumplido!' },
  destroyTarget: { en: 'Eliminate {name}', es: 'Eliminar a {name}' },
  targetEliminated: { en: 'Eliminated', es: 'Eliminado' },
  noTargets: { en: 'No valid targets right now.', es: 'No hay objetivos válidos en este momento.' },
  random: { en: 'Random', es: 'Aleatoria' },
  confirm: { en: 'Confirm', es: 'Confirmar' },
  joinHint: { en: 'Ask the host for the 5-letter code.', es: 'Pedile al anfitrión el código de 5 letras.' },
  createHint: { en: 'You will get a code to share with your friends.', es: 'Vas a recibir un código para compartir con tus amigos.' },
  language: { en: 'Language', es: 'Idioma' },
  youWereEliminated: { en: 'You were eliminated. You can watch the rest of the game.', es: 'Fuiste eliminado. Podés mirar el resto de la partida.' },
  noObjective: { en: 'No objective', es: 'Sin objetivo' },
  randomMapShort: { en: 'Random', es: 'Aleatorio' },
  totalCountries: { en: 'Total countries', es: 'Países en total' },
  connectedCountries: { en: 'Connected countries', es: 'Países conectados' },
  lastBattle: { en: 'Last battle', es: 'Última batalla' },
  attacker: { en: 'Attacker', es: 'Atacante' },
  defender: { en: 'Defender', es: 'Defensor' },
  fromCountry: { en: 'From', es: 'Desde' },
  targetingCountry: { en: 'Choose a country for {card}', es: 'Elegí un país para {card}' },
  targetingPlayer: { en: 'Choose a player for {card}', es: 'Elegí un jugador para {card}' },
  cancelTargeting: { en: 'Cancel targeting', es: 'Cancelar selección' },
  cardsInHand: { en: 'Cards in hand', es: 'Cartas en mano' },
  noEffectCards: { en: 'No special cards', es: 'Sin cartas especiales' },
  noDiceCards: { en: 'No dice cards', es: 'Sin cartas de dados' },
  waitingForDiscard: { en: 'Waiting for discards', es: 'Esperando descartes' },
  selected: { en: 'Selected', es: 'Seleccionadas' },
  required: { en: 'Required', es: 'Requeridas' },
  anyTime: { en: 'Any time', es: 'Cualquier momento' },
  ownTurn: { en: 'Your turn', es: 'Tu turno' },
  battleCard: { en: 'In battle', es: 'En batalla' },
  defend: { en: 'Defend', es: 'Defender' },
  deferDefense: { en: 'Back to board', es: 'Volver al tablero' },
  defenseSpecials: { en: 'Play a special card now', es: 'Jugar una carta especial ahora' },
  rematch: { en: 'Rematch', es: 'Revancha' },
  rematchWaitingHost: { en: 'Waiting for the host to start a rematch.', es: 'Esperando que el anfitrión inicie la revancha.' },
  confirmLeaveTitle: { en: 'Leave this game?', es: '¿Salir de la partida?' },
  confirmLeaveMessage: {
    en: 'Your seat will be abandoned and you may not be able to rejoin this game.',
    es: 'Se abandonará tu lugar y es posible que no puedas volver a esta partida.',
  },
  confirmLeaveAction: { en: 'Leave game', es: 'Salir de la partida' },
  handLimitSetting: { en: 'Hand limit', es: 'Límite de mano' },
  rewardConquest: { en: 'Special cards per conquest', es: 'Cartas especiales por conquista' },
  rewardContinent: { en: 'Special cards per continent', es: 'Cartas especiales por continente' },
  bordersHint: {
    en: 'Hover or focus a country to preview its borders.',
    es: 'Pasá el cursor o enfocá un país para ver sus límites.',
  },
  bordersPreview: {
    en: '{country} · {owner} · Borders: {names}',
    es: '{country} · {owner} · Limita con: {names}',
  },
  unclaimed: { en: 'Unclaimed', es: 'Sin dueño' },
  effectUnavailableBattle: { en: 'Only usable when defending', es: 'Solo se usa al defenderte' },
  effectUnavailableOwnTurn: { en: 'Only on your turn', es: 'Solo en tu turno' },
  effectUnavailablePregame: { en: 'Not your pre-game turn', es: 'No es tu turno previo' },
  effectUnavailableDiscard: { en: 'Not while discarding', es: 'No mientras descartás' },
  effectUnavailableDefense: { en: 'Not during a battle', es: 'No durante una batalla' },
  effectUnavailableEnded: { en: 'The game is over', es: 'La partida terminó' },
  effectUseInDefensePrompt: { en: 'Use from the defence prompt', es: 'Usala desde el aviso de defensa' },
  errGameNotFound: { en: 'Game not found. Check the code.', es: 'No se encontró la partida. Revisá el código.' },
  errGameStarted: { en: 'The game has already started.', es: 'La partida ya empezó.' },
  errGameFull: { en: 'This game is full.', es: 'La partida está llena.' },
  errSeatUnavailable: { en: 'That seat is no longer available.', es: 'Ese lugar ya no está disponible.' },
  errNeedSession: { en: 'Join or create a game first.', es: 'Primero unite a una partida o creá una.' },
  errGameGone: { en: 'That game no longer exists.', es: 'Esa partida ya no existe.' },
  errCodeGeneration: { en: 'Could not create a room code. Try again.', es: 'No se pudo crear el código de sala. Intentá de nuevo.' },
  errHostOnlySettings: { en: 'Only the host can change the settings.', es: 'Solo el anfitrión puede cambiar los ajustes.' },
  errTooManyPlayers: { en: 'There are already more players than the new limit.', es: 'Ya hay más jugadores que el nuevo límite.' },
  errHostOnlyStart: { en: 'Only the host can start the game.', es: 'Solo el anfitrión puede iniciar la partida.' },
  errNeedTwoConnected: { en: 'At least two connected players are needed.', es: 'Se necesitan al menos dos jugadores conectados.' },
  errNotAttackPhase: { en: 'It is not the attack phase right now.', es: 'No es momento de atacar.' },
  errNotYourTurn: { en: 'It is not your turn.', es: 'No es tu turno.' },
  errNotInGame: { en: 'You are not in this game.', es: 'No estás en esta partida.' },
  errGameNotRunning: { en: 'The game is not running.', es: 'La partida no está en curso.' },
  errGameNotOver: { en: 'The game is not over.', es: 'La partida no terminó.' },
  errHostOnlyRematch: { en: 'Only the host can start a rematch.', es: 'Solo el anfitrión puede iniciar la revancha.' },
  errBattleInProgress: { en: 'There is already a battle in progress.', es: 'Ya hay una batalla en curso.' },
  errCountryMissing: { en: 'That country does not exist.', es: 'Ese país no existe.' },
  errNotBordering: { en: 'Those countries do not border each other.', es: 'Esos países no limitan entre sí.' },
  errNotAttackerCountry: { en: 'You do not own the attacking country.', es: 'Ese país atacante no es tuyo.' },
  errNoOwner: { en: 'The target country has no owner.', es: 'El país objetivo no tiene dueño.' },
  errAlreadyOwn: { en: 'You already own that country.', es: 'Ya sos dueño de ese país.' },
  errPlayerGone: { en: 'That player is no longer in the game.', es: 'Ese jugador ya no está en la partida.' },
  errInvalidDice: { en: 'That dice card is not valid.', es: 'Esa carta de dados no es válida.' },
  errNoDiceCard: { en: 'You do not have that dice card.', es: 'No tenés esa carta de dados.' },
  errNoBattle: { en: 'There is no battle to defend right now.', es: 'No hay ninguna batalla para defender.' },
  errNotDefender: { en: 'You are not the defender.', es: 'No sos el defensor.' },
  errInvalidBattle: { en: 'The battle is invalid.', es: 'La batalla no es válida.' },
  errChooseDefense: { en: 'Choose how to defend.', es: 'Elegí cómo defenderte.' },
  errNoBlockCard: { en: 'You do not have that Block Attack card.', es: 'No tenés esa carta de Bloquear ataque.' },
  errNoDiceLeft: { en: 'There are no dice cards left to draw.', es: 'No quedan cartas de dados para robar.' },
  errCardsUnavailable: { en: 'Cards cannot be played right now.', es: 'No se pueden jugar cartas en este momento.' },
  errNoCard: { en: 'You do not have that card.', es: 'No tenés esa carta.' },
  errBlockFromPrompt: { en: 'Play Block Attack from the defence prompt.', es: 'Jugá Bloquear ataque desde el aviso de defensa.' },
  errOnlyDefending: { en: 'That card can only be played while defending.', es: 'Esa carta solo se puede jugar al defenderte.' },
  errOnlyOwnTurn: { en: 'That card can only be played on your own turn.', es: 'Esa carta solo se puede jugar en tu turno.' },
  errWaitPregame: { en: 'Wait for your pre-game turn.', es: 'Esperá tu turno de la fase previa.' },
  errNoInstantConquestBattle: {
    en: 'You cannot use Instant Conquest in the middle of a battle.',
    es: 'No podés usar Conquista instantánea en medio de una batalla.',
  },
  errNoCardDuringBattle: { en: 'That card cannot be played during a battle.', es: 'Esa carta no se puede jugar durante una batalla.' },
  errChoosePlayer: { en: 'Choose a player.', es: 'Elegí un jugador.' },
  errCannotTargetSelf: { en: 'You cannot target yourself.', es: 'No te podés elegir a vos.' },
  errPlayerOut: { en: 'That player is out of the game.', es: 'Ese jugador quedó fuera de la partida.' },
  errNoCardsToSteal: { en: 'That player has no cards to steal.', es: 'Ese jugador no tiene cartas para robar.' },
  errChooseCountry: { en: 'Choose a country.', es: 'Elegí un país.' },
  errCountryNotBorderOwn: { en: 'That country does not border one of yours.', es: 'Ese país no limita con uno tuyo.' },
  errMustOwnContinent: {
    en: 'You must own every other country in that continent first.',
    es: 'Primero tenés que ser dueño de todos los demás países de ese continente.',
  },
  errFinishBattle: { en: 'Finish the current battle first.', es: 'Primero terminá la batalla actual.' },
  errNotTurnOrder: { en: 'You are not in the turn order.', es: 'No estás en el orden de turnos.' },
  errPregameOver: { en: 'The pre-game phase is over.', es: 'La fase previa terminó.' },
  errNoDiscardNeeded: { en: 'You do not need to discard right now.', es: 'No necesitás descartar cartas ahora.' },
  errInvalidDiscard: { en: 'Invalid discard selection.', es: 'Selección de descarte inválida.' },
  errDontHaveDice: { en: 'You do not have one of those dice cards.', es: 'No tenés una de esas cartas de dados.' },
  errInvalidSpecial: { en: 'That special card is not valid.', es: 'Esa carta especial no es válida.' },
  errDontHaveSpecial: { en: 'You do not have one of those special cards.', es: 'No tenés una de esas cartas especiales.' },
  errStillNeedDiscard: { en: 'You still need to discard {count} card(s).', es: 'Todavía tenés que descartar {count} carta(s).' },
  errTimeout: { en: 'The server did not respond. Check your connection.', es: 'El servidor no respondió. Revisá tu conexión.' },
  errGeneric: { en: 'Something went wrong.', es: 'Algo salió mal.' },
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
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'es') return stored;
  } catch {
    // Ignore unavailable storage and fall back to the browser locale.
  }
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
};

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Language>(initialLanguage);

  const setLang = React.useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore unavailable storage.
    }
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
