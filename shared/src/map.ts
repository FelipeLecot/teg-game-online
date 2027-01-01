import type { ContinentDef, CountryDef, MapDef } from './types.ts';

type CountrySeed = {
  id: string;
  en: string;
  es: string;
  continentId: string;
  neighbors: string[];
};

const COUNTRY_SEEDS: CountrySeed[] = [
  // North America (10)
  { id: 'alaska', en: 'Alaska', es: 'Alaska', continentId: 'north-america', neighbors: ['kamchatka', 'oregon', 'yukon'] },
  { id: 'california', en: 'California', es: 'California', continentId: 'north-america', neighbors: ['mexico', 'new-york', 'oregon'] },
  { id: 'canada', en: 'Canada', es: 'Canadá', continentId: 'north-america', neighbors: ['new-york', 'oregon', 'newfoundland', 'yukon'] },
  { id: 'greenland', en: 'Greenland', es: 'Groenlandia', continentId: 'north-america', neighbors: ['iceland', 'labrador', 'new-york'] },
  { id: 'labrador', en: 'Labrador', es: 'Labrador', continentId: 'north-america', neighbors: ['greenland', 'newfoundland'] },
  { id: 'mexico', en: 'Mexico', es: 'México', continentId: 'north-america', neighbors: ['california', 'colombia'] },
  { id: 'new-york', en: 'New York', es: 'Nueva York', continentId: 'north-america', neighbors: ['california', 'canada', 'greenland', 'oregon', 'newfoundland'] },
  { id: 'oregon', en: 'Oregon', es: 'Oregón', continentId: 'north-america', neighbors: ['alaska', 'california', 'canada', 'new-york', 'yukon'] },
  { id: 'newfoundland', en: 'Newfoundland', es: 'Terranova', continentId: 'north-america', neighbors: ['canada', 'labrador', 'new-york'] },
  { id: 'yukon', en: 'Yukon', es: 'Yukón', continentId: 'north-america', neighbors: ['alaska', 'canada', 'oregon'] },

  // South America (6)
  { id: 'argentina', en: 'Argentina', es: 'Argentina', continentId: 'south-america', neighbors: ['brazil', 'chile', 'peru', 'uruguay'] },
  { id: 'brazil', en: 'Brazil', es: 'Brasil', continentId: 'south-america', neighbors: ['argentina', 'colombia', 'peru', 'sahara', 'uruguay'] },
  { id: 'chile', en: 'Chile', es: 'Chile', continentId: 'south-america', neighbors: ['argentina', 'australia', 'peru'] },
  { id: 'colombia', en: 'Colombia', es: 'Colombia', continentId: 'south-america', neighbors: ['brazil', 'mexico', 'peru'] },
  { id: 'peru', en: 'Peru', es: 'Perú', continentId: 'south-america', neighbors: ['argentina', 'brazil', 'chile', 'colombia'] },
  { id: 'uruguay', en: 'Uruguay', es: 'Uruguay', continentId: 'south-america', neighbors: ['argentina', 'brazil'] },

  // Europe (9)
  { id: 'germany', en: 'Germany', es: 'Alemania', continentId: 'europe', neighbors: ['france', 'great-britain', 'italy', 'poland'] },
  { id: 'spain', en: 'Spain', es: 'España', continentId: 'europe', neighbors: ['france', 'great-britain', 'sahara'] },
  { id: 'france', en: 'France', es: 'Francia', continentId: 'europe', neighbors: ['germany', 'spain', 'italy'] },
  { id: 'great-britain', en: 'Great Britain', es: 'Gran Bretaña', continentId: 'europe', neighbors: ['germany', 'spain', 'iceland'] },
  { id: 'iceland', en: 'Iceland', es: 'Islandia', continentId: 'europe', neighbors: ['great-britain', 'greenland', 'sweden'] },
  { id: 'italy', en: 'Italy', es: 'Italia', continentId: 'europe', neighbors: ['germany', 'france'] },
  { id: 'poland', en: 'Poland', es: 'Polonia', continentId: 'europe', neighbors: ['germany', 'egypt', 'russia', 'turkey'] },
  { id: 'russia', en: 'Russia', es: 'Rusia', continentId: 'europe', neighbors: ['aral', 'iran', 'poland', 'sweden', 'turkey'] },
  { id: 'sweden', en: 'Sweden', es: 'Suecia', continentId: 'europe', neighbors: ['iceland', 'russia'] },

  // Africa (6)
  { id: 'egypt', en: 'Egypt', es: 'Egipto', continentId: 'africa', neighbors: ['ethiopia', 'israel', 'madagascar', 'poland', 'sahara', 'turkey'] },
  { id: 'ethiopia', en: 'Ethiopia', es: 'Etiopía', continentId: 'africa', neighbors: ['egypt', 'sahara', 'south-africa', 'zaire'] },
  { id: 'madagascar', en: 'Madagascar', es: 'Madagascar', continentId: 'africa', neighbors: ['egypt', 'zaire'] },
  { id: 'sahara', en: 'Sahara', es: 'Sahara', continentId: 'africa', neighbors: ['brazil', 'egypt', 'spain', 'ethiopia', 'zaire'] },
  { id: 'south-africa', en: 'South Africa', es: 'Sudáfrica', continentId: 'africa', neighbors: ['ethiopia', 'zaire'] },
  { id: 'zaire', en: 'Zaire', es: 'Zaire', continentId: 'africa', neighbors: ['ethiopia', 'madagascar', 'sahara', 'south-africa'] },

  // Asia (15)
  { id: 'arabia', en: 'Arabia', es: 'Arabia', continentId: 'asia', neighbors: ['israel', 'turkey'] },
  { id: 'aral', en: 'Aral', es: 'Aral', continentId: 'asia', neighbors: ['iran', 'mongolia', 'russia', 'siberia', 'tartary'] },
  { id: 'china', en: 'China', es: 'China', continentId: 'asia', neighbors: ['gobi', 'india', 'iran', 'japan', 'kamchatka', 'malaysia', 'mongolia', 'siberia'] },
  { id: 'gobi', en: 'Gobi', es: 'Gobi', continentId: 'asia', neighbors: ['china', 'iran', 'mongolia'] },
  { id: 'india', en: 'India', es: 'India', continentId: 'asia', neighbors: ['china', 'iran', 'malaysia', 'sumatra'] },
  { id: 'iran', en: 'Iran', es: 'Irán', continentId: 'asia', neighbors: ['aral', 'china', 'gobi', 'india', 'mongolia', 'russia', 'turkey'] },
  { id: 'israel', en: 'Israel', es: 'Israel', continentId: 'asia', neighbors: ['arabia', 'egypt', 'turkey'] },
  { id: 'japan', en: 'Japan', es: 'Japón', continentId: 'asia', neighbors: ['china', 'kamchatka'] },
  { id: 'kamchatka', en: 'Kamchatka', es: 'Kamchatka', continentId: 'asia', neighbors: ['alaska', 'china', 'japan', 'siberia'] },
  { id: 'malaysia', en: 'Malaysia', es: 'Malasia', continentId: 'asia', neighbors: ['borneo', 'china', 'india'] },
  { id: 'mongolia', en: 'Mongolia', es: 'Mongolia', continentId: 'asia', neighbors: ['aral', 'china', 'gobi', 'iran', 'siberia'] },
  { id: 'siberia', en: 'Siberia', es: 'Siberia', continentId: 'asia', neighbors: ['aral', 'china', 'kamchatka', 'mongolia', 'taimyr', 'tartary'] },
  { id: 'taimyr', en: 'Taimyr', es: 'Taimir', continentId: 'asia', neighbors: ['siberia', 'tartary'] },
  { id: 'tartary', en: 'Tartary', es: 'Tartaria', continentId: 'asia', neighbors: ['aral', 'siberia', 'taimyr'] },
  { id: 'turkey', en: 'Turkey', es: 'Turquía', continentId: 'asia', neighbors: ['arabia', 'egypt', 'iran', 'israel', 'poland', 'russia'] },

  // Oceania (4)
  { id: 'australia', en: 'Australia', es: 'Australia', continentId: 'oceania', neighbors: ['borneo', 'chile', 'java', 'sumatra'] },
  { id: 'borneo', en: 'Borneo', es: 'Borneo', continentId: 'oceania', neighbors: ['australia', 'malaysia'] },
  { id: 'java', en: 'Java', es: 'Java', continentId: 'oceania', neighbors: ['australia'] },
  { id: 'sumatra', en: 'Sumatra', es: 'Sumatra', continentId: 'oceania', neighbors: ['australia', 'india'] },
];

const CONTINENT_SEEDS: Omit<ContinentDef, 'countries'>[] = [
  { id: 'north-america', name: { en: 'North America', es: 'América del Norte' }, bonus: 5, color: '#ef4444' },
  { id: 'south-america', name: { en: 'South America', es: 'América del Sur' }, bonus: 3, color: '#22c55e' },
  { id: 'europe', name: { en: 'Europe', es: 'Europa' }, bonus: 5, color: '#3b82f6' },
  { id: 'africa', name: { en: 'Africa', es: 'África' }, bonus: 3, color: '#f59e0b' },
  { id: 'asia', name: { en: 'Asia', es: 'Asia' }, bonus: 7, color: '#a855f7' },
  { id: 'oceania', name: { en: 'Oceania', es: 'Oceanía' }, bonus: 2, color: '#06b6d4' },
];

export const STANDARD_MAP: MapDef = {
  id: 'standard',
  mode: 'standard',
  countries: COUNTRY_SEEDS.map<CountryDef>((seed) => ({
    id: seed.id,
    name: { en: seed.en, es: seed.es },
    continentId: seed.continentId,
    neighbors: [...seed.neighbors],
  })),
  continents: CONTINENT_SEEDS.map<ContinentDef>((seed) => ({
    ...seed,
    countries: COUNTRY_SEEDS.filter((country) => country.continentId === seed.id).map(
      (country) => country.id,
    ),
  })),
};

/** Returns every border exactly once, regardless of which side declares it. */
export function getUniqueBorders(map: MapDef): Array<[string, string]> {
  const seen = new Set<string>();
  const borders: Array<[string, string]> = [];
  for (const country of map.countries) {
    for (const neighbor of country.neighbors) {
      const key = [country.id, neighbor].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      borders.push([country.id, neighbor]);
    }
  }
  return borders;
}

export function getCountry(map: MapDef, countryId: string): CountryDef | undefined {
  return map.countries.find((country) => country.id === countryId);
}

export function getContinent(map: MapDef, continentId: string): ContinentDef | undefined {
  return map.continents.find((continent) => continent.id === continentId);
}
