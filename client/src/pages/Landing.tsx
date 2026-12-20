import React from 'react';
import { DEFAULT_CONFIG, type GameConfig } from '@teg/shared';
import GameSettings from '../components/GameSettings.tsx';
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
  const [config, setConfig] = React.useState<GameConfig>(() => ({ ...DEFAULT_CONFIG }));

  const applyConfigPatch = (patch: Partial<GameConfig>) => {
    setConfig((current) => ({ ...current, ...patch }));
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
        randomSeed: config.mapMode === 'random' ? config.randomSeed?.trim() || undefined : undefined,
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
                onChange={(event) => setCode(event.target.value.toUpperCase().replace(/\s+/g, ''))}
              />
            </label>
            <p className="form-hint">{t('joinHint')}</p>
          </>
        ) : (
          <>
            <p className="form-hint">{t('createHint')}</p>
            <GameSettings config={config} onChange={applyConfigPatch} />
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
