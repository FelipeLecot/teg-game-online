import React from 'react';
import type { GameConfig } from '@teg/shared';
import LanguageToggle from '../components/LanguageToggle.tsx';
import { useGame } from '../lib/game.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { loadName, saveName } from '../lib/session.ts';

type Tab = 'create' | 'join';

export default function Landing() {
  const { t } = useI18n();
  const { createGame, joinGame, connected } = useGame();
  const [tab, setTab] = React.useState<Tab>('create');
  const [name, setName] = React.useState(loadName);
  const [code, setCode] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [config, setConfig] = React.useState<Partial<GameConfig>>({
    mapMode: 'standard',
    maxPlayers: 6,
    startingDiceCards: 5,
    startingEffectCards: 0,
    eliminationObjective: true,
    pregamePhase: false,
  });
  const [seed, setSeed] = React.useState('');

  const update = <K extends keyof GameConfig>(key: K, value: GameConfig[K]) => {
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const playerName = name.trim();
    if (!playerName || busy) return;
    saveName(playerName);
    setBusy(true);
    if (tab === 'create') {
      await createGame(playerName, {
        ...config,
        randomSeed: config.mapMode === 'random' && seed.trim() ? seed.trim() : undefined,
      });
    } else {
      await joinGame(code, playerName);
    }
    setBusy(false);
  };

  return (
    <main className="landing">
      <div className="landing-orb landing-orb-one" />
      <div className="landing-orb landing-orb-two" />

      <header className="landing-topbar">
        <div className="brand">
          <span className="brand-mark">TEG</span>
          <span className="brand-name">Online</span>
        </div>
        <LanguageToggle />
      </header>

      <section className="landing-hero">
        <p className="eyebrow">Táctica y Estrategia de la Guerra</p>
        <h1>{t('appName')}</h1>
        <p className="landing-tagline">{t('tagline')}</p>
        <ul className="landing-facts">
          <li>50 {t('countries').toLowerCase()}</li>
          <li>2–6 {t('players').toLowerCase()}</li>
          <li>56 {t('diceCards').toLowerCase()}</li>
        </ul>
      </section>

      <form className="landing-card" onSubmit={submit}>
        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'create'}
            className={tab === 'create' ? 'active' : ''}
            onClick={() => setTab('create')}
          >
            {t('createGame')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'join'}
            className={tab === 'join' ? 'active' : ''}
            onClick={() => setTab('join')}
          >
            {t('joinGame')}
          </button>
        </div>

        <label className="field">
          <span>{t('playerName')}</span>
          <input
            value={name}
            maxLength={24}
            placeholder={t('namePlaceholder')}
            onChange={(event) => setName(event.target.value)}
            autoFocus
          />
        </label>

        {tab === 'join' ? (
          <>
            <label className="field">
              <span>{t('gameCode')}</span>
              <input
                value={code}
                maxLength={5}
                placeholder={t('codePlaceholder')}
                className="code-input"
                onChange={(event) => setCode(event.target.value.toUpperCase())}
              />
            </label>
            <p className="form-hint">{t('joinHint')}</p>
          </>
        ) : (
          <>
            <p className="form-hint">{t('createHint')}</p>
            <div className="field">
              <span>{t('mapMode')}</span>
              <div className="choice-row">
                <button
                  type="button"
                  className={`choice${config.mapMode === 'standard' ? ' active' : ''}`}
                  onClick={() => update('mapMode', 'standard')}
                >
                  <strong>{t('standardMap')}</strong>
                  <small>50 · 6</small>
                </button>
                <button
                  type="button"
                  className={`choice${config.mapMode === 'random' ? ' active' : ''}`}
                  onClick={() => update('mapMode', 'random')}
                >
                  <strong>{t('randomMap')}</strong>
                  <small>{t('randomMapShort')}</small>
                </button>
              </div>
            </div>

            {config.mapMode === 'random' && (
              <label className="field">
                <span>{t('randomSeed')}</span>
                <input
                  value={seed}
                  placeholder="my-seed"
                  onChange={(event) => setSeed(event.target.value)}
                />
              </label>
            )}

            <div className="field-grid">
              <label className="field">
                <span>{t('maxPlayers')}</span>
                <select
                  value={config.maxPlayers ?? 6}
                  onChange={(event) => update('maxPlayers', Number(event.target.value))}
                >
                  {[2, 3, 4, 5, 6].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t('startingEffects')}</span>
                <select
                  value={config.startingEffectCards ?? 0}
                  onChange={(event) =>
                    update('startingEffectCards', Number(event.target.value))
                  }
                >
                  {[0, 1, 2, 3].map((value) => (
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
                  checked={config.eliminationObjective ?? true}
                  onChange={(event) => update('eliminationObjective', event.target.checked)}
                />
                <span>
                  <strong>{t('eliminationObjectives')}</strong>
                </span>
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={config.pregamePhase ?? false}
                  onChange={(event) => update('pregamePhase', event.target.checked)}
                />
                <span>
                  <strong>{t('pregamePhase')}</strong>
                </span>
              </label>
            </div>
          </>
        )}

        <button
          type="submit"
          className="primary-button wide-button"
          disabled={!connected || busy || name.trim().length === 0 || (tab === 'join' && code.length !== 5)}
        >
          {!connected ? t('connecting') : busy ? t('loading') : tab === 'create' ? t('create') : t('join')}
        </button>
      </form>

      <footer className="landing-footer">
        <span>{t('appName')}</span>
        <span>·</span>
        <span>TEG</span>
      </footer>
    </main>
  );
}
