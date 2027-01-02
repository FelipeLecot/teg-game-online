import React from 'react';
import type { Language } from '@teg/shared';

type Dictionary = Record<string, { en: string; es: string }>;

const DICTIONARY: Dictionary = {
  appName: { en: 'TEG Online', es: 'TEG Online' },
  consentQuestion: { en: 'Allow analytics cookies?', es: '¿Permitir cookies de analítica?' },
  consentAllow: { en: 'Allow', es: 'Permitir' },
  consentDecline: { en: 'Decline', es: 'Rechazar' },
  tagline: {
    en: 'Conquer the map. Complete your objective.',
    es: 'Conquistá el mapa. Cumplí tu objetivo.',
  },
  createGame: { en: 'Create game', es: 'Crear partida' },
  joinGame: { en: 'Join game', es: 'Unirse' },
  playerName: { en: 'Name', es: 'Nombre' },
  namePlaceholder: { en: 'e.g. Napoleon', es: 'ej. Napoleón' },
  gameCode: { en: 'Game code', es: 'Código de partida' },
  codePlaceholder: { en: '5 letters', es: '5 letras' },
  create: { en: 'Create', es: 'Crear' },
  join: { en: 'Join', es: 'Unirse' },
  leave: { en: 'Leave', es: 'Salir' },
  copy: { en: 'Copy', es: 'Copiar' },
  copied: { en: 'Copied', es: 'Copiado' },
  loading: { en: 'Loading…', es: 'Cargando…' },
  connecting: { en: 'Loading…', es: 'Cargando…' },
  connected: { en: 'Online', es: 'En línea' },
  disconnected: { en: 'Reconnecting…', es: 'Reconectando…' },
  players: { en: 'Players', es: 'Jugadores' },
  host: { en: 'Host', es: 'Anfitrión' },
  you: { en: 'You', es: 'Vos' },
  waitingForPlayers: { en: 'Waiting for another player…', es: 'Esperando a otro jugador…' },
  startGame: { en: 'Start game', es: 'Empezar partida' },
  needPlayers: { en: 'Need at least 2 players.', es: 'Se necesitan al menos 2 jugadores.' },
  settings: { en: 'Settings', es: 'Ajustes' },
  mapMode: { en: 'Map', es: 'Mapa' },
  standardMap: { en: 'Standard map', es: 'Mapa estándar' },
  randomMap: { en: 'Random map', es: 'Mapa aleatorio' },
  maxPlayers: { en: 'Max players', es: 'Máximo de jugadores' },
  startingDice: { en: 'Starting dice', es: 'Dados iniciales' },
  startingEffects: { en: 'Starting specials', es: 'Especiales iniciales' },
  eliminationObjectives: { en: 'Elimination objectives', es: 'Objetivos de eliminación' },
  pregamePhase: { en: 'Pre-game specials', es: 'Especiales previos' },
  randomSeed: { en: 'Seed (optional)', es: 'Semilla (opcional)' },
  seedPlaceholder: { en: 'e.g. my-seed', es: 'ej. mi-semilla' },
  advanced: { en: 'Advanced', es: 'Avanzado' },
  yes: { en: 'Yes', es: 'Sí' },
  no: { en: 'No', es: 'No' },
  off: { en: 'Off', es: 'Desactivado' },
  continentEvery: { en: 'Every {count} countries', es: 'Cada {count} países' },
  round: { en: 'Round', es: 'Ronda' },
  turnOf: { en: "It's {name}'s turn", es: 'Turno de {name}' },
  yourTurn: { en: 'Your turn', es: 'Tu turno' },
  waiting: { en: 'Waiting…', es: 'Esperando…' },
  endTurn: { en: 'End turn', es: 'Terminar turno' },
  attack: { en: 'Attack', es: 'Atacar' },
  cancel: { en: 'Cancel', es: 'Cancelar' },
  chooseCard: { en: 'Dice card', es: 'Carta de dados' },
  selectedOrigin: { en: 'From: {name}', es: 'Desde: {name}' },
  selectedTarget: { en: 'To: {name}', es: 'Hacia: {name}' },
  objective: { en: 'Objective', es: 'Objetivo' },
  countries: { en: 'Countries', es: 'Países' },
  diceCards: { en: 'Dice cards', es: 'Cartas de dados' },
  effectCards: { en: 'Special cards', es: 'Cartas especiales' },
  play: { en: 'Play', es: 'Jugar' },
  waitingForDefense: { en: 'Waiting for {name}…', es: 'Esperando a {name}…' },
  attackInProgress: { en: 'Battle', es: 'Batalla' },
  defenseTitle: { en: 'Incoming attack!', es: '¡Ataque entrante!' },
  attackCard: { en: 'Attack card', es: 'Carta de ataque' },
  hiddenAttackCard: { en: 'Hidden attack card', es: 'Carta de ataque oculta' },
  defenseCard: { en: 'Defence card', es: 'Carta de defensa' },
  drawRandom: { en: 'Random card', es: 'Carta al azar' },
  useOwnCard: { en: 'Your cards', es: 'Tus cartas' },
  blockAttack: { en: 'Block attack', es: 'Bloquear ataque' },
  attackerWins: { en: 'Attacker wins', es: 'Gana el atacante' },
  defenderWins: { en: 'Defender holds', es: 'Se defiende' },
  blocked: { en: 'Blocked', es: 'Bloqueado' },
  discardTitle: { en: 'Discard cards', es: 'Descartar cartas' },
  discardHint: {
    en: 'Discard at least {count}.',
    es: 'Descartá al menos {count}.',
  },
  discardSelected: { en: 'Discard', es: 'Descartar' },
  pregameTitle: { en: 'Pre-game cards', es: 'Cartas previas' },
  pass: { en: 'Pass', es: 'Pasar' },
  spyTitle: { en: 'Spy', es: 'Espía' },
  spyHand: { en: "{name}'s hand", es: 'Mano de {name}' },
  stealTitle: { en: 'Steal', es: 'Robo' },
  stole: { en: 'Took {card} from {name}.', es: 'Le robaste {card} a {name}.' },
  close: { en: 'Close', es: 'Cerrar' },
  gameOver: { en: 'Game over', es: 'Fin de la partida' },
  winner: { en: '{name} wins!', es: '¡{name} gana!' },
  winningObjective: { en: 'Objective', es: 'Objetivo' },
  allObjectives: { en: 'Objectives', es: 'Objetivos' },
  backToLobby: { en: 'Leave', es: 'Salir' },
  log: { en: 'Battle log', es: 'Registro de batalla' },
  noLog: { en: 'No events yet.', es: 'Todavía no hay eventos.' },
  offline: { en: 'offline', es: 'sin conexión' },
  eliminated: { en: 'eliminated', es: 'eliminado' },
  countryCount: { en: '{count} countries', es: '{count} países' },
  controls: { en: 'controls', es: 'controla' },
  bonus: { en: '+{bonus}', es: '+{bonus}' },
  roundSummary: {
    en: 'Rewards: 1 die per 2 countries · 1 special per conquest · continent specials by size.',
    es: 'Premios: 1 dado por cada 2 países · 1 especial por conquista · continentes según tamaño.',
  },
  handLimit: { en: 'Hand: {count}', es: 'Mano: {count}' },
  attackHelp: { en: 'Pick a country, a bordering enemy, then a die card.', es: 'Elegí un país, un enemigo limítrofe y una carta de dados.' },
  discardWaiting: { en: 'Waiting for {names}…', es: 'Esperando a {names}…' },
  pregameWaiting: { en: 'Waiting for {name}…', es: 'Esperando a {name}…' },
  pregameYourTurn: { en: 'Play a card or pass.', es: 'Jugá una carta o pasá.' },
  objectiveDone: { en: 'Objective complete!', es: '¡Objetivo cumplido!' },
  destroyTarget: { en: 'Eliminate {name}', es: 'Eliminar a {name}' },
  targetEliminated: { en: 'Eliminated', es: 'Eliminado' },
  noTargets: { en: 'No valid targets.', es: 'Sin objetivos válidos.' },
  random: { en: 'Random', es: 'Aleatoria' },
  confirm: { en: 'Confirm', es: 'Confirmar' },
  joinHint: { en: 'Enter the code from the host.', es: 'Ingresá el código del anfitrión.' },
  createHint: { en: "You'll get a code to share.", es: 'Vas a recibir un código para compartir.' },
  shareHint: { en: 'Share this code with players.', es: 'Compartí este código con los jugadores.' },
  language: { en: 'Language', es: 'Idioma' },
  youWereEliminated: { en: 'Eliminated · spectating', es: 'Eliminado · mirando' },
  noObjective: { en: 'No objective', es: 'Sin objetivo' },
  randomMapShort: { en: 'Random', es: 'Aleatorio' },
  totalCountries: { en: 'Total countries', es: 'Países en total' },
  connectedCountries: { en: 'Connected countries', es: 'Países conectados' },
  lastBattle: { en: 'Last battle', es: 'Última batalla' },
  attacker: { en: 'Attacker', es: 'Atacante' },
  defender: { en: 'Defender', es: 'Defensor' },
  fromCountry: { en: 'From', es: 'Desde' },
  targetingCountry: { en: 'Pick a country for {card}', es: 'Elegí un país para {card}' },
  targetingPlayer: { en: 'Pick a player for {card}', es: 'Elegí un jugador para {card}' },
  cancelTargeting: { en: 'Cancel', es: 'Cancelar' },
  cardsInHand: { en: 'In hand', es: 'En mano' },
  noEffectCards: { en: 'No special cards', es: 'Sin cartas especiales' },
  noDiceCards: { en: 'No dice cards', es: 'Sin cartas de dados' },
  waitingForDiscard: { en: 'Discards', es: 'Descartes' },
  selected: { en: 'Selected', es: 'Seleccionadas' },
  required: { en: 'Required', es: 'Requeridas' },
  anyTime: { en: 'Any time', es: 'Cualquier momento' },
  ownTurn: { en: 'Your turn', es: 'Tu turno' },
  battleCard: { en: 'In battle', es: 'En batalla' },
  defend: { en: 'Defend', es: 'Defender' },
  deferDefense: { en: 'Back to board', es: 'Volver al tablero' },
  defenseSpecials: { en: 'Special cards', es: 'Cartas especiales' },
  rematch: { en: 'Rematch', es: 'Revancha' },
  rematchWaitingHost: { en: 'Waiting for the host…', es: 'Esperando al anfitrión…' },
  confirmLeaveTitle: { en: 'Leave game?', es: '¿Salir de la partida?' },
  confirmLeaveMessage: {
    en: "You'll leave your seat.",
    es: 'Vas a dejar tu lugar.',
  },
  confirmLeaveAction: { en: 'Leave game', es: 'Salir de la partida' },
  handLimitSetting: { en: 'Hand limit', es: 'Límite de mano' },
  rewardConquest: { en: 'Specials per conquest', es: 'Especiales por conquista' },
  rewardContinent: { en: 'Continent specials', es: 'Especiales por continente' },
  bordersHint: {
    en: 'Point to a country to see its borders.',
    es: 'Señalá un país para ver sus límites.',
  },
  bordersPreview: {
    en: '{country} · {owner} · Borders: {names}',
    es: '{country} · {owner} · Limita con: {names}',
  },
  unclaimed: { en: 'Unclaimed', es: 'Sin dueño' },
  effectUnavailableBattle: { en: 'Defence only', es: 'Solo defensa' },
  effectUnavailableOwnTurn: { en: 'Your turn only', es: 'Solo en tu turno' },
  effectUnavailablePregame: { en: 'Your pre-game turn', es: 'Tu turno previo' },
  effectUnavailableDiscard: { en: 'Not while discarding', es: 'No al descartar' },
  effectUnavailableDefense: { en: 'Not during battle', es: 'No en batalla' },
  effectUnavailableEnded: { en: 'Game over', es: 'Partida terminada' },
  effectUseInDefensePrompt: { en: 'From defence prompt', es: 'Desde el aviso de defensa' },
  errGameNotFound: { en: 'Game not found. Check the code.', es: 'No se encontró la partida. Revisá el código.' },
  errGameStarted: { en: 'The game has already started.', es: 'La partida ya empezó.' },
  errGameFull: { en: 'This game is full.', es: 'La partida está llena.' },
  errSeatUnavailable: { en: 'That seat is no longer available.', es: 'Ese lugar ya no está disponible.' },
  errNeedSession: { en: 'Join or create a game first.', es: 'Primero unite a una partida o creá una.' },
  errGameGone: { en: 'That game no longer exists.', es: 'Esa partida ya no existe.' },
  errCodeGeneration: { en: "Couldn't create a game. Try again.", es: 'No se pudo crear la partida. Intentá de nuevo.' },
  errHostOnlySettings: { en: 'Only the host can change settings.', es: 'Solo el anfitrión puede cambiar los ajustes.' },
  errTooManyPlayers: { en: 'Too many players for that limit.', es: 'Hay demasiados jugadores para ese límite.' },
  errHostOnlyStart: { en: 'Only the host can start the game.', es: 'Solo el anfitrión puede iniciar la partida.' },
  errNeedTwoConnected: { en: 'Need at least 2 players online.', es: 'Se necesitan al menos 2 jugadores en línea.' },
  errNotAttackPhase: { en: 'It is not the attack phase right now.', es: 'No es momento de atacar.' },
  errNotYourTurn: { en: 'It is not your turn.', es: 'No es tu turno.' },
  errNotInGame: { en: 'You are not in this game.', es: 'No estás en esta partida.' },
  errGameNotRunning: { en: 'The game is not running.', es: 'La partida no está en curso.' },
  errGameNotOver: { en: 'The game is not over.', es: 'La partida no terminó.' },
  errHostOnlyRematch: { en: 'Only the host can start a rematch.', es: 'Solo el anfitrión puede iniciar la revancha.' },
  errBattleInProgress: { en: 'A battle is already in progress.', es: 'Ya hay una batalla en curso.' },
  errCountryMissing: { en: 'That country does not exist.', es: 'Ese país no existe.' },
  errNotBordering: { en: 'Those countries do not border each other.', es: 'Esos países no limitan entre sí.' },
  errNotAttackerCountry: { en: 'You do not own the attacking country.', es: 'Ese país atacante no es tuyo.' },
  errNoOwner: { en: 'The target country has no owner.', es: 'El país objetivo no tiene dueño.' },
  errAlreadyOwn: { en: 'You already own that country.', es: 'Ya sos dueño de ese país.' },
  errPlayerGone: { en: 'That player is no longer in the game.', es: 'Ese jugador ya no está en la partida.' },
  errInvalidDice: { en: 'That dice card is not valid.', es: 'Esa carta de dados no es válida.' },
  errNoDiceCard: { en: 'You do not have that dice card.', es: 'No tenés esa carta de dados.' },
  errNoBattle: { en: 'No battle to defend.', es: 'No hay batalla para defender.' },
  errNotDefender: { en: 'You are not the defender.', es: 'No sos el defensor.' },
  errInvalidBattle: { en: 'The battle is invalid.', es: 'La batalla no es válida.' },
  errChooseDefense: { en: 'Choose how to defend.', es: 'Elegí cómo defenderte.' },
  errNoBlockCard: { en: 'You do not have that Block Attack card.', es: 'No tenés esa carta de Bloquear ataque.' },
  errNoDiceLeft: { en: 'No dice cards left to draw.', es: 'No quedan cartas de dados para robar.' },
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
  errStillNeedDiscard: { en: 'Discard {count} more.', es: 'Descartá {count} más.' },
  errTimeout: { en: 'No response. Try again.', es: 'Sin respuesta. Intentá de nuevo.' },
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

  React.useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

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

export const consentText = (t: I18nContextValue['t']) => ({
  question: t('consentQuestion'),
  allow: t('consentAllow'),
  decline: t('consentDecline'),
});
