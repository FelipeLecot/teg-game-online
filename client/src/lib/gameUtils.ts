import type {
  ClientGameState,
  CountryDef,
  EffectCardKind,
  Modifier,
  Objective,
  ObjectiveCondition,
  PlayerColor,
  PublicPlayer,
} from '@teg/shared';

export const PLAYER_COLOR_HEX: Record<PlayerColor, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  purple: '#a855f7',
  orange: '#f97316',
};

export const colorHex = (color: PlayerColor | undefined): string =>
  color ? PLAYER_COLOR_HEX[color] : '#64748b';

export const playerById = (state: ClientGameState, id: string | undefined): PublicPlayer | undefined =>
  state.players.find((player) => player.id === id);

export const playerName = (state: ClientGameState, id: string | undefined): string =>
  playerById(state, id)?.name ?? '—';

export const countryById = (state: ClientGameState, id: string): CountryDef | undefined =>
  state.countries.find((country) => country.id === id);

export const continentById = (state: ClientGameState, id: string) =>
  state.continents.find((continent) => continent.id === id);

export const countriesOwnedIn = (state: ClientGameState, playerId: string, continentId: string) =>
  state.continents
    .find((continent) => continent.id === continentId)
    ?.countries.filter((countryId) => state.owners[countryId] === playerId) ?? [];

export const controlsContinent = (state: ClientGameState, playerId: string, continentId: string) => {
  const continent = continentById(state, continentId);
  if (!continent) return false;
  return continent.countries.every((countryId) => state.owners[countryId] === playerId);
};

export const controlledContinents = (state: ClientGameState, playerId: string) =>
  state.continents.filter((continent) => controlsContinent(state, playerId, continent.id));

export const largestCluster = (state: ClientGameState, playerId: string): number => {
  const owned = new Set(
    state.countries
      .filter((country) => state.owners[country.id] === playerId)
      .map((country) => country.id),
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
      const country = countryById(state, current);
      for (const neighbor of country?.neighbors ?? []) {
        if (owned.has(neighbor) && !visited.has(neighbor)) queue.push(neighbor);
      }
    }
    largest = Math.max(largest, size);
  }
  return largest;
};

export const validAttackTargets = (
  state: ClientGameState,
  playerId: string,
  originId: string | undefined,
): string[] => {
  if (!originId) return [];
  const origin = countryById(state, originId);
  if (!origin || state.owners[originId] !== playerId) return [];
  return origin.neighbors.filter((countryId) => {
    const owner = state.owners[countryId];
    return owner !== undefined && owner !== playerId;
  });
};

export const validOriginCountries = (state: ClientGameState, playerId: string): string[] =>
  state.countries
    .filter((country) => state.owners[country.id] === playerId)
    .filter((country) =>
      country.neighbors.some((neighborId) => state.owners[neighborId] !== playerId),
    )
    .map((country) => country.id);

export const validEffectCountries = (
  state: ClientGameState,
  playerId: string,
  kind: EffectCardKind,
): string[] => {
  if (kind === 'instant-conquer') {
    return state.countries
      .filter((country) => state.owners[country.id] !== playerId)
      .filter((country) =>
        country.neighbors.some((neighborId) => state.owners[neighborId] === playerId),
      )
      .map((country) => country.id);
  }
  if (kind === 'conditional-conquer') {
    const controlled = new Set(
      controlledContinents(state, playerId).map((continent) => continent.id),
    );
    return state.countries
      .filter(
        (country) =>
          state.owners[country.id] !== playerId && controlled.has(country.continentId),
      )
      .map((country) => country.id);
  }
  if (kind === 'fortify') {
    return state.countries
      .filter((country) => state.owners[country.id] === playerId)
      .map((country) => country.id);
  }
  if (kind === 'sabotage-country') {
    return state.countries
      .filter((country) => state.owners[country.id] !== playerId)
      .map((country) => country.id);
  }
  return [];
};

export const modifiersForPlayer = (
  state: ClientGameState,
  playerId: string,
): Modifier[] =>
  state.modifiers.filter(
    (modifier) => modifier.targetType === 'player' && modifier.targetId === playerId,
  );

export const modifiersForCountry = (
  state: ClientGameState,
  countryId: string,
): Modifier[] =>
  state.modifiers.filter(
    (modifier) => modifier.targetType === 'country' && modifier.targetId === countryId,
  );

export const modifierScopeIcon = (scope: Modifier['scope']): string => {
  if (scope === 'attack') return '⚔';
  if (scope === 'defense') return '🛡';
  return '⚔🛡';
};

export interface ObjectiveProgressItem {
  condition: ObjectiveCondition;
  current: number;
  target: number;
  done: boolean;
  label: string;
  targetName?: string;
}

export const objectiveProgress = (
  state: ClientGameState,
  playerId: string,
  objective: Objective,
): ObjectiveProgressItem[] => {
  const total = state.countries.filter((country) => state.owners[country.id] === playerId).length;
  return objective.conditions.map((condition) => {
    if (condition.type === 'any') {
      return {
        condition,
        current: total,
        target: condition.count,
        done: total >= condition.count,
        label: 'countries',
      };
    }
    if (condition.type === 'cluster') {
      const current = largestCluster(state, playerId);
      return {
        condition,
        current,
        target: condition.count,
        done: current >= condition.count,
        label: 'cluster',
      };
    }
    if (condition.type === 'destroy') {
      const target = playerById(state, condition.targetPlayerId);
      return {
        condition,
        current: target?.eliminated ? 1 : 0,
        target: 1,
        done: target?.eliminated === true,
        label: 'destroy',
        targetName: target?.name,
      };
    }
    const current = countriesOwnedIn(state, playerId, condition.continentId).length;
    return {
      condition,
      current,
      target: condition.count,
      done: current >= condition.count,
      label: condition.continentId,
    };
  });
};

export const totalCards = (diceCount: number, effectCount: number) => diceCount + effectCount;

export const isPlayerTurn = (state: ClientGameState, playerId: string | undefined): boolean =>
  state.phase === 'turn' && state.currentPlayerId === playerId;

export const phasePlayers = (state: ClientGameState): PublicPlayer[] =>
  state.turnOrder
    .map((id) => playerById(state, id))
    .filter((player): player is PublicPlayer => player !== undefined);
