import type { ClientGameState } from '@teg/shared';
import { useI18n } from '../../lib/i18n.tsx';
import { colorHex, playerById } from '../../lib/gameUtils.ts';

export default function LogPanel({ state }: { state: ClientGameState }) {
  const { t, lang } = useI18n();
  const entries = state.log.slice(-14).reverse();

  return (
    <section className="panel log-panel">
      <header className="panel-header">
        <h2>{t('log')}</h2>
      </header>
      {entries.length === 0 ? (
        <p className="empty-state">{t('noLog')}</p>
      ) : (
        <ul className="log-list">
          {entries.map((entry) => {
            const player = playerById(state, entry.playerId);
            return (
              <li key={entry.id}>
                <span
                  className="log-dot"
                  style={{ background: player ? colorHex(player.color) : '#64748b' }}
                />
                <span>{entry.message[lang]}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
