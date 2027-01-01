type Translate = (key: string, replacements?: Record<string, string | number>) => string;

const ERROR_KEYS: Record<string, string> = {
  'Game not found. Check the code.': 'errGameNotFound',
  'That game has already started.': 'errGameStarted',
  'The game has already started.': 'errGameStarted',
  'This game is full.': 'errGameFull',
  'That seat is no longer available.': 'errSeatUnavailable',
  'Join or create a game first.': 'errNeedSession',
  'That game no longer exists.': 'errGameGone',
  'Could not create a room code. Try again.': 'errCodeGeneration',
  'Only the host can change the settings.': 'errHostOnlySettings',
  'There are already more players than the new limit.': 'errTooManyPlayers',
  'Only the host can start the game.': 'errHostOnlyStart',
  'At least two connected players are needed.': 'errNeedTwoConnected',
  'It is not the attack phase right now.': 'errNotAttackPhase',
  'It is not your turn.': 'errNotYourTurn',
  'You are not in this game.': 'errNotInGame',
  'The game is not running.': 'errGameNotRunning',
  'The game is not over.': 'errGameNotOver',
  'Only the host can start a rematch.': 'errHostOnlyRematch',
  'There is already a battle in progress.': 'errBattleInProgress',
  'That country does not exist.': 'errCountryMissing',
  'Those countries do not border each other.': 'errNotBordering',
  'You do not own the attacking country.': 'errNotAttackerCountry',
  'The target country has no owner.': 'errNoOwner',
  'You already own that country.': 'errAlreadyOwn',
  'That player is no longer in the game.': 'errPlayerGone',
  'That dice card is not valid.': 'errInvalidDice',
  'You do not have that dice card.': 'errNoDiceCard',
  'There is no battle to defend right now.': 'errNoBattle',
  'You are not the defender.': 'errNotDefender',
  'The battle is invalid.': 'errInvalidBattle',
  'Choose how to defend.': 'errChooseDefense',
  'You do not have that Block Attack card.': 'errNoBlockCard',
  'There are no dice cards left to draw.': 'errNoDiceLeft',
  'Cards cannot be played right now.': 'errCardsUnavailable',
  'You do not have that card.': 'errNoCard',
  'Play Block Attack from the defence prompt.': 'errBlockFromPrompt',
  'That card can only be played while defending.': 'errOnlyDefending',
  'That card can only be played on your own turn.': 'errOnlyOwnTurn',
  'Wait for your pre-game turn.': 'errWaitPregame',
  'You cannot use Instant Conquest in the middle of a battle.': 'errNoInstantConquestBattle',
  'That card cannot be played during a battle.': 'errNoCardDuringBattle',
  'Choose a player.': 'errChoosePlayer',
  'You cannot target yourself.': 'errCannotTargetSelf',
  'That player is out of the game.': 'errPlayerOut',
  'That player has no cards to steal.': 'errNoCardsToSteal',
  'Choose a country.': 'errChooseCountry',
  'That country does not border one of yours.': 'errCountryNotBorderOwn',
  'You must own every other country in that continent first.': 'errMustOwnContinent',
  'Finish the current battle first.': 'errFinishBattle',
  'You are not in the turn order.': 'errNotTurnOrder',
  'The pre-game phase is over.': 'errPregameOver',
  'You do not need to discard right now.': 'errNoDiscardNeeded',
  'Invalid discard selection.': 'errInvalidDiscard',
  'You do not have one of those dice cards.': 'errDontHaveDice',
  'That special card is not valid.': 'errInvalidSpecial',
  'You do not have one of those special cards.': 'errDontHaveSpecial',
  'The server did not respond. Check your connection.': 'errTimeout',
  'Something went wrong.': 'errGeneric',
};

const DISCARD_REMAINING = /^You still need to discard (\d+) card\(s\)\.$/;

/** Translates known server/client error messages for display. */
export const localizeError = (t: Translate, message: string): string => {
  const key = ERROR_KEYS[message];
  if (key) return t(key);
  const discardMatch = DISCARD_REMAINING.exec(message);
  if (discardMatch) return t('errStillNeedDiscard', { count: discardMatch[1] });
  return t('errGeneric');
};
