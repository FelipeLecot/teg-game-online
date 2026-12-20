import type { ClientGameState } from '@teg/shared';
import { useI18n } from '../../lib/i18n.tsx';
import { colorHex, playerById } from '../../lib/gameUtils.ts';

export default function PlayerList({
  state,
  youId,
}: {
  state: ClientGameState;
  youId?: string;
}) {
  const { t } = useI18n();
  const ordered = [
    ...state.turnOrder
      .map((id) => playerById(state, id))
      .filter((player): player is NonNullable<typeof player> => player !== undefined),
    ...state.players.filter((player) => !state.turnOrder.includes(player.id)),
  ];

  return (
    <section className="panel players-panel">
      <header className="panel-header">
        <h2>{t('players')}</h2>
        <span className="badge">{state.players.filter((player) => !player.eliminated).length}</span>
      </header>
      <ul className="player-list">
        {ordered.map((player, index) => {
          const isCurrent = player.id === state.currentPlayerId;
          return (
            <li
              key={player.id}
              className={[
                'player-row',
                isCurrent ? 'current' : '',
                player.eliminated ? 'eliminated' : '',
                !player.connected ? 'offline' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span className="turn-index">{index + 1}</span>
              <span className="player-swatch" style={{ background: colorHex(player.color) }} />
              <div className="player-meta">
                <strong>
                  {player.name}
                  {player.id === youId && <em> · {t('you')}</em>}
                </strong>
                <small>
                  {t('countryCount', { count: player.countryCount })} · {player.diceCount}🎲 ·{' '}
                  {player.effectCount}🎴
                </small>
              </div>
              <div className="player-badges">
                {player.isHost && <span className="badge">{t('host')}</span>}
                {player.eliminated && <span className="badge danger">{t('eliminated')}</span>}
                {!player.connected && <span className="badge danger">{t('offline')}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
