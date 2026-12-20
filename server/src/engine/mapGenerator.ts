import type { ContinentDef, CountryDef, LocalizedText, MapDef } from '@teg/shared';
import { createRng, pickOne, randomInt, shuffle, type Rng } from './random.ts';

const CONTINENT_NAMES: LocalizedText[] = [
  { en: 'Aurelia', es: 'Aurelia' },
  { en: 'Borealis', es: 'Borealis' },
  { en: 'Cinderfall', es: 'Cinderfall' },
  { en: 'Duskvale', es: 'Valle del Ocaso' },
  { en: 'Eldoria', es: 'Eldoria' },
  { en: 'Frostmere', es: 'Lago Helado' },
  { en: 'Glimmer Reach', es: 'Costa Luminosa' },
  { en: 'Highreach', es: 'Alta Cumbre' },
  { en: 'Ironvale', es: 'Valle de Hierro' },
  { en: 'Jadewood', es: 'Bosque de Jade' },
  { en: 'Kaldra', es: 'Kaldra' },
  { en: 'Lumen Isles', es: 'Islas Lumen' },
];

const CONTINENT_COLORS = ['#ef4444', '#22c55e', '#3b82f6', '#f59e0b', '#a855f7', '#06b6d4'];

const NAME_PREFIXES = [
  'Al', 'Bel', 'Cor', 'Dra', 'El', 'Fen', 'Gal', 'Hor', 'Ith', 'Jor', 'Kal', 'Lum',
  'Mor', 'Nor', 'Or', 'Pel', 'Quen', 'Rav', 'Sol', 'Tor', 'Ul', 'Val', 'Wyn', 'Xan',
  'Yor', 'Zel', 'Bra', 'Cas', 'Dun', 'Eri', 'Fal', 'Gor', 'Hel', 'In', 'Lar', 'Mir',
  'Ost', 'Pyr', 'Rho', 'Sar', 'Tal', 'Um', 'Vor', 'Wist', 'Yr', 'Zan',
];

const NAME_SUFFIXES = [
  'dor', 'via', 'nia', 'mar', 'land', 'heim', 'stan', 'burg', 'oria', 'ath', 'esh',
  'ium', 'ara', 'os', 'is', 'um', 'ora', 'ia', 'en', 'ad', 'ur', 'elle', 'on', 'ar',
];

export const RANDOM_MAP_COUNTRY_COUNT = 50;

const sizeBonus = (size: number): number => {
  if (size <= 4) return 2;
  if (size <= 7) return 3;
  if (size <= 10) return 5;
  return 7;
};

const generateCountryName = (used: Set<string>, rng: Rng): string => {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const name = `${pickOne(NAME_PREFIXES, rng)}${pickOne(NAME_SUFFIXES, rng)}`;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  let index = used.size + 1;
  while (used.has(`Terra ${index}`)) index += 1;
  const fallback = `Terra ${index}`;
  used.add(fallback);
  return fallback;
};

const addEdge = (
  adjacency: Map<string, Set<string>>,
  first: string,
  second: string,
): boolean => {
  if (first === second) return false;
  const firstNeighbors = adjacency.get(first);
  const secondNeighbors = adjacency.get(second);
  if (!firstNeighbors || !secondNeighbors) return false;
  if (firstNeighbors.has(second)) return false;
  firstNeighbors.add(second);
  secondNeighbors.add(first);
  return true;
};

const buildContinentalGraph = (groups: string[][], rng: Rng): Map<string, Set<string>> => {
  const adjacency = new Map<string, Set<string>>();
  for (const group of groups) {
    for (const country of group) adjacency.set(country, new Set());
  }

  for (const group of groups) {
    const order = shuffle(group, rng);
    for (let index = 0; index < order.length; index += 1) {
      addEdge(adjacency, order[index], order[(index + 1) % order.length]);
    }

    const targetExtra = Math.max(1, Math.floor(group.length * 0.6));
    let added = 0;
    let attempts = 0;
    while (added < targetExtra && attempts < targetExtra * 30) {
      attempts += 1;
      const first = pickOne(group, rng);
      const second = pickOne(group, rng);
      if (first === second) continue;
      const firstDegree = adjacency.get(first)?.size ?? 0;
      const secondDegree = adjacency.get(second)?.size ?? 0;
      if (firstDegree >= 5 || secondDegree >= 5) continue;
      if (addEdge(adjacency, first, second)) added += 1;
    }
  }

  // A ring of intercontinental bridges keeps the whole map connected and gives
  // every continent at least two ways out.
  const continentRing = shuffle(groups, rng);
  const connect = (from: string[], to: string[]): void => {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      if (addEdge(adjacency, pickOne(from, rng), pickOne(to, rng))) return;
    }
    // Deterministic fallback so a connected map is guaranteed even if random
    // sampling repeatedly picks pairs that already border each other.
    for (const first of shuffle(from, rng)) {
      for (const second of shuffle(to, rng)) {
        if (addEdge(adjacency, first, second)) return;
      }
    }
  };

  for (let index = 0; index < continentRing.length; index += 1) {
    const current = continentRing[index];
    const next = continentRing[(index + 1) % continentRing.length];
    connect(current, next);
    if (index % 2 === 0) {
      connect(current, next);
    }
  }

  return adjacency;
};

export function generateRandomMap(seed: string): MapDef {
  const rng = createRng(seed);
  const sizes = shuffle([10, 6, 9, 6, 15, 4], rng);

  // Move a couple of countries between continents so runs feel different while
  // keeping the map balanced and the total at 50.
  for (let move = 0; move < 3; move += 1) {
    const from = randomInt(rng, sizes.length);
    const to = randomInt(rng, sizes.length);
    if (from === to) continue;
    if (sizes[from] > 5 && sizes[to] < 14) {
      sizes[from] -= 1;
      sizes[to] += 1;
    }
  }

  const continentNames = shuffle(CONTINENT_NAMES, rng).slice(0, sizes.length);
  const usedNames = new Set<string>();
  const groups: string[][] = [];
  const countries: CountryDef[] = [];
  const continents: ContinentDef[] = [];

  sizes.forEach((size, continentIndex) => {
    const continentId = `continent-${continentIndex + 1}`;
    const group: string[] = [];

    for (let countryIndex = 0; countryIndex < size; countryIndex += 1) {
      const displayName = generateCountryName(usedNames, rng);
      const id = `${continentId}-c${countryIndex + 1}`;
      group.push(id);
      countries.push({
        id,
        name: { en: displayName, es: displayName },
        continentId,
        neighbors: [],
      });
    }

    groups.push(group);
    continents.push({
      id: continentId,
      name: continentNames[continentIndex],
      bonus: sizeBonus(size),
      color: CONTINENT_COLORS[continentIndex],
      countries: group,
    });
  });

  const adjacency = buildContinentalGraph(groups, rng);
  const countryById = new Map(countries.map((country) => [country.id, country]));
  for (const [countryId, neighbors] of adjacency) {
    const country = countryById.get(countryId);
    if (country) country.neighbors = [...neighbors].sort();
  }

  return {
    id: `random-${seed}`,
    mode: 'random',
    seed,
    countries,
    continents,
  };
}

export function validateMap(map: MapDef): string[] {
  const problems: string[] = [];
  const ids = new Set(map.countries.map((country) => country.id));
  if (ids.size !== map.countries.length) problems.push('duplicate country ids');
  if (map.countries.length !== RANDOM_MAP_COUNTRY_COUNT) {
    problems.push(`expected ${RANDOM_MAP_COUNTRY_COUNT} countries, got ${map.countries.length}`);
  }

  const names = new Set(map.countries.map((country) => country.name.en));
  if (names.size !== map.countries.length) problems.push('duplicate country names');

  for (const country of map.countries) {
    if (country.neighbors.includes(country.id)) problems.push(`${country.id} borders itself`);
    for (const neighbor of country.neighbors) {
      if (!ids.has(neighbor)) {
        problems.push(`${country.id} has unknown neighbor ${neighbor}`);
        continue;
      }
      const other = map.countries.find((item) => item.id === neighbor);
      if (other && !other.neighbors.includes(country.id)) {
        problems.push(`border ${country.id}-${neighbor} is not symmetric`);
      }
    }
  }

  const continentByCountry = new Map<string, string>();
  for (const continent of map.continents) {
    if (continent.countries.length === 0) problems.push(`${continent.id} is empty`);
    for (const countryId of continent.countries) {
      const country = map.countries.find((item) => item.id === countryId);
      if (!country) {
        problems.push(`${continent.id} lists unknown country ${countryId}`);
      } else if (country.continentId !== continent.id) {
        problems.push(`${countryId} continent mismatch with ${continent.id}`);
      }
      if (continentByCountry.has(countryId)) {
        problems.push(`${countryId} belongs to more than one continent`);
      }
      continentByCountry.set(countryId, continent.id);
    }
  }
  for (const country of map.countries) {
    if (!continentByCountry.has(country.id)) {
      problems.push(`${country.id} does not belong to any continent`);
    } else if (continentByCountry.get(country.id) !== country.continentId) {
      problems.push(`${country.id} continentId does not match its continent`);
    }
  }

  const visited = new Set<string>();
  const queue = [map.countries[0]?.id].filter(Boolean) as string[];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    const country = map.countries.find((item) => item.id === current);
    for (const neighbor of country?.neighbors ?? []) {
      if (!visited.has(neighbor)) queue.push(neighbor);
    }
  }
  if (visited.size !== map.countries.length) problems.push('map is not fully connected');

  return problems;
}
