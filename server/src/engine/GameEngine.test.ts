import { describe, expect, it } from 'vitest';
import { normalizeConfig, type GameConfig } from '@teg/shared';
import { GameEngine } from './GameEngine.ts';

const startEngine = (playerCount = 3, config: Partial<GameConfig> = {}) => {
  const engine = new GameEngine(
    'TEST1',
    {
      mapMode: 'standard',
      startingDiceCards: 5,
      startingEffectCards: 0,
      handLimit: 15,
      eliminationObjective: false,
      ...config,
    },
    `engine-${playerCount}-${JSON.stringify(config)}`,
  );
  for (let index = 0; index < playerCount; index += 1) {
    engine.addPlayer(`Player ${index + 1}`, `token-${index}`, `socket-${index}`);
  }
  engine.startGame(engine.players[0].id);
  return engine;
};

const ownerMap = (engine: GameEngine): Map<string, string> => {
  const owners = new Map<string, string>();
  for (const player of engine.players) {
    for (const countryId of player.countries) owners.set(countryId, player.id);
  }
  return owners;
};

const findBorder = (engine: GameEngine, attackerId: string) => {
  const owners = ownerMap(engine);
  const attacker = engine.getPlayer(attackerId);
  if (!attacker) throw new Error('missing attacker');
  for (const fromCountryId of attacker.countries) {
    const country = engine.map.countries.find((item) => item.id === fromCountryId);
    const toCountryId = country?.neighbors.find((neighborId) => {
      const owner = owners.get(neighborId);
      return owner !== undefined && owner !== attackerId;
    });
    if (toCountryId) return { fromCountryId, toCountryId };
  }
  throw new Error('no border found');
};

describe('game setup', () => {
  it('deals all countries, objectives and starting cards', () => {
    const engine = startEngine(3);
    const totalCountries = engine.players.reduce(
      (total, player) => total + player.countries.length,
      0,
    );
    expect(totalCountries).toBe(50);
    expect(engine.players.every((player) => player.diceCards.length === 5)).toBe(true);
    expect(engine.players.every((player) => player.objective.conditions.length > 0)).toBe(true);
    expect(engine.phase).toBe('turn');
    expect(engine.round).toBe(1);
    expect(engine.turnOrder).toHaveLength(3);

    for (const player of engine.players) {
      if (player.objective.kind === 'destroy') {
        const target = player.objective.conditions.find(
          (condition) => condition.type === 'destroy',
        );
        expect(target?.type === 'destroy' ? target.targetPlayerId : undefined).not.toBe(player.id);
      }
    }
  });

  it('keeps player tokens out of the public state', () => {
    const engine = startEngine(2);
    const state = engine.getStateFor(engine.players[0].id);
    expect(state.you?.name).toBe('Player 1');
    expect(JSON.stringify(state)).not.toContain('token-0');
    expect(JSON.stringify(state)).not.toContain('socket-0');
  });

  it('never starts with an already completed objective', () => {
    for (let count = 2; count <= 6; count += 1) {
      const engine = startEngine(count);
      expect(engine.checkVictory(), `${count} players`).toBeNull();
      expect(engine.phase, `${count} players`).toBe('turn');
    }
  });
});

describe('combat', () => {
  it('resolves a battle and flips ownership when the attacker wins', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    attacker.diceCards = [[6, 6, 6]];
    defender.diceCards = [[1, 1, 1]];
    engine.attack(attacker.id, fromCountryId, toCountryId, [6, 6, 6]);

    expect(engine.phase).toBe('defense');
    expect(engine.pendingAttack?.toCountryId).toBe(toCountryId);

    engine.defend(defender.id, { type: 'own', card: [1, 1, 1] });

    expect(engine.phase).toBe('turn');
    expect(engine.lastAttack).toMatchObject({
      attackerWinsSlots: 3,
      defenderWinsSlots: 0,
      conquered: true,
      blocked: false,
    });
    expect(attacker.countries).toContain(toCountryId);
    expect(defender.countries).not.toContain(toCountryId);
    expect(attacker.diceCards).toHaveLength(0);
    expect(defender.diceCards).toHaveLength(0);
    expect(engine.usedDice).toHaveLength(2);
  });

  it('hides the attack card until the defender commits', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    attacker.diceCards = [[6, 6, 6]];
    defender.diceCards = [[1, 1, 1]];
    engine.attack(attacker.id, fromCountryId, toCountryId, [6, 6, 6]);

    const defenderState = engine.getStateFor(defender.id);
    expect(defenderState.pendingAttack).toEqual({
      attackerId: attacker.id,
      defenderId: defender.id,
      fromCountryId,
      toCountryId,
      status: 'awaiting-defense',
    });
    expect(JSON.stringify(defenderState)).not.toContain('attackCard');

    engine.defend(defender.id, { type: 'own', card: [1, 1, 1] });
    expect(engine.getStateFor(defender.id).lastAttack?.attackCard).toEqual([6, 6, 6]);
  });

  it('lets the defender win ties and keep the country', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    attacker.diceCards = [[3, 3, 3]];
    defender.diceCards = [[3, 3, 3]];
    engine.attack(attacker.id, fromCountryId, toCountryId, [3, 3, 3]);
    engine.defend(defender.id, { type: 'own', card: [3, 3, 3] });

    expect(engine.lastAttack).toMatchObject({
      attackerWinsSlots: 0,
      defenderWinsSlots: 3,
      conquered: false,
    });
    expect(defender.countries).toContain(toCountryId);
  });

  it('draws a random defence card from the deck', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);
    const deckBefore = engine.centralDeck.length;

    attacker.diceCards = [[6, 6, 6]];
    defender.diceCards = [];
    engine.attack(attacker.id, fromCountryId, toCountryId, [6, 6, 6]);
    engine.defend(defender.id, { type: 'random' });

    expect(engine.lastAttack?.defenseSource).toBe('random');
    expect(engine.usedDice).toHaveLength(2);
    expect(engine.centralDeck.length).toBe(deckBefore - 1);
  });

  it('cancels an attack with Block Attack and still consumes the attacker card', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    attacker.diceCards = [[6, 6, 6]];
    defender.effectCards = [{ id: 'block-test', kind: 'block-attack' }];
    engine.attack(attacker.id, fromCountryId, toCountryId, [6, 6, 6]);
    engine.defend(defender.id, { type: 'block', cardId: 'block-test' });

    expect(engine.lastAttack).toMatchObject({ blocked: true, conquered: false });
    expect(defender.countries).toContain(toCountryId);
    expect(attacker.diceCards).toHaveLength(0);
    expect(defender.effectCards).toHaveLength(0);
    expect(engine.usedEffects.map((card) => card.kind)).toContain('block-attack');
    expect(engine.usedDice).toEqual([[6, 6, 6]]);
  });

  it('does not let a random defence recycle the card just played in the same battle', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    engine.centralDeck = [];
    engine.usedDice = [];
    attacker.diceCards = [[6, 6, 6]];
    defender.diceCards = [[1, 1, 1]];
    engine.attack(attacker.id, fromCountryId, toCountryId, [6, 6, 6]);

    expect(engine.usedDice).toHaveLength(0);
    expect(() => engine.defend(defender.id, { type: 'random' })).toThrow(/no dice cards/i);
    expect(engine.phase).toBe('defense');
    expect(engine.pendingAttack).toBeDefined();
    expect(defender.diceCards).toHaveLength(1);

    engine.defend(defender.id, { type: 'own', card: [1, 1, 1] });
    expect(engine.phase).toBe('turn');
    expect(engine.usedDice).toHaveLength(2);
    expect(engine.usedDice).toContainEqual([6, 6, 6]);
    expect(engine.usedDice).toContainEqual([1, 1, 1]);
  });

  it('resolves a cardless defence as a last resort without discarding the attack card twice', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    engine.centralDeck = [];
    engine.usedDice = [];
    attacker.diceCards = [[6, 6, 6]];
    defender.diceCards = [];
    defender.effectCards = [];
    engine.attack(attacker.id, fromCountryId, toCountryId, [6, 6, 6]);
    engine.autoDefend(defender.id);

    expect(engine.phase).toBe('turn');
    expect(engine.pendingAttack).toBeUndefined();
    expect(defender.countries).toContain(toCountryId);
    expect(engine.lastAttack).toMatchObject({ conquered: false, blocked: false });
    expect(engine.usedDice).toEqual([[6, 6, 6]]);
  });

  it('rejects malformed defence choices without changing the pending battle', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    attacker.diceCards = [[6, 6, 6]];
    engine.attack(attacker.id, fromCountryId, toCountryId, [6, 6, 6]);
    expect(() =>
      engine.defend(defender.id, undefined as unknown as { type: 'random' }),
    ).toThrow(/defend/i);
    expect(engine.phase).toBe('defense');
    expect(engine.pendingAttack?.toCountryId).toBe(toCountryId);
  });

  it('rejects illegal attacks', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);
    const nonNeighbor = engine.map.countries.find(
      (country) => country.id !== toCountryId && !country.neighbors.includes(fromCountryId),
    )!;

    attacker.diceCards = [[6, 6, 6]];
    expect(() => engine.attack(attacker.id, fromCountryId, nonNeighbor.id, [6, 6, 6])).toThrow(
      /border/,
    );
    expect(() => engine.attack(defender.id, fromCountryId, toCountryId, [1, 1, 1])).toThrow(
      /turn/,
    );
  });
});

describe('turn order and rounds', () => {
  it('rotates the starting player one seat after each round', () => {
    const engine = startEngine(3);
    const order = [...engine.turnOrder];

    engine.endTurn(order[0]);
    expect(engine.currentPlayerId).toBe(order[1]);
    engine.endTurn(order[1]);
    expect(engine.currentPlayerId).toBe(order[2]);
    engine.endTurn(order[2]);

    expect(engine.round).toBe(2);
    expect(engine.turnOrder).toEqual([order[1], order[2], order[0]]);
    expect(engine.currentPlayerId).toBe(order[1]);
  });

  it('rotates from the original starter even if the starter was eliminated mid-round', () => {
    const engine = startEngine(3, { handLimit: 30, startingDiceCards: 0 });
    const [first, second, third] = engine.turnOrder;
    const firstPlayer = engine.getPlayer(first)!;

    // Eliminate the original round starter during their own turn.
    for (const countryId of firstPlayer.countries) {
      (engine as unknown as {
        assignOwner: (country: string, playerId: string) => void;
      }).assignOwner(countryId, second);
    }
    (engine as unknown as {
      handleElimination: (playerId: string, byPlayerId: string) => void;
    }).handleElimination(first, second);
    (engine as unknown as { skipEliminatedCurrent: () => void }).skipEliminatedCurrent();
    expect(engine.currentPlayerId).toBe(second);

    engine.endTurn(second);
    engine.endTurn(third);

    expect(engine.round).toBe(2);
    expect(engine.turnOrder).toEqual([second, third]);
    expect(engine.currentPlayerId).toBe(second);
  });

  it('deals end-of-round cards and asks players to discard when over the limit', () => {
    const engine = startEngine(2, { handLimit: 5 });
    const first = engine.getPlayer(engine.currentPlayerId!)!;
    const second = engine.players.find((player) => player.id !== first.id)!;

    engine.endTurn(first.id);
    engine.endTurn(second.id);

    expect(engine.phase).toBe('discard');
    expect(engine.pendingDiscard.size).toBe(2);
    expect(first.diceCards.length).toBeGreaterThan(5);

    const handBefore = first.diceCards.length;
    expect(() => engine.discard(first.id, [], [])).toThrow(/still need/);
    expect(first.diceCards.length).toBe(handBefore);

    const firstDiscard = first.diceCards.slice(0, first.diceCards.length - 5);
    engine.discard(first.id, firstDiscard, []);
    expect(first.diceCards).toHaveLength(5);
    expect(engine.phase).toBe('discard');

    const secondDiscard = second.diceCards.slice(0, second.diceCards.length - 5);
    engine.discard(second.id, secondDiscard, []);
    expect(second.diceCards).toHaveLength(5);
    expect(engine.phase).toBe('turn');
    expect(engine.round).toBe(2);
  });

  it('scales continent special cards by continent size', () => {
    const engine = startEngine(2, {
      handLimit: 30,
      startingDiceCards: 0,
      startingEffectCards: 0,
      effectCardsForConquest: 0,
      continentSpecialEvery: 5,
      eliminationObjective: false,
    });
    const first = engine.getPlayer(engine.currentPlayerId!)!;
    const second = engine.players.find((player) => player.id !== first.id)!;
    const assign = (engine as unknown as {
      assignOwner: (country: string, playerId: string) => void;
    }).assignOwner.bind(engine);

    for (const continent of engine.map.continents) {
      continent.countries.forEach((countryId, index) => {
        assign(
          countryId,
          continent.id === 'asia' ? first.id : index % 2 === 0 ? first.id : second.id,
        );
      });
    }

    engine.endTurn(first.id);
    engine.endTurn(second.id);

    expect(engine.phase).toBe('turn');
    expect(engine.round).toBe(2);
    expect(first.effectCards).toHaveLength(3);
    expect(second.effectCards).toHaveLength(0);
  });
});

describe('effect cards', () => {
  it('draws extra dice', () => {
    const engine = startEngine(2);
    const player = engine.players[0];
    player.effectCards = [{ id: 'extra', kind: 'extra-dice' }];
    const before = player.diceCards.length;
    engine.playEffect(player.id, 'extra');
    expect(player.diceCards.length).toBe(before + 2);
    expect(player.effectCards).toHaveLength(0);
  });

  it('reveals the target hand privately with Spy', () => {
    const engine = startEngine(2);
    const player = engine.players[0];
    const target = engine.players[1];
    player.effectCards = [{ id: 'spy', kind: 'spy' }];
    const result = engine.playEffect(player.id, 'spy', target.id);
    expect(result.effectFor).toBe(player.id);
    expect(result.effectResult?.kind).toBe('spy');
    expect(result.effectResult?.diceCards).toEqual(target.diceCards);
  });

  it('steals a card from another player', () => {
    const engine = startEngine(2);
    const thief = engine.players[0];
    const target = engine.players[1];
    thief.effectCards = [{ id: 'steal', kind: 'steal' }];
    const targetCards = target.diceCards.length + target.effectCards.length;
    const thiefCards = thief.diceCards.length + thief.effectCards.length - 1;

    const result = engine.playEffect(thief.id, 'steal', target.id);

    expect(result.effectResult?.stolen).toBeDefined();
    expect(target.diceCards.length + target.effectCards.length).toBe(targetCards - 1);
    expect(thief.diceCards.length + thief.effectCards.length).toBe(thiefCards + 1);
  });

  it('conquers a neighbouring country with Instant Conquest', () => {
    const engine = startEngine(2);
    const player = engine.players.find((item) => item.id === engine.currentPlayerId)!;
    const { toCountryId } = findBorder(engine, player.id);
    const owner = ownerMap(engine).get(toCountryId);
    player.effectCards = [{ id: 'conquer', kind: 'instant-conquer' }];

    engine.playEffect(player.id, 'conquer', toCountryId);

    expect(player.countries).toContain(toCountryId);
    expect(ownerMap(engine).get(toCountryId)).toBe(player.id);
    expect(owner).not.toBe(player.id);
    expect(player.conqueredThisRound).toBe(1);
  });

  it('rejects Block Attack outside the defence prompt', () => {
    const engine = startEngine(2);
    const player = engine.players[0];
    player.effectCards = [{ id: 'block', kind: 'block-attack' }];
    expect(() => engine.playEffect(player.id, 'block')).toThrow(/defence prompt/);
  });

  it('lets Conditional Conquest take the last country of an otherwise controlled continent', () => {
    const engine = startEngine(2);
    const player = engine.getPlayer(engine.currentPlayerId!)!;
    const owners = ownerMap(engine);
    const continent = engine.map.continents.find((item) => item.countries.length >= 4)!;
    const targetId = continent.countries.find((id) => owners.get(id) !== player.id)!;
    for (const countryId of continent.countries) {
      if (countryId !== targetId) {
        (engine as unknown as {
          assignOwner: (country: string, playerId: string) => void;
        }).assignOwner(countryId, player.id);
      }
    }
    player.objective = { ...player.objective, conditions: [{ type: 'any', count: 999 }] };
    player.effectCards = [{ id: 'conditional', kind: 'conditional-conquer' }];

    engine.playEffect(player.id, 'conditional', targetId);
    expect(ownerMap(engine).get(targetId)).toBe(player.id);
  });

  it('rejects Conditional Conquest before every other country in the continent is owned', () => {
    const engine = startEngine(2);
    const player = engine.getPlayer(engine.currentPlayerId!)!;
    const owners = ownerMap(engine);
    const continent = engine.map.continents.find((item) => item.countries.length >= 4)!;
    const targetId = continent.countries.find((id) => owners.get(id) !== player.id)!;
    const stillMissing = continent.countries.find(
      (id) => id !== targetId && owners.get(id) !== player.id,
    )!;
    for (const countryId of continent.countries) {
      if (countryId !== targetId && countryId !== stillMissing) {
        (engine as unknown as {
          assignOwner: (country: string, playerId: string) => void;
        }).assignOwner(countryId, player.id);
      }
    }
    player.effectCards = [{ id: 'conditional', kind: 'conditional-conquer' }];

    expect(() => engine.playEffect(player.id, 'conditional', targetId)).toThrow(
      /every other country/i,
    );
    expect(player.effectCards).toHaveLength(1);
    expect(ownerMap(engine).get(targetId)).not.toBe(player.id);
  });
});

describe('victory and elimination', () => {
  it('ends the game as soon as an objective is met', () => {
    const engine = startEngine(2);
    const player = engine.getPlayer(engine.currentPlayerId!)!;
    player.objective = {
      ...player.objective,
      conditions: [{ type: 'any', count: 1 }],
    };
    const winner = engine.checkVictory(player.id);
    expect(winner?.id).toBe(player.id);
    expect(engine.phase).toBe('ended');
    expect(engine.revealedObjectives[player.id]).toBeDefined();
  });

  it('never starts with a completed objective or a self-targeted elimination objective', () => {
    for (let count = 2; count <= 6; count += 1) {
      for (let seed = 0; seed < 8; seed += 1) {
        const engine = new GameEngine(
          'RANDOM',
          {
            mapMode: 'random',
            randomSeed: `map-${count}-${seed}`,
            startingDiceCards: 5,
            startingEffectCards: 0,
            handLimit: 15,
            eliminationObjective: true,
          },
          `game-${count}-${seed}`,
        );
        for (let index = 0; index < count; index += 1) {
          engine.addPlayer(`Player ${index + 1}`, `token-${index}`, `socket-${index}`);
        }
        engine.startGame(engine.players[0].id);

        expect(engine.checkVictory(), `${count} players / seed ${seed}`).toBeNull();
        expect(engine.phase, `${count} players / seed ${seed}`).toBe('turn');
        for (const player of engine.players) {
          if (player.objective.kind !== 'destroy') continue;
          const target = player.objective.conditions.find(
            (condition) => condition.type === 'destroy',
          );
          expect(target?.type === 'destroy' ? target.targetPlayerId : undefined).not.toBe(
            player.id,
          );
        }
      }
    }
  });

  it('uses the public map seed for the map only, not for gameplay randomness', () => {
    const config: Partial<GameConfig> = {
      mapMode: 'random',
      randomSeed: 'public-map-seed',
      startingDiceCards: 5,
      startingEffectCards: 0,
      handLimit: 15,
      eliminationObjective: false,
    };
    const make = (gameSeed: string) => {
      const engine = new GameEngine('SEED', config, gameSeed);
      for (let index = 0; index < 3; index += 1) {
        engine.addPlayer(`Player ${index + 1}`, `token-${index}`, `socket-${index}`);
      }
      engine.startGame(engine.players[0].id);
      return engine;
    };
    const first = make('private-game-seed-one');
    const second = make('private-game-seed-two');

    expect(first.map).toEqual(second.map);
    expect(first.map.seed).toBe('public-map-seed');
    expect({
      deck: first.centralDeck,
      order: first.turnOrder,
      objectives: first.players.map((player) => player.objective.id),
    }).not.toEqual({
      deck: second.centralDeck,
      order: second.turnOrder,
      objectives: second.players.map((player) => player.objective.id),
    });
  });

  it('clamps starting hands so every player receives an equal deal', () => {
    expect(
      normalizeConfig({
        maxPlayers: 6,
        startingDiceCards: 56,
        startingEffectCards: 10,
      }),
    ).toMatchObject({ startingDiceCards: 9, startingEffectCards: 3 });
    expect(
      normalizeConfig({
        maxPlayers: 2,
        startingDiceCards: 56,
        startingEffectCards: 10,
      }),
    ).toMatchObject({ startingDiceCards: 28, startingEffectCards: 9 });

    const engine = startEngine(6, { startingDiceCards: 56, startingEffectCards: 10 });
    expect(new Set(engine.players.map((player) => player.diceCards.length)).size).toBe(1);
    expect(new Set(engine.players.map((player) => player.effectCards.length)).size).toBe(1);
    expect(engine.players[0].diceCards).toHaveLength(9);
    expect(engine.players[0].effectCards).toHaveLength(3);
  });

  it('eliminates a player who loses their last country', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;

    const lastCountry = defender.countries[0];
    for (const countryId of [...defender.countries].filter((id) => id !== lastCountry)) {
      (engine as unknown as { assignOwner: (country: string, player: string) => void }).assignOwner(
        countryId,
        attacker.id,
      );
    }

    const fromCountryId = engine.map.countries
      .find((country) => country.id === lastCountry)!
      .neighbors.find((neighborId) => ownerMap(engine).get(neighborId) === attacker.id)!;

    attacker.diceCards = [[6, 6, 6]];
    defender.diceCards = [[1, 1, 1]];
    engine.attack(attacker.id, fromCountryId, lastCountry, [6, 6, 6]);
    engine.defend(defender.id, { type: 'own', card: [1, 1, 1] });

    expect(defender.eliminated).toBe(true);
    expect(defender.countries).toHaveLength(0);
    expect(engine.phase).toBe('ended');
    expect(engine.winnerId).toBe(attacker.id);
  });

  it('starts a fresh rematch for the same connected players', () => {
    const engine = startEngine(2);
    const host = engine.players[0];
    const oldSeed = engine.seed;
    engine.phase = 'ended';
    engine.winnerId = engine.players[1].id;

    engine.rematch(host.id);

    expect(engine.phase).toBe('turn');
    expect(engine.round).toBe(1);
    expect(engine.winnerId).toBeUndefined();
    expect(engine.players).toHaveLength(2);
    expect(engine.players.map((player) => player.token)).toEqual(['token-0', 'token-1']);
    expect(engine.players.every((player) => !player.eliminated)).toBe(true);
    expect(engine.seed).not.toBe(oldSeed);
    expect(engine.players.every((player) => player.countries.length > 0)).toBe(true);
  });

  it('rejects a rematch from a non-host or before the game ends', () => {
    const engine = startEngine(2);
    expect(() => engine.rematch(engine.players[0].id)).toThrow(/not over/i);
    engine.phase = 'ended';
    expect(() => engine.rematch(engine.players[1].id)).toThrow(/host/i);
  });
});
