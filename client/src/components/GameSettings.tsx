import React from 'react';
import { DEFAULT_CONFIG, type GameConfig } from '@teg/shared';
import { useI18n } from '../lib/i18n.tsx';

const MAX_PLAYERS = [2, 3, 4, 5, 6];
const STARTING_DICE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const STARTING_EFFECTS = [0, 1, 2, 3];
const REWARD_COUNT = [0, 1, 2, 3];

export default function GameSettings({
  config,
  disabled = false,
  minPlayers = 2,
  onChange,
}: {
  config: Partial<GameConfig>;
  disabled?: boolean;
  minPlayers?: number;
  onChange: (patch: Partial<GameConfig>) => void;
}) {
  const { t } = useI18n();
  const mapMode = config.mapMode ?? DEFAULT_CONFIG.mapMode;
  const handLimit = config.handLimit ?? DEFAULT_CONFIG.handLimit;
  const seedValue = config.randomSeed ?? '';
  const [seed, setSeed] = React.useState(seedValue);
  const [handLimitDraft, setHandLimitDraft] = React.useState(String(handLimit));

  React.useEffect(() => {
    setSeed(seedValue);
  }, [seedValue]);

  React.useEffect(() => {
    setHandLimitDraft(String(handLimit));
  }, [handLimit]);

  const commitSeed = () => {
    const next = seed.trim();
    if (next === seedValue) return;
    onChange({ randomSeed: next.length > 0 ? next : undefined });
  };

  const commitHandLimit = () => {
    const parsed = Number(handLimitDraft);
    const next = Number.isFinite(parsed)
      ? Math.min(30, Math.max(5, Math.floor(parsed)))
      : handLimit;
    setHandLimitDraft(String(next));
    if (next !== handLimit) onChange({ handLimit: next });
  };

  return (
    <div className="settings-form">
      <div className="field">
        <span>{t('mapMode')}</span>
        <div className="choice-row" role="group" aria-label={t('mapMode')}>
          <button
            type="button"
            className={`choice${mapMode === 'standard' ? ' active' : ''}`}
            aria-pressed={mapMode === 'standard'}
            disabled={disabled}
            onClick={() => onChange({ mapMode: 'standard' })}
          >
            <strong>{t('standardMap')}</strong>
            <small>50 · 6</small>
          </button>
          <button
            type="button"
            className={`choice${mapMode === 'random' ? ' active' : ''}`}
            aria-pressed={mapMode === 'random'}
            disabled={disabled}
            onClick={() => onChange({ mapMode: 'random' })}
          >
            <strong>{t('randomMap')}</strong>
            <small>{t('randomMapShort')}</small>
          </button>
        </div>
      </div>

      {mapMode === 'random' && (
        <label className="field">
          <span>{t('randomSeed')}</span>
          <input
            value={seed}
            disabled={disabled}
            placeholder={t('seedPlaceholder')}
            maxLength={64}
            onChange={(event) => setSeed(event.target.value)}
            onBlur={commitSeed}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commitSeed();
              }
            }}
          />
        </label>
      )}

      <div className="settings-grid">
        <label className="field">
          <span>{t('maxPlayers')}</span>
          <select
            value={config.maxPlayers ?? DEFAULT_CONFIG.maxPlayers}
            disabled={disabled}
            onChange={(event) => onChange({ maxPlayers: Number(event.target.value) })}
          >
            {MAX_PLAYERS.filter((value) => value >= minPlayers).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t('startingDice')}</span>
          <select
            value={config.startingDiceCards ?? DEFAULT_CONFIG.startingDiceCards}
            disabled={disabled}
            onChange={(event) => onChange({ startingDiceCards: Number(event.target.value) })}
          >
            {STARTING_DICE.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t('startingEffects')}</span>
          <select
            value={config.startingEffectCards ?? DEFAULT_CONFIG.startingEffectCards}
            disabled={disabled}
            onChange={(event) => onChange({ startingEffectCards: Number(event.target.value) })}
          >
            {STARTING_EFFECTS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t('handLimitSetting')}</span>
          <input
            type="number"
            min={5}
            max={30}
            inputMode="numeric"
            value={handLimitDraft}
            disabled={disabled}
            onChange={(event) => setHandLimitDraft(event.target.value)}
            onBlur={commitHandLimit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commitHandLimit();
              }
            }}
          />
        </label>
      </div>

      <p className="settings-section-title">{t('advanced')}</p>
      <div className="settings-grid">
        <label className="field">
          <span>{t('rewardConquest')}</span>
          <select
            value={config.effectCardsForConquest ?? DEFAULT_CONFIG.effectCardsForConquest}
            disabled={disabled}
            onChange={(event) => onChange({ effectCardsForConquest: Number(event.target.value) })}
          >
            {REWARD_COUNT.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t('rewardContinent')}</span>
          <select
            value={config.effectCardsPerContinent ?? DEFAULT_CONFIG.effectCardsPerContinent}
            disabled={disabled}
            onChange={(event) => onChange({ effectCardsPerContinent: Number(event.target.value) })}
          >
            {REWARD_COUNT.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="toggle-list">
        <label className="toggle">
          <input
            type="checkbox"
            checked={config.eliminationObjective ?? DEFAULT_CONFIG.eliminationObjective}
            disabled={disabled}
            onChange={(event) => onChange({ eliminationObjective: event.target.checked })}
          />
          <span>
            <strong>{t('eliminationObjectives')}</strong>
          </span>
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={config.pregamePhase ?? DEFAULT_CONFIG.pregamePhase}
            disabled={disabled}
            onChange={(event) => onChange({ pregamePhase: event.target.checked })}
          />
          <span>
            <strong>{t('pregamePhase')}</strong>
          </span>
        </label>
      </div>
    </div>
  );
}
