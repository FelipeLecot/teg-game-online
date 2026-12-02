import type { ReactNode } from 'react';
import type { ClientGameState, DiceCard as DiceCardType } from '@teg/shared';
import DiceCard from '../DiceCard.tsx';
import { useI18n } from '../../lib/i18n.tsx';
import { countryById, playerById, playerName } from '../../lib/gameUtils.ts';

export function TurnPanel({
  state,
  busy,
  onEndTurn,
  onPassPregame,
}: {
  state: ClientGameState;
  busy: boolean;
  onEndTurn: () => void;
  onPassPregame: () => void;
}) {
  const { t } = useI18n();
  const youId = state.you?.id;
  const isMyTurn = state.phase === 'turn' && state.currentPlayerId === youId;
  const currentName = playerName(state, state.currentPlayerId);

  let title = t('waiting');
  let body: ReactNode = null;

  if (state.phase === 'turn') {
    title = isMyTurn ? t('yourTurn') : t('turnOf', { name: currentName });
    body = isMyTurn ? (
      <>
        <p className="hint">{t('attackHelp')}</p>
        <button className="primary-button" disabled={busy} onClick={onEndTurn}>
          {t('endTurn')}
        </button>
      </>
    ) : (
      <p className="hint">{t('waiting')}</p>
    );
  } else if (state.phase === 'defense') {
    const defender = playerById(state, state.pendingAttack?.defenderId);
    title = t('attackInProgress');
    body = (
      <p className="hint">
        {state.pendingAttack?.defenderId === youId
          ? t('defenseTitle')
          : t('waitingForDefense', { name: defender?.name ?? '—' })}
      </p>
    );
  } else if (state.phase === 'discard') {
    const names = state.pendingDiscard?.playerIds
      .map((id) => playerName(state, id))
      .join(', ');
    title = t('waitingForDiscard');
    body = <p className="hint">{t('discardWaiting', { names: names ?? '—' })}</p>;
  } else if (state.phase === 'pregame') {
    const current = state.pregamePlayerIds?.[0];
    title = t('pregameTitle');
    if (current === youId) {
      body = (
        <>
          <p className="hint">{t('pregameYourTurn')}</p>
          <button className="primary-button" disabled={busy} onClick={onPassPregame}>
            {t('pass')}
          </button>
        </>
      );
    } else {
      body = <p className="hint">{t('pregameWaiting', { name: playerName(state, current) })}</p>;
    }
  }

  return (
    <section className="panel turn-panel">
      <header className="panel-header">
        <h2>{title}</h2>
      </header>
      {body}
      <div className="turn-meta">
        <span>
          {t('round')} {state.round}
        </span>
        <span>{t('handLimit', { count: state.config.handLimit })}</span>
      </div>
      <p className="tiny-hint">{t('roundSummary')}</p>
    </section>
  );
}

export function AttackPanel({
  state,
  origin,
  target,
  card,
  busy,
  truce,
  onAttack,
  onClear,
}: {
  state: ClientGameState;
  origin?: string;
  target?: string;
  card?: DiceCardType;
  busy: boolean;
  truce?: boolean;
  onAttack: () => void;
  onClear: () => void;
}) {
  const { t, lang } = useI18n();
  const isMyTurn = state.phase === 'turn' && state.currentPlayerId === state.you?.id;
  const originName = origin ? countryById(state, origin)?.name[lang] : undefined;
  const targetName = target ? countryById(state, target)?.name[lang] : undefined;

  return (
    <section className="panel attack-panel">
      <header className="panel-header">
        <h2>{t('attack')}</h2>
      </header>
      <div className="attack-selection">
        <span className={originName ? 'filled' : ''}>{t('selectedOrigin', { name: originName ?? '—' })}</span>
        <span className={targetName ? 'filled' : ''}>{t('selectedTarget', { name: targetName ?? '—' })}</span>
        <span className={card ? 'filled' : ''}>{t('chooseCard')}: {card?.join('') ?? '—'}</span>
      </div>
      <div className="attack-actions">
        <button
          className="primary-button"
          disabled={!isMyTurn || truce || !origin || !target || !card || busy}
          onClick={onAttack}
        >
          {t('attack')}
        </button>
        <button className="ghost-button" onClick={onClear} disabled={busy}>
          {t('cancel')}
        </button>
      </div>
    </section>
  );
}

export function LastBattle({ state }: { state: ClientGameState }) {
  const { t, lang } = useI18n();
  const battle = state.lastAttack;
  if (!battle) return null;

  const attacker = playerById(state, battle.attackerId);
  const defender = playerById(state, battle.defenderId);
  const from = countryById(state, battle.fromCountryId);
  const to = countryById(state, battle.toCountryId);
  const result = battle.blocked
    ? t('blocked')
    : battle.conquered
      ? t('attackerWins')
      : t('defenderWins');

  return (
    <section className="panel last-battle">
      <header className="panel-header">
        <h2>{t('lastBattle')}</h2>
        <span className={`badge ${battle.conquered ? 'danger' : 'success'}`}>{result}</span>
      </header>
      <div className="battle-teams">
        <div>
          <small>{t('attacker')}</small>
          <strong>{attacker?.name ?? '—'}</strong>
          <span className="battle-country">
            {from?.name[lang]} → {to?.name[lang]}
          </span>
        </div>
        <div>
          <small>{t('defender')}</small>
          <strong>{defender?.name ?? '—'}</strong>
          <span className="battle-country">{to?.name[lang]}</span>
        </div>
      </div>
      <div className="battle-cards">
        <div className="battle-card-stack">
          <DiceCard values={battle.attackEffectiveCard ?? battle.attackCard} compact />
          {(battle.attackModifierValue ?? 0) !== 0 && (
            <span
              className={`modifier-chip${(battle.attackModifierValue ?? 0) > 0 ? ' positive' : ' negative'}`}
            >
              {(battle.attackModifierValue ?? 0) > 0 ? '+' : ''}
              {battle.attackModifierValue}
              ⚔
            </span>
          )}
        </div>
        <span className="battle-vs">vs</span>
        {battle.defenseCard ? (
          <div className="battle-card-stack">
            <DiceCard values={battle.defenseEffectiveCard ?? battle.defenseCard} compact />
            {(battle.defenseModifierValue ?? 0) !== 0 && (
              <span
                className={`modifier-chip${(battle.defenseModifierValue ?? 0) > 0 ? ' positive' : ' negative'}`}
              >
                {(battle.defenseModifierValue ?? 0) > 0 ? '+' : ''}
                {battle.defenseModifierValue}
                🛡
              </span>
            )}
          </div>
        ) : (
          <span className="battle-blocked">{battle.blocked ? '🛡️' : '—'}</span>
        )}
      </div>
      {!battle.blocked && (
        <p className="battle-score">
          {battle.attackerWinsSlots} – {battle.defenderWinsSlots}
        </p>
      )}
    </section>
  );
}
