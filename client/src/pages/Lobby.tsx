import React from 'react';
import { COLOR_NAMES, type GameConfig } from '@teg/shared';
import GameSettings from '../components/GameSettings.tsx';
import LanguageToggle from '../components/LanguageToggle.tsx';
import { useGame } from '../lib/game.tsx';
import { colorHex } from '../lib/gameUtils.ts';
import { useI18n } from '../lib/i18n.tsx';

export default function Lobby() {
  const { t, lang } = useI18n();
  const { state, connected, startGame, updateConfig, leaveGame } = useGame();
  const [copied, setCopied] = React.useState(false);
  const [starting, setStarting] = React.useState(false);

  if (!state) return null;
  const you = state.you;
  const isHost = you?.isHost ?? false;
  const connectedPlayers = state.players.filter((player) => player.connected).length;
  const canStart = isHost && connectedPlayers >= 2 && connected;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(state.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const update = (patch: Partial<GameConfig>) => {
    void updateConfig(patch);
  };

  const handleStart = async () => {
    setStarting(true);
    await startGame();
    setStarting(false);
  };

  return (
    <main className="lobby">
      <header className="lobby-topbar">
        <div className="brand">
          <span className="brand-mark">TEG</span>
          <span className="brand-name">Online</span>
        </div>
        <div className="lobby-topbar-actions">
          <span className={`connection-pill${connected ? ' online' : ' offline'}`}>
            <span className="dot" />
            {connected ? t('connected') : t('disconnected')}
          </span>
          <LanguageToggle />
          <button className="ghost-button" onClick={() => void leaveGame()}>
            {t('leave')}
          </button>
        </div>
      </header>

      <section className="lobby-main">
        <div className="lobby-code-card">
          <div>
            <p className="eyebrow">{t('waitingRoom')}</p>
            <h1>{t('gameCode')}</h1>
          </div>
          <div className="code-display">
            <span>{state.code}</span>
            <button className="ghost-button" onClick={() => void copyCode()}>
              {copied ? t('copied') : t('copy')}
            </button>
          </div>
          <p className="form-hint">{t('joinHint')}</p>
        </div>

        <div className="lobby-grid">
          <section className="panel">
            <header className="panel-header">
              <h2>
                {t('players')} · {state.players.length}/{state.config.maxPlayers}
              </h2>
            </header>
            <ul className="lobby-players">
              {state.players.map((player) => (
                <li key={player.id} className={player.connected ? '' : 'offline'}>
                  <span
                    className="player-swatch"
                    style={{ background: colorHex(player.color) }}
                  />
                  <div className="player-meta">
                    <strong>
                      {player.name}
                      {player.id === you?.id && <em> · {t('you')}</em>}
                    </strong>
                    <small className={`color-name color-${player.color}`}>
                      {COLOR_NAMES[player.color][lang]}
                    </small>
                  </div>
                  <div className="player-badges">
                    {player.isHost && <span className="badge">{t('host')}</span>}
                    {!player.connected && <span className="badge danger">{t('offline')}</span>}
                  </div>
                </li>
              ))}
              {Array.from({
                length: Math.max(0, state.config.maxPlayers - state.players.length),
              }).map((_, index) => (
                <li key={`empty-${index}`} className="empty-slot">
                  <span className="player-swatch empty" />
                  <span>{t('waiting')}</span>
                </li>
              ))}
            </ul>
            {connectedPlayers < 2 && <p className="form-hint">{t('waitingForPlayers')}</p>}
          </section>

          <section className="panel">
            <header className="panel-header">
              <h2>{t('settings')}</h2>
              {!isHost && <span className="badge">{t('hostOnly')}</span>}
            </header>
            <GameSettings config={state.config} disabled={!isHost} minPlayers={state.players.length} onChange={update} />
          </section>
        </div>

        <div className="lobby-actions">
          {!isHost && <p className="form-hint">{t('hostOnly')}</p>}
          {isHost && connectedPlayers < 2 && (
            <p className="form-hint">{t('needPlayers')}</p>
          )}
          <button
            className="primary-button"
            disabled={!canStart || starting}
            onClick={() => void handleStart()}
          >
            {starting ? t('loading') : t('startGame')}
          </button>
        </div>
      </section>
    </main>
  );
}
