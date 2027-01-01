import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONFIG,
  STANDARD_MAP,
  buildCommonObjective,
  buildObjectives,
  totalCountriesTarget,
  type PlayerColor,
} from '@teg/shared';
import { createRng } from './random.ts';
import { generateRandomMap } from './mapGenerator.ts';

const COLORS: PlayerColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

const makePlayers = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `player-${index + 1}`,
    name: `Player ${index + 1}`,
    color: COLORS[index],
  }));

describe('objective generation', () => {
  it('builds one distinct objective per player on the standard map', () => {
    for (let count = 2; count <= 6; count += 1) {
      const players = makePlayers(count);
      const objectives = buildObjectives(
        STANDARD_MAP,
        players,
        { ...DEFAULT_CONFIG, eliminationObjective: true },
        createRng(`objectives-${count}`),
      );
      expect(objectives.length).toBeGreaterThanOrEqual(count);
      expect(new Set(objectives.map((objective) => objective.id)).size).toBe(objectives.length);
      for (const objective of objectives) {
        expect(objective.description.en.length).toBeGreaterThan(0);
        expect(objective.description.es.length).toBeGreaterThan(0);
        expect(objective.conditions.length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps occupation objectives within continental sizes', () => {
    const objectives = buildObjectives(
      STANDARD_MAP,
      makePlayers(6),
      { ...DEFAULT_CONFIG, eliminationObjective: false },
      createRng('bounds'),
    );
    for (const objective of objectives) {
      for (const condition of objective.conditions) {
        if (condition.type !== 'countries') continue;
        const continent = STANDARD_MAP.continents.find(
          (item) => item.id === condition.continentId,
        );
        expect(continent).toBeDefined();
        expect(condition.count).toBeLessThanOrEqual(continent?.countries.length ?? 0);
        expect(condition.count).toBeGreaterThan(0);
      }
    }
  });

  it('uses at most two continents on random maps', () => {
    const map = generateRandomMap('objectives-random');
    for (let count = 2; count <= 6; count += 1) {
      const objectives = buildObjectives(
        map,
        makePlayers(count),
        { ...DEFAULT_CONFIG, mapMode: 'random', eliminationObjective: true },
        createRng(`random-objectives-${count}`),
      );
      for (const objective of objectives) {
        const continents = new Set(
          objective.conditions
            .filter((condition) => condition.type === 'countries')
            .map((condition) => (condition.type === 'countries' ? condition.continentId : '')),
        );
        expect(continents.size).toBeLessThanOrEqual(2);
      }
    }
  });

  it('skips destruction objectives when they are disabled', () => {
    const objectives = buildObjectives(
      STANDARD_MAP,
      makePlayers(6),
      { ...DEFAULT_CONFIG, eliminationObjective: false },
      createRng('no-destroy'),
    );
    expect(objectives.every((objective) => objective.kind === 'occupy')).toBe(true);
  });

  it('scales the total-country target with player count', () => {
    expect([2, 3, 4, 5, 6].map((count) => totalCountriesTarget(STANDARD_MAP, count))).toEqual([
      32, 21, 16, 13, 11,
    ]);
    const common = buildCommonObjective(STANDARD_MAP, makePlayers(2));
    expect(common.conditions).toEqual([{ type: 'any', count: 32 }]);

    const twoPlayerObjectives = buildObjectives(
      STANDARD_MAP,
      makePlayers(2),
      { ...DEFAULT_CONFIG, eliminationObjective: false },
      createRng('total-target'),
    );
    for (const objective of twoPlayerObjectives) {
      const totalCondition = objective.conditions.find((condition) => condition.type === 'any');
      expect(totalCondition).toEqual({ type: 'any', count: 32 });
    }
  });
});
