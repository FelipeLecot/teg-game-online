import { randomUUID } from 'node:crypto';
import {
  DEFAULT_CONFIG,
  EFFECT_CARDS,
  PLAYER_COLORS,
  STANDARD_MAP,
  buildCommonObjective,
  buildObjectives,
  getContinent,
  getCountry,
  normalizeConfig,
  type AttackResult,
  type ClientGameState,
  type DefenseChoice,
  type DiceCard,
  type EffectCardInstance,
  type EffectCardKind,
  type EffectResultEvent,
  type GameConfig,
  type GameLogEntry,
  type GamePhase,
  type LocalizedText,
  type MapDef,
  type Objective,
  type PendingAttack,
  type PlayerColor,
  type PlayerState,
  type PublicPlayer,
  type SelfPlayer,
} from '@teg/shared';
import { compareDice, createDiceDeck, isValidDiceCard, sameDiceCard } from './dice.ts';
import { createEffectDeck } from './deck.ts';
import { generateRandomMap } from './mapGenerator.ts';
import { createRng, randomSeed, shuffle, type Rng } from './random.ts';

export interface GamePlayer extends PlayerState {
  token: string;
}

export interface EngineAction {
  effectFor?: string;
  effectResult?: EffectResultEvent;
}

const text = (en: string, es: string): LocalizedText => ({ en, es });

const EMPTY_OBJECTIVE: Objective = {
  id: 'pending',
  kind: 'common',
  title: text('Secret objective', 'Objetivo secreto'),
  description: text('The objective is assigned when the game starts.', 'El objetivo se asigna al empezar.'),
  conditions: [],
};

const MAX_LOG_ENTRIES = 250;

export class GameEngine {
  readonly code: string;
  config: GameConfig;
  phase: GamePhase = 'lobby';
  map: MapDef;
  /** Secret gameplay RNG seed. Never derived from a host-supplied map seed. */
  seed: string;
  private mapSeed: string;
  players: GamePlayer[] = [];
  turnOrder: string[] = [];
  currentPlayerId?: string;
  round = 0;

  centralDeck: DiceCard[] = [];
  usedDice: DiceCard[] = [];
  effectDeck: EffectCardInstance[] = [];
  usedEffects: EffectCardInstance[] = [];

  pendingAttack?: PendingAttack;
  lastAttack?: AttackResult;
  pendingDiscard = new Set<string>();
  pregameQueue: string[] = [];
  winnerId?: string;
  revealedObjectives: Record<string, Objective> = {};
  log: GameLogEntry[] = [];

  private rng: Rng;
  private countryById = new Map<string, MapDef['countries'][number]>();
  private continentById = new Map<string, MapDef['continents'][number]>();
  private ownerByCountry = new Map<string, string>();
  private eliminatedBy = new Map<string, string>();
  private logCounter = 0;

  constructor(code: string, configInput?: Partial<GameConfig>, seed?: string) {
    this.code = code;
    this.config = normalizeConfig(configInput);
    this.seed = seed ?? randomSeed();
    this.mapSeed = this.config.randomSeed ?? this.seed;
    this.rng = createRng(this.seed);
    this.map =
      this.config.mapMode === 'random' ? generateRandomMap(this.mapSeed) : STANDARD_MAP;
    this.rebuildMapIndex();
  }

  private rebuildMapIndex(): void {
    this.countryById = new Map(this.map.countries.map((country) => [country.id, country]));
    this.continentById = new Map(this.map.continents.map((continent) => [continent.id, continent]));
  }

  get host(): GamePlayer | undefined {
    return this.players.find((player) => player.isHost);
  }

  getPlayer(playerId: string): GamePlayer | undefined {
    return this.players.find((player) => player.id === playerId);
  }

  getPlayerByToken(token: string): GamePlayer | undefined {
    return this.players.find((player) => player.token === token);
  }

  getActivePlayers(): GamePlayer[] {
    return this.players.filter((player) => !player.eliminated);
  }

  addPlayer(name: string, token: string, socketId: string): GamePlayer {
    if (this.phase !== 'lobby') throw new Error('The game has already started.');
    if (this.players.length >= this.config.maxPlayers) {
      throw new Error('This game is full.');
    }

    const cleanName = this.uniqueName(name);
    const color =
      PLAYER_COLORS.find((candidate) => !this.players.some((player) => player.color === candidate)) ??
      'red';

    const player: GamePlayer = {
      id: randomUUID(),
      token,
      name: cleanName,
      color,
      socketId,
      connected: true,
      eliminated: false,
      countries: [],
      diceCards: [],
      effectCards: [],
      objective: { ...EMPTY_OBJECTIVE },
      conqueredThisRound: 0,
      isHost: false,
    };
    this.players.push(player);
    this.ensureHost();
    return player;
  }

  /** Keeps exactly one connected host while the room is in the lobby or game over. */
  ensureHost(): void {
    if ((this.phase !== 'lobby' && this.phase !== 'ended') || this.players.length === 0) return;
    if (this.players.some((player) => player.isHost && player.connected)) return;
    const nextHost = this.players.find((player) => player.connected);
    for (const player of this.players) player.isHost = false;
    if (nextHost) nextHost.isHost = true;
  }

  private uniqueName(name: string): string {
    const base = (name ?? '').trim().slice(0, 24) || 'Player';
    let candidate = base;
    let suffix = 2;
    while (this.players.some((player) => player.name.toLowerCase() === candidate.toLowerCase())) {
      candidate = `${base} ${suffix}`;
      suffix += 1;
    }
    return candidate;
  }

  removePlayer(playerId: string): void {
    if (this.phase !== 'lobby') return;
    const player = this.getPlayer(playerId);
    if (!player) return;
    this.players = this.players.filter((item) => item.id !== playerId);
    this.ensureHost();
  }

  updateConfig(playerId: string, partial: Partial<GameConfig>): void {
    if (this.phase !== 'lobby') throw new Error('The game has already started.');
    const player = this.getPlayer(playerId);
    if (!player?.isHost) throw new Error('Only the host can change the settings.');
    const next = normalizeConfig({ ...this.config, ...partial });
    if (next.maxPlayers < this.players.length) {
      throw new Error('There are already more players than the new limit.');
    }
    const mapChanged =
      next.mapMode !== this.config.mapMode || next.randomSeed !== this.config.randomSeed;
    this.config = next;
    if (mapChanged) {
      this.mapSeed = next.randomSeed ?? this.seed;
      this.map =
        next.mapMode === 'random' ? generateRandomMap(this.mapSeed) : STANDARD_MAP;
      this.rebuildMapIndex();
    }
  }

  setConnected(playerId: string, connected: boolean, socketId?: string): void {
    const player = this.getPlayer(playerId);
    if (!player) return;
    player.connected = connected;
    if (socketId) player.socketId = socketId;
    this.ensureHost();
  }

  reconnect(token: string, socketId: string): GamePlayer | undefined {
    const player = this.getPlayerByToken(token);
    if (!player) return undefined;
    player.connected = true;
    player.socketId = socketId;
    this.ensureHost();
    return player;
  }

  startGame(hostId: string): void {
    if (this.phase !== 'lobby') throw new Error('The game has already started.');
    const host = this.getPlayer(hostId);
    if (!host?.isHost) throw new Error('Only the host can start the game.');

    // Drop players that left the lobby while the host was preparing. Validate
    // first so a failed start does not mutate the room.
    const connectedPlayers = this.players.filter((player) => player.connected);
    if (connectedPlayers.length < 2) throw new Error('At least two connected players are needed.');
    this.players = connectedPlayers;
    this.ensureHost();

    // The gameplay RNG is seeded independently from the public map seed. A
    // host-chosen map seed must not make decks, objectives or steals predictable.
    this.rng = createRng(this.seed);
    this.mapSeed = this.config.randomSeed ?? this.seed;
    this.map =
      this.config.mapMode === 'random' ? generateRandomMap(this.mapSeed) : STANDARD_MAP;
    this.rebuildMapIndex();
    this.ownerByCountry.clear();
    this.eliminatedBy.clear();
    this.pendingAttack = undefined;
    this.lastAttack = undefined;
    this.pendingDiscard.clear();
    this.pregameQueue = [];
    this.winnerId = undefined;
    this.revealedObjectives = {};
    this.log = [];

    for (const player of this.players) {
      player.countries = [];
      player.diceCards = [];
      player.effectCards = [];
      player.eliminated = false;
      player.conqueredThisRound = 0;
    }

    this.distributeCountries();
    this.assignObjectives();
    this.dealStartingCards();

    this.turnOrder = shuffle(this.players.map((player) => player.id), this.rng);
    this.round = 1;
    this.currentPlayerId = this.turnOrder[0];
    this.phase = 'turn';

    this.addLog(
      'game-started',
      `The game started. First turn: ${this.playerName(this.currentPlayerId)}.`,
      `Empezó la partida. Primer turno: ${this.playerName(this.currentPlayerId)}.`,
    );

    if (this.config.pregamePhase && this.players.some((player) => player.effectCards.length > 0)) {
      this.pregameQueue = [...this.turnOrder].reverse();
      this.currentPlayerId = this.pregameQueue[0];
      this.phase = 'pregame';
      this.addLog(
        'turn-started',
        'Pre-game special cards phase. Players play cards in reverse turn order.',
        'Fase de cartas especiales previa. Se juegan en orden inverso al turno.',
      );
    } else {
      this.logTurnStarted();
    }
  }

  rematch(hostId: string): void {
    if (this.phase !== 'ended') throw new Error('The game is not over.');
    this.ensureHost();
    const host = this.getPlayer(hostId);
    if (!host?.isHost) throw new Error('Only the host can start a rematch.');
    this.seed = randomSeed();
    this.phase = 'lobby';
    try {
      this.startGame(hostId);
    } catch (error) {
      this.phase = 'ended';
      throw error;
    }
  }

  private distributeCountries(): void {
    const shuffled = shuffle(
      this.map.countries.map((country) => country.id),
      this.rng,
    );
    shuffled.forEach((countryId, index) => {
      const player = this.players[index % this.players.length];
      this.assignOwner(countryId, player.id);
    });
  }

  private assignObjectives(): void {
    const generated = buildObjectives(
      this.map,
      this.players.map((player) => ({
        id: player.id,
        name: player.name,
        color: player.color,
      })),
      this.config,
      this.rng,
    );
    const remaining = [...generated];

    for (const player of this.players) {
      const index = remaining.findIndex(
        (objective) => !this.objectiveTargetsPlayer(objective, player.id),
      );
      // Never hand a player an objective that targets themselves. If no
      // non-self target is left, fall back to the neutral common objective.
      const [objective] = index === -1 ? [] : remaining.splice(index, 1);
      player.objective =
        objective ??
        buildCommonObjective(
          this.map,
          this.players.map((item) => ({ id: item.id, name: item.name, color: item.color })),
        );
    }
  }

  private objectiveTargetsPlayer(objective: Objective, playerId: string): boolean {
    return objective.conditions.some(
      (condition) => condition.type === 'destroy' && condition.targetPlayerId === playerId,
    );
  }

  private dealStartingCards(): void {
    this.centralDeck = createDiceDeck(this.rng);
    this.usedDice = [];
    this.effectDeck = createEffectDeck(this.rng);
    this.usedEffects = [];

    for (let round = 0; round < this.config.startingDiceCards; round += 1) {
      for (const player of this.players) {
        const card = this.drawDiceFromDeck();
        if (card) player.diceCards.push(card);
      }
    }

    for (let round = 0; round < this.config.startingEffectCards; round += 1) {
      for (const player of this.players) {
        const card = this.drawEffectFromDeck();
        if (card) player.effectCards.push(card);
      }
    }
  }

  private drawDiceFromDeck(): DiceCard | undefined {
    if (this.centralDeck.length === 0 && this.usedDice.length > 0) {
      this.centralDeck = shuffle(this.usedDice, this.rng);
      this.usedDice = [];
    }
    return this.centralDeck.pop();
  }

  private drawEffectFromDeck(): EffectCardInstance | undefined {
    if (this.effectDeck.length === 0 && this.usedEffects.length > 0) {
      this.effectDeck = shuffle(this.usedEffects, this.rng);
      this.usedEffects = [];
    }
    return this.effectDeck.pop();
  }

  private playerName(playerId: string | undefined): string {
    return this.getPlayer(playerId ?? '')?.name ?? 'Unknown';
  }

  private countryName(countryId: string): LocalizedText {
    return this.countryById.get(countryId)?.name ?? text(countryId, countryId);
  }

  private addLog(
    type: GameLogEntry['type'],
    en: string,
    es: string,
    playerId?: string,
  ): void {
    this.logCounter += 1;
    this.log.push({
      id: `log-${this.logCounter}`,
      at: Date.now(),
      type,
      message: text(en, es),
      playerId,
    });
    if (this.log.length > MAX_LOG_ENTRIES) this.log.shift();
  }

  private logTurnStarted(): void {
    if (!this.currentPlayerId) return;
    this.addLog(
      'turn-started',
      `${this.playerName(this.currentPlayerId)}'s turn.`,
      `Turno de ${this.playerName(this.currentPlayerId)}.`,
      this.currentPlayerId,
    );
  }

  private assignOwner(countryId: string, playerId: string): void {
    const previousOwnerId = this.ownerByCountry.get(countryId);
    if (previousOwnerId) {
      const previousOwner = this.getPlayer(previousOwnerId);
      if (previousOwner) {
        previousOwner.countries = previousOwner.countries.filter((id) => id !== countryId);
      }
    }
    this.ownerByCountry.set(countryId, playerId);
    const owner = this.getPlayer(playerId);
    if (owner && !owner.countries.includes(countryId)) {
      owner.countries.push(countryId);
    }
  }

  private clearOwner(countryId: string): void {
    const previousOwnerId = this.ownerByCountry.get(countryId);
    if (!previousOwnerId) return;
    const previousOwner = this.getPlayer(previousOwnerId);
    if (previousOwner) {
      previousOwner.countries = previousOwner.countries.filter((id) => id !== countryId);
    }
    this.ownerByCountry.delete(countryId);
  }

  private ownerOf(countryId: string): string | undefined {
    return this.ownerByCountry.get(countryId);
  }

  private totalCards(player: GamePlayer): number {
    return player.diceCards.length + player.effectCards.length;
  }

  private removeDiceCard(player: GamePlayer, card: DiceCard): boolean {
    const index = player.diceCards.findIndex((owned) => sameDiceCard(owned, card));
    if (index === -1) return false;
    player.diceCards.splice(index, 1);
    return true;
  }

  private removeEffectCard(player: GamePlayer, cardId: string): EffectCardInstance | undefined {
    const index = player.effectCards.findIndex((card) => card.id === cardId);
    if (index === -1) return undefined;
    return player.effectCards.splice(index, 1)[0];
  }

  private assertTurn(playerId: string): GamePlayer {
    if (this.phase !== 'turn') throw new Error('It is not the attack phase right now.');
    if (!this.currentPlayerId || this.currentPlayerId !== playerId) {
      throw new Error('It is not your turn.');
    }
    const player = this.getPlayer(playerId);
    if (!player || player.eliminated) throw new Error('You are not in this game.');
    return player;
  }

  attack(
    attackerId: string,
    fromCountryId: string,
    toCountryId: string,
    card: DiceCard,
  ): EngineAction {
    const attacker = this.assertTurn(attackerId);
    if (this.pendingAttack) throw new Error('There is already a battle in progress.');

    const from = getCountry(this.map, fromCountryId);
    const to = getCountry(this.map, toCountryId);
    if (!from || !to) throw new Error('That country does not exist.');
    if (!from.neighbors.includes(to.id)) throw new Error('Those countries do not border each other.');
    if (this.ownerOf(from.id) !== attacker.id) throw new Error('You do not own the attacking country.');

    const defenderId = this.ownerOf(to.id);
    if (!defenderId) throw new Error('The target country has no owner.');
    if (defenderId === attacker.id) throw new Error('You already own that country.');
    const defender = this.getPlayer(defenderId);
    if (!defender || defender.eliminated) throw new Error('That player is no longer in the game.');

    if (!isValidDiceCard(card)) throw new Error('That dice card is not valid.');
    if (!this.removeDiceCard(attacker, card)) throw new Error('You do not have that dice card.');

    // Keep the attack card out of the discard pile until the battle resolves.
    // Otherwise, when the central deck is empty, a random defence recycles and
    // draws the exact card just played (which ties and always wins for the defender).
    this.pendingAttack = {
      attackerId: attacker.id,
      defenderId: defender.id,
      fromCountryId: from.id,
      toCountryId: to.id,
      attackCard: [...card],
      status: 'awaiting-defense',
    };
    this.phase = 'defense';

    const fromName = this.countryName(from.id);
    const toName = this.countryName(to.id);
    this.addLog(
      'attack',
      `${attacker.name} attacks ${toName.en} from ${fromName.en} (${card.join('-')}).`,
      `${attacker.name} ataca ${toName.es} desde ${fromName.es} (${card.join('-')}).`,
      attacker.id,
    );

    return {};
  }

  defend(defenderId: string, choice: DefenseChoice): EngineAction {
    if (this.phase !== 'defense' || !this.pendingAttack) {
      throw new Error('There is no battle to defend right now.');
    }
    const attack = this.pendingAttack;
    if (attack.defenderId !== defenderId) throw new Error('You are not the defender.');

    const defender = this.getPlayer(defenderId);
    const attacker = this.getPlayer(attack.attackerId);
    if (!defender || !attacker) throw new Error('The battle is invalid.');
    if (
      !choice ||
      typeof choice !== 'object' ||
      (choice.type !== 'random' && choice.type !== 'own' && choice.type !== 'block')
    ) {
      throw new Error('Choose how to defend.');
    }

    const toName = this.countryName(attack.toCountryId);

    if (choice.type === 'block') {
      const blockCard = defender.effectCards.find(
        (card) => card.id === choice.cardId && card.kind === 'block-attack',
      );
      if (!blockCard) throw new Error('You do not have that Block Attack card.');
      this.removeEffectCard(defender, blockCard.id);
      this.usedEffects.push(blockCard);
      this.usedDice.push([...attack.attackCard]);

      this.lastAttack = {
        attackerId: attacker.id,
        defenderId: defender.id,
        fromCountryId: attack.fromCountryId,
        toCountryId: attack.toCountryId,
        attackCard: attack.attackCard,
        defenseSource: 'block',
        attackerWinsSlots: 0,
        defenderWinsSlots: 0,
        conquered: false,
        blocked: true,
      };
      this.pendingAttack = undefined;
      this.phase = 'turn';

      this.addLog(
        'attack-blocked',
        `${defender.name} blocked ${attacker.name}'s attack on ${toName.en}.`,
        `${defender.name} bloqueó el ataque de ${attacker.name} a ${toName.es}.`,
        defender.id,
      );
      return {};
    }

    let defenseCard: DiceCard;
    let defenseSource: 'own' | 'random';

    if (choice.type === 'random') {
      const drawn = this.drawDiceFromDeck();
      if (!drawn) throw new Error('There are no dice cards left to draw.');
      defenseCard = drawn;
      defenseSource = 'random';
    } else {
      if (!isValidDiceCard(choice.card)) throw new Error('That dice card is not valid.');
      if (!this.removeDiceCard(defender, choice.card)) {
        throw new Error('You do not have that dice card.');
      }
      defenseCard = [...choice.card];
      defenseSource = 'own';
    }

    this.usedDice.push([...attack.attackCard], [...defenseCard]);
    const comparison = compareDice(attack.attackCard, defenseCard);

    if (comparison.attackerWins) {
      this.assignOwner(attack.toCountryId, attacker.id);
      attacker.conqueredThisRound += 1;
      this.addLog(
        'conquest',
        `${attacker.name} conquered ${toName.en} from ${defender.name} (${attack.attackCard.join('-')} vs ${defenseCard.join('-')}).`,
        `${attacker.name} conquistó ${toName.es} de ${defender.name} (${attack.attackCard.join('-')} vs ${defenseCard.join('-')}).`,
        attacker.id,
      );
      this.handleElimination(defender.id, attacker.id);
    } else {
      this.addLog(
        'defense',
        `${defender.name} held ${toName.en} (${attack.attackCard.join('-')} vs ${defenseCard.join('-')}).`,
        `${defender.name} defendió ${toName.es} (${attack.attackCard.join('-')} vs ${defenseCard.join('-')}).`,
        defender.id,
      );
    }

    this.lastAttack = {
      attackerId: attacker.id,
      defenderId: defender.id,
      fromCountryId: attack.fromCountryId,
      toCountryId: attack.toCountryId,
      attackCard: attack.attackCard,
      defenseCard,
      defenseSource,
      attackerWinsSlots: comparison.attackerWinsSlots,
      defenderWinsSlots: comparison.defenderWinsSlots,
      conquered: comparison.attackerWins,
      blocked: false,
    };
    this.pendingAttack = undefined;
    this.phase = 'turn';

    this.checkVictory(attacker.id);
    return {};
  }

  playEffect(playerId: string, cardId: string, target?: string): EngineAction {
    if (this.phase === 'lobby' || this.phase === 'ended') {
      throw new Error('The game is not running.');
    }
    const player = this.getPlayer(playerId);
    if (!player || player.eliminated) throw new Error('You are not in this game.');
    if (!['turn', 'defense', 'pregame'].includes(this.phase)) {
      throw new Error('Cards cannot be played right now.');
    }

    const card = player.effectCards.find((item) => item.id === cardId);
    if (!card) throw new Error('You do not have that card.');
    if (card.kind === 'block-attack') {
      throw new Error('Play Block Attack from the defence prompt.');
    }
    const definition = EFFECT_CARDS[card.kind];

    if (definition.timing === 'battle') {
      if (
        this.phase !== 'defense' ||
        !this.pendingAttack ||
        this.pendingAttack.defenderId !== player.id
      ) {
        throw new Error('That card can only be played while defending.');
      }
    }

    if (definition.timing === 'own-turn') {
      if (
        this.phase !== 'turn' ||
        this.currentPlayerId !== player.id ||
        this.pendingAttack
      ) {
        throw new Error('That card can only be played on your own turn.');
      }
    }

    if (this.phase === 'pregame' && this.pregameQueue[0] !== player.id) {
      throw new Error('Wait for your pre-game turn.');
    }
    if (this.phase === 'defense' && card.kind === 'instant-conquer') {
      throw new Error('You cannot use Instant Conquest in the middle of a battle.');
    }
    if (this.phase === 'defense' && definition.timing === 'own-turn') {
      throw new Error('That card cannot be played during a battle.');
    }

    const targetPlayer =
      target && (card.kind === 'spy' || card.kind === 'steal')
        ? this.getPlayer(target)
        : undefined;
    const targetCountry =
      target && (card.kind === 'instant-conquer' || card.kind === 'conditional-conquer')
        ? getCountry(this.map, target)
        : undefined;

    if (card.kind === 'spy' || card.kind === 'steal') {
      if (!targetPlayer) throw new Error('Choose a player.');
      if (targetPlayer.id === player.id) throw new Error('You cannot target yourself.');
      if (targetPlayer.eliminated) throw new Error('That player is out of the game.');
      if (card.kind === 'steal' && this.totalCards(targetPlayer) === 0) {
        throw new Error('That player has no cards to steal.');
      }
    }

    if (card.kind === 'instant-conquer' || card.kind === 'conditional-conquer') {
      if (!targetCountry) throw new Error('Choose a country.');
      if (this.ownerOf(targetCountry.id) === player.id) {
        throw new Error('You already own that country.');
      }
      if (card.kind === 'instant-conquer') {
        const neighboursOwned = targetCountry.neighbors.some(
          (neighborId) => this.ownerOf(neighborId) === player.id,
        );
        if (!neighboursOwned) throw new Error('That country does not border one of yours.');
      } else {
        const continent = getContinent(this.map, targetCountry.continentId);
        const ownsEveryOtherCountry = continent?.countries.every(
          (countryId) => countryId === targetCountry.id || this.ownerOf(countryId) === player.id,
        );
        if (!continent || !ownsEveryOtherCountry) {
          throw new Error('You must own every other country in that continent first.');
        }
      }
    }

    this.removeEffectCard(player, card.id);
    this.usedEffects.push(card);

    switch (card.kind) {
      case 'spy': {
        if (!targetPlayer) break;
        this.addLog(
          'effect',
          `${player.name} used Spy on ${targetPlayer.name}.`,
          `${player.name} usó Espía sobre ${targetPlayer.name}.`,
          player.id,
        );
        return {
          effectFor: player.id,
          effectResult: {
            kind: 'spy',
            targetPlayerId: targetPlayer.id,
            diceCards: [...targetPlayer.diceCards],
            effectCards: [...targetPlayer.effectCards],
          },
        };
      }
      case 'steal': {
        if (!targetPlayer) break;
        const stolen = this.stealRandomCard(player, targetPlayer);
        this.addLog(
          'effect',
          `${player.name} stole a card from ${targetPlayer.name}.`,
          `${player.name} robó una carta a ${targetPlayer.name}.`,
          player.id,
        );
        return {
          effectFor: player.id,
          effectResult: {
            kind: 'steal',
            targetPlayerId: targetPlayer.id,
            stolen,
          },
        };
      }
      case 'extra-dice': {
        const drawn: DiceCard[] = [];
        for (let count = 0; count < 2; count += 1) {
          const next = this.drawDiceFromDeck();
          if (!next) break;
          drawn.push(next);
        }
        player.diceCards.push(...drawn);
        this.addLog(
          'cards-drawn',
          `${player.name} drew ${drawn.length} extra dice cards.`,
          `${player.name} robó ${drawn.length} cartas de dados extra.`,
          player.id,
        );
        return {};
      }
      case 'instant-conquer':
      case 'conditional-conquer': {
        if (!targetCountry) break;
        const previousOwnerId = this.ownerOf(targetCountry.id);
        const previousOwnerName = this.playerName(previousOwnerId);
        this.assignOwner(targetCountry.id, player.id);
        player.conqueredThisRound += 1;
        this.addLog(
          'conquest',
          `${player.name} used ${definition.name.en} to take ${targetCountry.name.en} from ${previousOwnerName}.`,
          `${player.name} usó ${definition.name.es} para tomar ${targetCountry.name.es} de ${previousOwnerName}.`,
          player.id,
        );
        if (previousOwnerId) this.handleElimination(previousOwnerId, player.id);
        this.checkVictory(player.id);
        this.skipEliminatedCurrent();
        return {};
      }
    }

    return {};
  }
  private stealRandomCard(
    thief: GamePlayer,
    target: GamePlayer,
  ): { type: 'dice'; card: DiceCard } | { type: 'effect'; card: EffectCardInstance } {
    const diceCount = target.diceCards.length;
    const effectCount = target.effectCards.length;
    const stealDice = diceCount > 0 && (effectCount === 0 || this.rng() < diceCount / (diceCount + effectCount));

    if (stealDice) {
      const index = Math.floor(this.rng() * target.diceCards.length);
      const [card] = target.diceCards.splice(index, 1);
      thief.diceCards.push(card);
      return { type: 'dice', card };
    }

    const index = Math.floor(this.rng() * target.effectCards.length);
    const [card] = target.effectCards.splice(index, 1);
    thief.effectCards.push(card);
    return { type: 'effect', card };
  }

  endTurn(playerId: string): void {
    if (this.phase !== 'turn' || this.currentPlayerId !== playerId) {
      throw new Error('It is not your turn.');
    }
    const player = this.getPlayer(playerId);
    if (!player || player.eliminated) throw new Error('You are not in this game.');
    if (this.pendingAttack) throw new Error('Finish the current battle first.');

    const currentIndex = this.turnOrder.indexOf(playerId);
    if (currentIndex === -1) throw new Error('You are not in the turn order.');
    const next = this.turnOrder
      .slice(currentIndex + 1)
      .find((id) => !this.getPlayer(id)?.eliminated);

    if (next) {
      this.currentPlayerId = next;
      this.logTurnStarted();
      return;
    }

    this.endRoundDistribution();
  }

  /** Used by the server when a defender disconnects or takes too long. */
  autoDefend(playerId: string): void {
    if (!this.pendingAttack || this.pendingAttack.defenderId !== playerId) return;

    try {
      this.defend(playerId, { type: 'random' });
      return;
    } catch {
      // The central deck can be empty when every card is in a player's hand.
    }

    const defender = this.getPlayer(playerId);
    if (!defender) return;

    const lowest = [...defender.diceCards].sort(
      (left, right) => left[0] + left[1] + left[2] - (right[0] + right[1] + right[2]),
    )[0];
    if (lowest) {
      this.defend(playerId, { type: 'own', card: lowest });
      return;
    }

    const block = defender.effectCards.find((card) => card.kind === 'block-attack');
    if (block) {
      this.defend(playerId, { type: 'block', cardId: block.id });
      return;
    }

    // Absolute last resort: the defender keeps the country but the attack ends.
    const attack = this.pendingAttack;
    this.usedDice.push([...attack.attackCard]);
    this.lastAttack = {
      attackerId: attack.attackerId,
      defenderId: attack.defenderId,
      fromCountryId: attack.fromCountryId,
      toCountryId: attack.toCountryId,
      attackCard: attack.attackCard,
      attackerWinsSlots: 0,
      defenderWinsSlots: 3,
      conquered: false,
      blocked: false,
    };
    this.pendingAttack = undefined;
    this.phase = 'turn';
    this.addLog(
      'defense',
      `${this.playerName(playerId)} had no cards to defend and kept the country.`,
      `${this.playerName(playerId)} no tenía cartas para defenderse y conservó el país.`,
      playerId,
    );
  }

  passPregame(playerId: string): void {
    if (this.phase !== 'pregame') throw new Error('The pre-game phase is over.');
    if (this.pregameQueue[0] !== playerId) throw new Error('Wait for your pre-game turn.');
    const player = this.getPlayer(playerId);
    if (!player || player.eliminated) throw new Error('You are not in this game.');
    this.pregameQueue.shift();
    if (this.pregameQueue.length === 0) {
      this.currentPlayerId = this.turnOrder.find((id) => !this.getPlayer(id)?.eliminated);
      this.phase = 'turn';
      this.logTurnStarted();
      this.checkVictory();
    } else {
      this.currentPlayerId = this.pregameQueue[0];
    }
  }

  private endRoundDistribution(): void {
    this.addLog(
      'round-ended',
      `Round ${this.round} ended.`,
      `Terminó la ronda ${this.round}.`,
    );

    for (const player of this.getActivePlayers()) {
      const diceGain = Math.floor(player.countries.length / 2);
      const continentEffects = this.map.continents
        .filter((continent) => this.controlsContinent(player.id, continent.id))
        .reduce(
          (total, continent) => total + this.continentSpecialReward(continent.countries.length),
          0,
        );
      const effectGain =
        (player.conqueredThisRound > 0 ? this.config.effectCardsForConquest : 0) + continentEffects;

      const dice: DiceCard[] = [];
      for (let count = 0; count < diceGain; count += 1) {
        const card = this.drawDiceFromDeck();
        if (!card) break;
        dice.push(card);
      }
      player.diceCards.push(...dice);

      const effects: EffectCardInstance[] = [];
      for (let count = 0; count < effectGain; count += 1) {
        const card = this.drawEffectFromDeck();
        if (!card) break;
        effects.push(card);
      }
      player.effectCards.push(...effects);

      if (dice.length > 0 || effects.length > 0) {
        this.addLog(
          'cards-drawn',
          `${player.name} drew ${dice.length} dice card(s) and ${effects.length} special card(s).`,
          `${player.name} robó ${dice.length} carta(s) de dados y ${effects.length} carta(s) especial(es).`,
          player.id,
        );
      }
    }

    const overLimit = this.getActivePlayers().filter(
      (player) => this.totalCards(player) > this.config.handLimit,
    );
    if (overLimit.length > 0) {
      this.pendingDiscard = new Set(overLimit.map((player) => player.id));
      this.phase = 'discard';
      this.addLog(
        'discard',
        `Discard down to ${this.config.handLimit} cards: ${overLimit
          .map((player) => player.name)
          .join(', ')}.`,
        `Descartá hasta ${this.config.handLimit} cartas: ${overLimit
          .map((player) => player.name)
          .join(', ')}.`,
      );
      return;
    }

    this.finishRound();
  }

  private finishRound(): void {
    if (this.winnerId) return;

    for (const player of this.players) player.conqueredThisRound = 0;

    // Rotate the original round starter first, then drop eliminated seats. If
    // the starter was eliminated mid-round, filtering first would wrongly skip
    // the next active player in the rotation.
    const first = this.turnOrder.shift();
    if (first) this.turnOrder.push(first);
    this.turnOrder = this.turnOrder.filter((id) => !this.getPlayer(id)?.eliminated);
    if (this.turnOrder.length === 0) return;

    this.round += 1;
    this.currentPlayerId = this.turnOrder[0];
    this.phase = 'turn';
    this.pendingDiscard.clear();
    this.logTurnStarted();
  }

  discard(playerId: string, dice: DiceCard[], effects: string[]): void {
    if (this.phase !== 'discard' || !this.pendingDiscard.has(playerId)) {
      throw new Error('You do not need to discard right now.');
    }
    const player = this.getPlayer(playerId);
    if (!player) throw new Error('You are not in this game.');
    if (
      !Array.isArray(dice) ||
      !Array.isArray(effects) ||
      dice.length > 56 ||
      effects.length > 18
    ) {
      throw new Error('Invalid discard selection.');
    }

    const uniqueDice = new Map<string, DiceCard>();
    for (const card of dice) {
      if (!isValidDiceCard(card)) throw new Error('That dice card is not valid.');
      const key = card.join('');
      if (uniqueDice.has(key)) continue;
      if (!player.diceCards.some((owned) => sameDiceCard(owned, card))) {
        throw new Error('You do not have one of those dice cards.');
      }
      uniqueDice.set(key, card);
    }

    const uniqueEffects = new Set<string>();
    for (const cardId of effects) {
      if (typeof cardId !== 'string') throw new Error('That special card is not valid.');
      uniqueEffects.add(cardId);
    }
    for (const cardId of uniqueEffects) {
      if (!player.effectCards.some((card) => card.id === cardId)) {
        throw new Error('You do not have one of those special cards.');
      }
    }

    const remaining =
      this.totalCards(player) - uniqueDice.size - uniqueEffects.size - this.config.handLimit;
    if (remaining > 0) {
      throw new Error(`You still need to discard ${remaining} card(s).`);
    }

    for (const card of uniqueDice.values()) {
      this.removeDiceCard(player, card);
      this.usedDice.push([...card]);
    }

    for (const cardId of uniqueEffects) {
      const removed = this.removeEffectCard(player, cardId);
      if (removed) this.usedEffects.push(removed);
    }

    this.pendingDiscard.delete(playerId);
    this.addLog(
      'discard',
      `${player.name} discarded down to ${this.config.handLimit} cards.`,
      `${player.name} descartó hasta ${this.config.handLimit} cartas.`,
      player.id,
    );

    if (this.pendingDiscard.size === 0) this.finishRound();
  }

  autoDiscard(playerId: string): void {
    if (!this.pendingDiscard.has(playerId)) return;
    const player = this.getPlayer(playerId);
    if (!player) return;

    while (this.totalCards(player) > this.config.handLimit) {
      if (player.diceCards.length > 0) {
        const sorted = [...player.diceCards].sort(
          (left, right) =>
            left[0] + left[1] + left[2] - (right[0] + right[1] + right[2]),
        );
        const card = sorted[0];
        this.removeDiceCard(player, card);
        this.usedDice.push([...card]);
      } else if (player.effectCards.length > 0) {
        const card = player.effectCards[player.effectCards.length - 1];
        this.removeEffectCard(player, card.id);
        this.usedEffects.push(card);
      } else {
        break;
      }
    }

    this.pendingDiscard.delete(playerId);
    this.addLog(
      'discard',
      `${player.name} automatically discarded down to ${this.config.handLimit} cards.`,
      `${player.name} descartó automáticamente hasta ${this.config.handLimit} cartas.`,
      player.id,
    );
    if (this.pendingDiscard.size === 0) this.finishRound();
  }

  private handleElimination(playerId: string, byPlayerId: string): void {
    const player = this.getPlayer(playerId);
    if (!player || player.eliminated) return;
    if (player.countries.length > 0) return;

    player.eliminated = true;
    this.eliminatedBy.set(player.id, byPlayerId);
    this.usedDice.push(...player.diceCards);
    this.usedEffects.push(...player.effectCards);
    player.diceCards = [];
    player.effectCards = [];

    this.addLog(
      'eliminated',
      `${player.name} was eliminated by ${this.playerName(byPlayerId)}.`,
      `${player.name} fue eliminado por ${this.playerName(byPlayerId)}.`,
      player.id,
    );

    for (const other of this.players) {
      if (other.id === player.id || other.id === byPlayerId) continue;
      if (this.objectiveTargetsPlayer(other.objective, player.id)) {
        other.objective = buildCommonObjective(
          this.map,
          this.players.map((item) => ({ id: item.id, name: item.name, color: item.color })),
        );
      }
    }

    if (this.phase === 'pregame') {
      const wasCurrent = this.pregameQueue[0] === player.id;
      this.pregameQueue = this.pregameQueue.filter((id) => id !== player.id);
      if (this.pregameQueue.length === 0) {
        this.currentPlayerId = this.turnOrder.find((id) => !this.getPlayer(id)?.eliminated);
        this.phase = 'turn';
        this.logTurnStarted();
      } else if (wasCurrent) {
        this.currentPlayerId = this.pregameQueue[0];
      }
    }
  }

  private skipEliminatedCurrent(): void {
    if (this.phase === 'ended' || this.phase === 'lobby' || this.phase === 'pregame') return;
    if (!this.currentPlayerId) return;
    if (!this.getPlayer(this.currentPlayerId)?.eliminated) return;

    const currentIndex = this.turnOrder.indexOf(this.currentPlayerId);
    const next = this.turnOrder
      .slice(currentIndex + 1)
      .find((id) => !this.getPlayer(id)?.eliminated);

    if (next) {
      this.currentPlayerId = next;
      this.logTurnStarted();
    } else {
      this.endRoundDistribution();
    }
  }

  checkVictory(actorId?: string): GamePlayer | null {
    if (this.phase === 'ended') return this.winnerId ? this.getPlayer(this.winnerId) ?? null : null;

    const active = this.getActivePlayers();
    if (active.length === 1) {
      this.endGame(active[0]);
      return active[0];
    }

    const order = [...active].sort((left, right) => {
      if (left.id === actorId) return -1;
      if (right.id === actorId) return 1;
      return 0;
    });

    for (const player of order) {
      if (this.objectiveMet(player)) {
        this.endGame(player);
        return player;
      }
    }
    return null;
  }

  private endGame(winner: GamePlayer): void {
    this.winnerId = winner.id;
    this.phase = 'ended';
    this.pendingAttack = undefined;
    this.pendingDiscard.clear();
    this.pregameQueue = [];
    this.currentPlayerId = winner.id;
    this.revealedObjectives = Object.fromEntries(
      this.players.map((player) => [player.id, player.objective]),
    );
    this.addLog(
      'game-ended',
      `${winner.name} won the game!`,
      `¡${winner.name} ganó la partida!`,
      winner.id,
    );
  }

  private objectiveMet(player: GamePlayer): boolean {
    if (player.eliminated) return false;
    return player.objective.conditions.every((condition) => {
      switch (condition.type) {
        case 'any':
          return player.countries.length >= condition.count;
        case 'countries': {
          const count = player.countries.filter(
            (countryId) => this.countryById.get(countryId)?.continentId === condition.continentId,
          ).length;
          return count >= condition.count;
        }
        case 'cluster':
          return this.largestOwnedCluster(player.id) >= condition.count;
        case 'destroy':
          return this.getPlayer(condition.targetPlayerId)?.eliminated === true;
      }
    });
  }

  private largestOwnedCluster(playerId: string): number {
    const owned = new Set(
      this.players.find((player) => player.id === playerId)?.countries ?? [],
    );
    const visited = new Set<string>();
    let largest = 0;

    for (const start of owned) {
      if (visited.has(start)) continue;
      let size = 0;
      const queue = [start];
      while (queue.length > 0) {
        const current = queue.shift()!;
        if (visited.has(current)) continue;
        visited.add(current);
        size += 1;
        const country = this.countryById.get(current);
        for (const neighbor of country?.neighbors ?? []) {
          if (owned.has(neighbor) && !visited.has(neighbor)) queue.push(neighbor);
        }
      }
      largest = Math.max(largest, size);
    }
    return largest;
  }

  private controlsContinent(playerId: string, continentId: string): boolean {
    const continent = this.continentById.get(continentId);
    if (!continent) return false;
    return continent.countries.every((countryId) => this.ownerOf(countryId) === playerId);
  }

  private continentSpecialReward(countryCount: number): number {
    const every = this.config.continentSpecialEvery;
    if (every <= 0) return 0;
    return Math.max(1, Math.floor(countryCount / every));
  }

  getStateFor(playerId: string | undefined): ClientGameState {
    const player = playerId ? this.getPlayer(playerId) : undefined;

    const self: SelfPlayer | null = player
      ? {
          id: player.id,
          name: player.name,
          color: player.color,
          isHost: player.isHost,
          eliminated: player.eliminated,
          objective: player.objective,
          diceCards: [...player.diceCards],
          effectCards: [...player.effectCards],
          countries: [...player.countries],
        }
      : null;

    const publicPlayers: PublicPlayer[] = this.players.map((item) => ({
      id: item.id,
      name: item.name,
      color: item.color,
      connected: item.connected,
      eliminated: item.eliminated,
      countryCount: item.countries.length,
      diceCount: item.diceCards.length,
      effectCount: item.effectCards.length,
      isHost: item.isHost,
      isCurrent: item.id === this.currentPlayerId,
      conqueredThisRound: item.conqueredThisRound,
    }));

    const excessByPlayer: Record<string, number> = {};
    for (const id of this.pendingDiscard) {
      const waiting = this.getPlayer(id);
      if (waiting) excessByPlayer[id] = Math.max(0, this.totalCards(waiting) - this.config.handLimit);
    }

    return {
      code: this.code,
      phase: this.phase,
      round: this.round,
      config: this.config,
      mapMode: this.config.mapMode,
      you: self,
      players: publicPlayers,
      countries: this.map.countries,
      continents: this.map.continents,
      owners: Object.fromEntries(this.ownerByCountry),
      turnOrder: [...this.turnOrder],
      currentPlayerId: this.currentPlayerId,
      pregamePlayerIds: this.phase === 'pregame' ? [...this.pregameQueue] : undefined,
      pendingAttack: this.pendingAttack
        ? {
            attackerId: this.pendingAttack.attackerId,
            defenderId: this.pendingAttack.defenderId,
            fromCountryId: this.pendingAttack.fromCountryId,
            toCountryId: this.pendingAttack.toCountryId,
            status: this.pendingAttack.status,
          }
        : undefined,
      pendingDiscard:
        this.pendingDiscard.size > 0
          ? { playerIds: [...this.pendingDiscard], excessByPlayer }
          : undefined,
      lastAttack: this.lastAttack,
      winnerId: this.winnerId,
      revealedObjectives:
        this.phase === 'ended' ? this.revealedObjectives : undefined,
      log: this.log.slice(-80),
    };
  }
}
