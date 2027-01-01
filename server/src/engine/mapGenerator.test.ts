import { describe, expect, it } from 'vitest';
import { STANDARD_MAP } from '@teg/shared';
import { generateRandomMap, validateMap } from './mapGenerator.ts';

describe('map generator', () => {
  it('ships a valid canonical TEG map', () => {
    expect(validateMap(STANDARD_MAP)).toEqual([]);
    expect(STANDARD_MAP.countries).toHaveLength(50);
    expect(STANDARD_MAP.continents.map((continent) => continent.countries.length)).toEqual([
      10, 6, 9, 6, 15, 4,
    ]);
    const alaska = STANDARD_MAP.countries.find((country) => country.id === 'alaska');
    expect(alaska?.neighbors).toContain('kamchatka');
    const brazil = STANDARD_MAP.countries.find((country) => country.id === 'brazil');
    expect(brazil?.neighbors).toContain('sahara');
  });

  it('is deterministic for a seed', () => {
    const first = generateRandomMap('alpha');
    const second = generateRandomMap('alpha');
    expect(first).toEqual(second);
    expect(first.countries.map((country) => country.name.en)).toEqual(
      second.countries.map((country) => country.name.en),
    );
  });

  it('produces valid connected maps for many seeds', () => {
    for (let index = 0; index < 25; index += 1) {
      const map = generateRandomMap(`seed-${index}`);
      expect(validateMap(map), `seed-${index}`).toEqual([]);
      expect(map.countries).toHaveLength(50);
      expect(map.continents).toHaveLength(6);
      expect(new Set(map.countries.map((country) => country.name.en)).size).toBe(50);
    }
  });

  it('gives every country at least two neighbours', () => {
    for (let index = 0; index < 10; index += 1) {
      const map = generateRandomMap(`degree-${index}`);
      for (const country of map.countries) {
        expect(country.neighbors.length, `${map.seed}/${country.id}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
