import React from 'react';
import { GameProvider, useGame } from './lib/game.tsx';
import { I18nProvider, useI18n } from './lib/i18n.tsx';
import { startAnalytics, trackPage } from './lib/analytics.ts';
import { analyticsId } from './lib/appConfig.ts';
import { consentText } from './lib/i18n.tsx';
import { localizeError } from './lib/errors.ts';
import { Toast } from './components/Toast.tsx';
import Landing from './pages/Landing.tsx';
import Lobby from './pages/Lobby.tsx';
import Game from './pages/Game.tsx';
import './styles.css';

function Splash() {
  const { t } = useI18n();
  return (
    <main className="splash">
      <div className="brand large">
        <span className="brand-mark">TEG</span>
        <span className="brand-name">Online</span>
      </div>
      <div className="spinner" />
      <p>{t('connecting')}</p>
    </main>
  );
}

function Screens() {
  const { t } = useI18n();
  const { state, booting, error, clearError } = useGame();

  let screen = <Landing />;
  let path: string | null = '/';
  if (booting) {
    screen = <Splash />;
    path = null;
  } else if (state?.phase === 'lobby') {
    screen = <Lobby />;
    path = '/lobby';
  } else if (state) {
    screen = <Game />;
    path = '/game';
  }

  React.useEffect(() => {
    if (path) trackPage(path);
  }, [path]);

  React.useEffect(() => {
    void analyticsId.then((id) => startAnalytics(id, consentText(t)));
  }, [t]);

  return (
    <>
      {screen}
      <Toast
        message={error ? localizeError(t, error) : null}
        onDismiss={clearError}
      />
    </>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <GameProvider>
        <Screens />
      </GameProvider>
    </I18nProvider>
  );
}
