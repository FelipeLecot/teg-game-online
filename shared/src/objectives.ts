import { COLOR_NAMES } from './config.ts';
import type {
  ContinentDef,
  GameConfig,
  LocalizedText,
  MapDef,
  Objective,
  ObjectiveCondition,
  PlayerColor,
} from './types.ts';

export type Rng = () => number;

type ObjectivePlayer = {
  id: string;
  name: string;
  color: PlayerColor;
};

type Candidate = {
  id: string;
  kind: Objective['kind'];
  conditions: ObjectiveCondition[];
};

const SECRET_TITLE: LocalizedText = { en: 'Secret objective', es: 'Objetivo secreto' };
const COMMON_TITLE: LocalizedText = { en: 'Common objective', es: 'Objetivo común' };

const listText = (parts: string[], lang: 'en' | 'es'): string => {
  if (parts.length <= 1) return parts[0] ?? '';
  const last = parts[parts.length - 1];
  const head = parts.slice(0, -1).join(', ');
  return lang === 'en' ? `${head} and ${last}` : `${head} y ${last}`;
};

const continentName = (continent: ContinentDef, lang: 'en' | 'es'): string =>
  continent.name[lang];

const describeCondition = (
  condition: ObjectiveCondition,
  map: MapDef,
  playerById: Map<string, ObjectivePlayer>,
  lang: 'en' | 'es',
): string => {
  switch (condition.type) {
    case 'countries': {
      const continent = map.continents.find((item) => item.id === condition.continentId);
      if (!continent) return '';
      const isAll = condition.count >= continent.countries.length;
      if (isAll) {
        return lang === 'en'
          ? `all of ${continentName(continent, lang)}`
          : `todo el continente de ${continentName(continent, lang)}`;
      }
      return lang === 'en'
        ? `${condition.count} countries in ${continentName(continent, lang)}`
        : `${condition.count} países de ${continentName(continent, lang)}`;
    }
    case 'any':
      return lang === 'en'
        ? `at least ${condition.count} countries in total`
        : `al menos ${condition.count} países en total`;
    case 'cluster':
      return lang === 'en'
        ? `${condition.count} mutually bordering countries`
        : `${condition.count} países limítrofes entre sí`;
    case 'destroy': {
      const target = playerById.get(condition.targetPlayerId);
      if (!target) return '';
      const color = COLOR_NAMES[target.color][lang];
      return lang === 'en'
        ? `eliminate ${target.name} (${color})`
        : `eliminar a ${target.name} (${color})`;
    }
  }
};

export const describeObjective = (
  objective: Pick<Objective, 'conditions' | 'kind'>,
  map: MapDef,
  players: ObjectivePlayer[],
): LocalizedText => {
  const playerById = new Map(players.map((player) => [player.id, player]));
  if (objective.kind === 'common') {
    const anyCondition = objective.conditions.find((condition) => condition.type === 'any');
    const count = anyCondition && anyCondition.type === 'any' ? anyCondition.count : 30;
    return {
      en: `Control ${count} countries anywhere on the map.`,
      es: `Controlá ${count} países en cualquier lugar del mapa.`,
    };
  }
  const en = listText(
    objective.conditions.map((condition) => describeCondition(condition, map, playerById, 'en')),
    'en',
  );
  const es = listText(
    objective.conditions.map((condition) => describeCondition(condition, map, playerById, 'es')),
    'es',
  );
  return {
    en: en ? `Objective: ${en}.` : 'Objective: unknown.',
    es: es ? `Objetivo: ${es}.` : 'Objetivo: desconocido.',
  };
};

const officialOccupationCandidates = (map: MapDef, playerCount: number): Candidate[] => {
  const size = (continentId: string): number =>
    map.continents.find((continent) => continent.id === continentId)?.countries.length ?? 0;

  const full = (continentId: string): number => size(continentId);
  const targetTotal = totalCountriesTarget(map, playerCount);

  const templates: ObjectiveCondition[][] = [
    [
      { type: 'countries', continentId: 'africa', count: full('africa') },
      { type: 'countries', continentId: 'north-america', count: 5 },
      { type: 'countries', continentId: 'europe', count: 4 },
    ],
    [
      { type: 'countries', continentId: 'south-america', count: full('south-america') },
      { type: 'countries', continentId: 'europe', count: 7 },
      { type: 'cluster', count: 3 },
    ],
    [
      { type: 'countries', continentId: 'asia', count: full('asia') },
      { type: 'countries', continentId: 'south-america', count: 2 },
    ],
    [
      { type: 'countries', continentId: 'europe', count: full('europe') },
      { type: 'countries', continentId: 'asia', count: 4 },
      { type: 'countries', continentId: 'south-america', count: 2 },
    ],
    [
      { type: 'countries', continentId: 'north-america', count: full('north-america') },
      { type: 'countries', continentId: 'oceania', count: 2 },
      { type: 'countries', continentId: 'asia', count: 4 },
    ],
    [
      { type: 'countries', continentId: 'oceania', count: 2 },
      { type: 'countries', continentId: 'africa', count: 2 },
      { type: 'countries', continentId: 'south-america', count: 2 },
      { type: 'countries', continentId: 'europe', count: 3 },
      { type: 'countries', continentId: 'north-america', count: 4 },
      { type: 'countries', continentId: 'asia', count: 3 },
    ],
    [
      { type: 'countries', continentId: 'oceania', count: full('oceania') },
      { type: 'countries', continentId: 'north-america', count: full('north-america') },
      { type: 'countries', continentId: 'europe', count: 2 },
    ],
    [
      { type: 'countries', continentId: 'south-america', count: full('south-america') },
      { type: 'countries', continentId: 'africa', count: full('africa') },
      { type: 'countries', continentId: 'asia', count: 4 },
    ],
    [
      { type: 'countries', continentId: 'oceania', count: full('oceania') },
      { type: 'countries', continentId: 'africa', count: full('africa') },
      { type: 'countries', continentId: 'north-america', count: 5 },
    ],
  ];

  return templates
    .map((conditions, index) => {
      const specified = conditions.reduce(
        (total, condition) => total + (condition.type === 'countries' ? condition.count : 0),
        0,
      );
      const withTotal: ObjectiveCondition[] =
        specified < targetTotal
          ? [...conditions, { type: 'any', count: targetTotal }]
          : conditions;
      return {
        id: `occupy-${index + 1}`,
        kind: 'occupy' as const,
        conditions: withTotal.filter(
          (condition) =>
            condition.type !== 'countries' ||
            (map.continents.find((continent) => continent.id === condition.continentId)?.countries
              .length ?? 0) > 0,
        ),
      };
    })
    .filter((candidate) => candidate.conditions.length > 0);
};

const shuffleWithRng = <T,>(items: T[], rng: Rng): T[] => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
};

const randomOccupationCandidates = (
  map: MapDef,
  playerCount: number,
  count: number,
  rng: Rng,
): Candidate[] => {
  const shuffledContinents = shuffleWithRng(map.continents, rng);
  // Just like the official objectives, a random objective must require more
  // countries than any player can be dealt at setup, otherwise the game can
  // start with a player already meeting their secret objective.
  const targetTotal = totalCountriesTarget(map, playerCount);
  const candidates: Candidate[] = [];

  for (let index = 0; index < count; index += 1) {
    const first = shuffledContinents[index % shuffledContinents.length];
    const second =
      shuffledContinents[(index + 1 + Math.floor(rng() * 3)) % shuffledContinents.length];
    const conditions: ObjectiveCondition[] = [];

    if (shuffledContinents.length === 1 || rng() < 0.35) {
      conditions.push({
        type: 'countries',
        continentId: first.id,
        count: Math.min(first.countries.length, targetTotal),
      });
    } else {
      const firstCount = Math.min(
        first.countries.length,
        Math.max(1, Math.ceil(targetTotal * 0.6)),
      );
      const secondCount = Math.min(second.countries.length, Math.max(1, targetTotal - firstCount));
      conditions.push({ type: 'countries', continentId: first.id, count: firstCount });
      if (second.id !== first.id) {
        conditions.push({ type: 'countries', continentId: second.id, count: secondCount });
      }
    }

    const specifiedTotal = conditions.reduce(
      (total, condition) => total + (condition.type === 'countries' ? condition.count : 0),
      0,
    );
    if (specifiedTotal < targetTotal) {
      conditions.push({ type: 'any', count: targetTotal });
    }

    candidates.push({
      id: `random-occupy-${index + 1}`,
      kind: 'occupy',
      conditions,
    });
  }

  return candidates;
};

const destructionCandidates = (
  players: ObjectivePlayer[],
  config: GameConfig,
  rng: Rng,
): Candidate[] => {
  if (!config.eliminationObjective || players.length < 2) return [];
  const targets = shuffleWithRng(players, rng);
  const cap = Math.min(2, players.length - 1);
  return targets.slice(0, cap).map((target) => ({
    id: `destroy-${target.id}`,
    kind: 'destroy',
    conditions: [{ type: 'destroy', targetPlayerId: target.id }],
  }));
};

const toObjective = (
  candidate: Candidate,
  map: MapDef,
  players: ObjectivePlayer[],
): Objective => ({
  id: candidate.id,
  kind: candidate.kind,
  title: candidate.kind === 'common' ? COMMON_TITLE : SECRET_TITLE,
  description: describeObjective(candidate, map, players),
  conditions: candidate.conditions,
});

/** Shared total-country target: 25% above an even share, scaling with player count. */
export function totalCountriesTarget(
  map: Pick<MapDef, 'countries'>,
  playerCount: number,
): number {
  const players = Math.max(1, playerCount);
  const share = map.countries.length / players;
  return Math.min(map.countries.length - 1, Math.max(1, Math.ceil(share * 1.25)));
}

export function buildCommonObjective(map: MapDef, players: ObjectivePlayer[]): Objective {
  const count = totalCountriesTarget(map, players.length);
  return toObjective(
    { id: 'common', kind: 'common', conditions: [{ type: 'any', count }] },
    map,
    players,
  );
}

export function buildObjectives(
  map: MapDef,
  players: ObjectivePlayer[],
  config: GameConfig,
  rng: Rng,
): Objective[] {
  const needed = players.length;
  const occupation =
    map.mode === 'standard'
      ? officialOccupationCandidates(map, players.length)
      : randomOccupationCandidates(map, players.length, needed + 3, rng);
  const destruction = destructionCandidates(players, config, rng);

  const pool = [...occupation, ...destruction];

  if (pool.length < needed) {
    pool.push(...randomOccupationCandidates(map, players.length, needed - pool.length + 2, rng));
  }

  const shuffled = shuffleWithRng(pool, rng);
  const selected: Candidate[] = [];
  const usedIds = new Set<string>();

  for (const candidate of shuffled) {
    if (selected.length >= needed) break;
    if (usedIds.has(candidate.id)) continue;
    // Avoid giving two players the same destruction target.
    if (
      candidate.kind === 'destroy' &&
      selected.some(
        (other) =>
          other.kind === 'destroy' &&
          other.conditions[0]?.type === 'destroy' &&
          candidate.conditions[0]?.type === 'destroy' &&
          other.conditions[0].targetPlayerId === candidate.conditions[0].targetPlayerId,
      )
    ) {
      continue;
    }
    usedIds.add(candidate.id);
    selected.push(candidate);
  }

  return selected.map((candidate) => toObjective(candidate, map, players));
}
