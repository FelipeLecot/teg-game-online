import { GameProvider, useGame } from './lib/game.tsx';
import { I18nProvider, useI18n } from './lib/i18n.tsx';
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
  if (booting) screen = <Splash />;
  else if (state?.phase === 'lobby') screen = <Lobby />;
  else if (state) screen = <Game />;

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
