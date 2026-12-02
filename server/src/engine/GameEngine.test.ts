import { describe, expect, it } from 'vitest';
import type { GameConfig } from '@teg/shared';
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
});

describe('expanded special cards', () => {
  it('adds Rally to the attack values for the rest of the turn', () => {
    const engine = startEngine(2, { handLimit: 30 });
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    attacker.effectCards = [{ id: 'rally', kind: 'rally' }];
    engine.playEffect(attacker.id, 'rally');
    attacker.diceCards = [[2, 2, 2]];
    defender.diceCards = [[2, 2, 2]];

    engine.attack(attacker.id, fromCountryId, toCountryId, [2, 2, 2]);
    engine.defend(defender.id, { type: 'own', card: [2, 2, 2] });

    expect(engine.lastAttack?.attackEffectiveCard).toEqual([3, 3, 3]);
    expect(engine.lastAttack?.conquered).toBe(true);
    engine.endTurn(attacker.id);
    expect(engine.modifiers.filter((modifier) => modifier.label.en === 'Rally')).toHaveLength(0);
  });

  it('adds Fortify to a country defence', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    defender.effectCards = [{ id: 'fortify', kind: 'fortify' }];
    engine.playEffect(defender.id, 'fortify', toCountryId);
    attacker.diceCards = [[2, 2, 2]];
    defender.diceCards = [[2, 2, 2]];

    engine.attack(attacker.id, fromCountryId, toCountryId, [2, 2, 2]);
    engine.defend(defender.id, { type: 'own', card: [2, 2, 2] });

    expect(engine.lastAttack?.defenseEffectiveCard).toEqual([3, 3, 3]);
    expect(engine.lastAttack?.conquered).toBe(false);
    expect(defender.countries).toContain(toCountryId);
  });

  it('subtracts Sabotage Country from a country defence', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    attacker.effectCards = [{ id: 'sabotage-country', kind: 'sabotage-country' }];
    engine.playEffect(attacker.id, 'sabotage-country', toCountryId);
    attacker.diceCards = [[3, 3, 3]];
    defender.diceCards = [[3, 3, 3]];

    engine.attack(attacker.id, fromCountryId, toCountryId, [3, 3, 3]);
    engine.defend(defender.id, { type: 'own', card: [3, 3, 3] });

    expect(engine.lastAttack?.defenseEffectiveCard).toEqual([2, 2, 2]);
    expect(engine.lastAttack?.conquered).toBe(true);
    expect(
      engine.modifiers.some(
        (modifier) => modifier.targetType === 'country' && modifier.targetId === toCountryId,
      ),
    ).toBe(false);
  });

  it('applies Weaken Player to both sides of a battle', () => {
    const engine = startEngine(2);
    const attacker = engine.getPlayer(engine.currentPlayerId!)!;
    const defender = engine.players.find((player) => player.id !== attacker.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, attacker.id);

    attacker.effectCards = [{ id: 'weaken', kind: 'weaken-player' }];
    engine.playEffect(attacker.id, 'weaken', defender.id);
    attacker.diceCards = [[3, 3, 3]];
    defender.diceCards = [[3, 3, 3]];

    engine.attack(attacker.id, fromCountryId, toCountryId, [3, 3, 3]);
    engine.defend(defender.id, { type: 'own', card: [3, 3, 3] });

    expect(engine.lastAttack?.defenseEffectiveCard).toEqual([2, 2, 2]);
    expect(engine.lastAttack?.conquered).toBe(true);
  });

  it('forces a random discard with Sabotage', () => {
    const engine = startEngine(2);
    const player = engine.getPlayer(engine.currentPlayerId!)!;
    const target = engine.players.find((item) => item.id !== player.id)!;
    target.diceCards = [[6, 6, 6], [5, 5, 5]];
    target.effectCards = [{ id: 'spy-target', kind: 'spy' }];
    player.effectCards = [{ id: 'sabotage', kind: 'sabotage' }];
    const before = target.diceCards.length + target.effectCards.length;

    const result = engine.playEffect(player.id, 'sabotage', target.id);

    expect(result.effectResult?.kind).toBe('sabotage');
    expect(result.effectResult?.discarded).toBeDefined();
    expect(target.diceCards.length + target.effectCards.length).toBe(before - 1);
  });

  it('recovers a random card from the discard pile with Salvage', () => {
    const engine = startEngine(2);
    const player = engine.getPlayer(engine.currentPlayerId!)!;
    engine.usedDice.push([6, 6, 6]);
    player.effectCards = [{ id: 'salvage', kind: 'salvage' }];
    const before = player.diceCards.length;

    const result = engine.playEffect(player.id, 'salvage');

    expect(result.effectResult?.kind).toBe('salvage');
    expect(result.effectResult?.recovered).toEqual({ type: 'dice', card: [6, 6, 6] });
    expect(player.diceCards.length).toBe(before + 1);
    expect(engine.usedDice).toHaveLength(0);
  });

  it('blocks attacks with a Truce and clears it at the end of the round', () => {
    const engine = startEngine(2, { handLimit: 30 });
    const current = engine.getPlayer(engine.currentPlayerId!)!;
    const other = engine.players.find((player) => player.id !== current.id)!;
    const { fromCountryId, toCountryId } = findBorder(engine, current.id);

    current.effectCards = [{ id: 'truce', kind: 'truce' }];
    engine.playEffect(current.id, 'truce');
    current.diceCards = [[6, 6, 6]];

    expect(engine.truceRound).toBe(1);
    expect(() => engine.attack(current.id, fromCountryId, toCountryId, [6, 6, 6])).toThrow(
      /truce/,
    );

    engine.endTurn(current.id);
    engine.endTurn(other.id);
    expect(engine.truceRound).toBeUndefined();
    expect(engine.round).toBe(2);
  });

  it('rejects Rally outside the owner turn', () => {
    const engine = startEngine(2);
    const current = engine.getPlayer(engine.currentPlayerId!)!;
    const other = engine.players.find((player) => player.id !== current.id)!;
    other.effectCards = [{ id: 'rally-other', kind: 'rally' }];

    expect(() => engine.playEffect(other.id, 'rally-other')).toThrow(/own turn/);
  });

  it('expires round modifiers when the round ends', () => {
    const engine = startEngine(2, { handLimit: 30 });
    const current = engine.getPlayer(engine.currentPlayerId!)!;
    const other = engine.players.find((player) => player.id !== current.id)!;
    const ownCountry = current.countries[0];

    current.effectCards = [{ id: 'fortify', kind: 'fortify' }];
    engine.playEffect(current.id, 'fortify', ownCountry);
    expect(engine.modifiers.length).toBeGreaterThan(0);

    engine.endTurn(current.id);
    engine.endTurn(other.id);

    expect(engine.modifiers).toHaveLength(0);
  });
});
