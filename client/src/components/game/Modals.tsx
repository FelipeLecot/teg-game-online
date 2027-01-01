import React from 'react';
import type {
  ClientGameState,
  DiceCard as DiceCardType,
  EffectCardInstance,
  EffectCardKind,
  EffectResultEvent,
} from '@teg/shared';
import { COLOR_NAMES, EFFECT_CARDS } from '@teg/shared';
import Modal from '../Modal.tsx';
import DiceCard from '../DiceCard.tsx';
import { useI18n } from '../../lib/i18n.tsx';
import { countryById, colorHex, playerById, playerName } from '../../lib/gameUtils.ts';

export function DefenseModal({
  state,
  busy,
  onDefend,
  onDefer,
  onPlaySpecial,
}: {
  state: ClientGameState;
  busy: boolean;
  onDefend: (choice: { type: 'random' } | { type: 'own'; card: DiceCardType } | { type: 'block'; cardId: string }) => void;
  onDefer: () => void;
  onPlaySpecial: (card: EffectCardInstance) => void;
}) {
  const { t, lang } = useI18n();
  const [selected, setSelected] = React.useState<DiceCardType | undefined>();
  const attack = state.pendingAttack;
  const you = state.you;
  if (!attack || !you) return null;

  const from = countryById(state, attack.fromCountryId);
  const to = countryById(state, attack.toCountryId);
  const blockCards = you.effectCards.filter((card) => card.kind === 'block-attack');
  const playableSpecials = you.effectCards.filter(
    (card) =>
      EFFECT_CARDS[card.kind].timing === 'anytime' && card.kind !== 'instant-conquer',
  );

  return (
    <Modal
      title={t('defenseTitle')}
      onClose={onDefer}
      wide
      footer={
        <button type="button" className="ghost-button" onClick={onDefer}>
          {t('deferDefense')}
        </button>
      }
    >
      <div className="battle-header">
        <div>
          <small>{t('attacker')}</small>
          <strong>{playerName(state, attack.attackerId)}</strong>
          <span className="battle-country">
            {from?.name[lang]} → {to?.name[lang]}
          </span>
        </div>
        <div className="battle-attack-card">
          <small>{t('attackCard')}</small>
          <div
            className="dice-card compact card-back"
            role="img"
            aria-label={t('hiddenAttackCard')}
          >
            <span className="card-back-mark">?</span>
          </div>
        </div>
      </div>

      <div className="defense-grid">
        <div className="defense-column">
          <h3>{t('drawRandom')}</h3>
          <p className="hint">
            {t('defenseCard')}: {t('random')}
          </p>
          <button
            className="primary-button wide-button"
            disabled={busy}
            onClick={() => onDefend({ type: 'random' })}
          >
            {t('drawRandom')}
          </button>
        </div>

        <div className="defense-column">
          <h3>{t('useOwnCard')}</h3>
          {you.diceCards.length === 0 ? (
            <p className="empty-state">{t('noDiceCards')}</p>
          ) : (
            <>
              <div className="dice-hand">
                {you.diceCards.map((card, index) => (
                  <DiceCard
                    key={card.join('-')}
                    values={card}
                    index={index}
                    total={you.diceCards.length}
                    selected={
                      selected !== undefined &&
                      selected.length === card.length &&
                      selected.every((value, valueIndex) => value === card[valueIndex])
                    }
                    compact
                    onClick={() => setSelected(card)}
                  />
                ))}
              </div>
              <button
                className="primary-button"
                disabled={!selected || busy}
                onClick={() => selected && onDefend({ type: 'own', card: selected })}
              >
                {t('confirm')}
              </button>
            </>
          )}
        </div>
      </div>

      {playableSpecials.length > 0 && (
        <div className="block-section defense-specials">
          <h3>{t('defenseSpecials')}</h3>
          <div className="block-buttons">
            {playableSpecials.map((card) => (
              <button
                key={card.id}
                type="button"
                className="small-button"
                disabled={busy}
                title={EFFECT_CARDS[card.kind].description[lang]}
                onClick={() => onPlaySpecial(card)}
              >
                ▶ {EFFECT_CARDS[card.kind].name[lang]}
              </button>
            ))}
          </div>
        </div>
      )}

      {blockCards.length > 0 && (
        <div className="block-section">
          <h3>{t('blockAttack')}</h3>
          <div className="block-buttons">
            {blockCards.map((card) => (
              <button
                key={card.id}
                className="ghost-button"
                disabled={busy}
                onClick={() => onDefend({ type: 'block', cardId: card.id })}
              >
                🛡️ {EFFECT_CARDS[card.kind].name[lang]}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

export function DiscardModal({
  state,
  busy,
  onDiscard,
}: {
  state: ClientGameState;
  busy: boolean;
  onDiscard: (dice: DiceCardType[], effects: string[]) => void;
}) {
  const { t, lang } = useI18n();
  const you = state.you;
  const [dice, setDice] = React.useState<Set<string>>(new Set());
  const [effects, setEffects] = React.useState<Set<string>>(new Set());

  if (!you) return null;
  const excess = state.pendingDiscard?.excessByPlayer[you.id] ?? 0;
  const selectedCount = dice.size + effects.size;

  const toggleDice = (card: DiceCardType) => {
    const key = card.join('-');
    setDice((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleEffect = (id: string) => {
    setEffects((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const submit = () => {
    const chosenDice = you.diceCards.filter((card) => dice.has(card.join('-')));
    onDiscard(chosenDice, [...effects]);
  };

  return (
    <Modal title={t('discardTitle')} dismissable={false} wide>
      <p className="hint">{t('discardHint', { count: excess })}</p>
      <div className="discard-summary">
        <span>
          {t('required')}: <strong>{excess}</strong>
        </span>
        <span>
          {t('selected')}: <strong>{selectedCount}</strong>
        </span>
      </div>

      {you.diceCards.length > 0 && (
        <>
          <h3>{t('diceCards')}</h3>
          <div className="dice-hand discard-hand">
            {you.diceCards.map((card, index) => (
              <DiceCard
                key={card.join('-')}
                values={card}
                index={index}
                total={you.diceCards.length}
                compact
                selected={dice.has(card.join('-'))}
                onClick={() => toggleDice(card)}
              />
            ))}
          </div>
        </>
      )}

      {you.effectCards.length > 0 && (
        <>
          <h3>{t('effectCards')}</h3>
          <ul className="discard-effects">
            {you.effectCards.map((card) => (
              <li key={card.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={effects.has(card.id)}
                    onChange={() => toggleEffect(card.id)}
                  />
                  <span>{EFFECT_CARDS[card.kind].name[lang]}</span>
                </label>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="modal-footer inline-footer">
        <button
          className="primary-button"
          disabled={selectedCount < excess || busy}
          onClick={submit}
        >
          {t('discardSelected')}
        </button>
      </div>
    </Modal>
  );
}

export function PlayerTargetModal({
  state,
  kind,
  cardName,
  onSelect,
  onClose,
}: {
  state: ClientGameState;
  kind: EffectCardKind;
  cardName: string;
  onSelect: (playerId: string) => void;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const youId = state.you?.id;
  const players = state.players.filter((player) => {
    if (player.id === youId || player.eliminated) return false;
    if (kind === 'steal') return player.diceCount + player.effectCount > 0;
    return true;
  });

  return (
    <Modal title={t('targetingPlayer', { card: cardName })} onClose={onClose}>
      {players.length === 0 ? (
        <p className="empty-state">{t('noTargets')}</p>
      ) : (
        <ul className="target-list">
          {players.map((player) => (
            <li key={player.id}>
              <button
                type="button"
                className="target-row"
                onClick={() => onSelect(player.id)}
              >
                <span className="player-swatch" style={{ background: colorHex(player.color) }} />
                <span>
                  <strong>{player.name}</strong>
                  <small>
                    {player.diceCount}🎲 · {player.effectCount}🎴
                  </small>
                </span>
                <span className={`color-chip color-${player.color}`}>
                  {COLOR_NAMES[player.color][lang]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="ghost-button" onClick={onClose}>
        {t('cancel')}
      </button>
    </Modal>
  );
}

export function EffectResultModal({
  event,
  state,
  onClose,
}: {
  event: EffectResultEvent;
  state: ClientGameState;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();

  if (event.kind === 'spy') {
    const target = playerById(state, event.targetPlayerId);
    return (
      <Modal title={t('spyTitle')} onClose={onClose}>
        <p className="hint">{t('spyHand', { name: target?.name ?? '-' })}</p>
        {event.diceCards && event.diceCards.length > 0 && (
          <div className="dice-hand">
            {event.diceCards.map((card, index) => (
              <DiceCard key={card.join('-')} values={card} index={index} total={event.diceCards!.length} compact />
            ))}
          </div>
        )}
        {event.effectCards && event.effectCards.length > 0 ? (
          <ul className="spy-cards">
            {event.effectCards.map((card) => (
              <li key={card.id}>🎴 {EFFECT_CARDS[card.kind].name[lang]}</li>
            ))}
          </ul>
        ) : (
          <p className="empty-state">{t('noEffectCards')}</p>
        )}
        <button className="primary-button" onClick={onClose}>
          {t('close')}
        </button>
      </Modal>
    );
  }

  if (event.kind === 'steal') {
    const target = playerById(state, event.targetPlayerId);
    const stolen = event.stolen;
    const label =
      stolen?.type === 'dice'
        ? stolen.card.join('')
        : stolen?.type === 'effect'
          ? EFFECT_CARDS[stolen.card.kind].name[lang]
          : '-';
    return (
      <Modal title={t('stealTitle')} onClose={onClose}>
        <p className="hint">{t('stole', { card: label, name: target?.name ?? '-' })}</p>
        {stolen?.type === 'dice' && <DiceCard values={stolen.card} compact />}
        <button className="primary-button" onClick={onClose}>
          {t('close')}
        </button>
      </Modal>
    );
  }

  return null;
}

export function GameOverModal({
  state,
  busy,
  onRematch,
  onLeave,
}: {
  state: ClientGameState;
  busy: boolean;
  onRematch: () => void;
  onLeave: () => void;
}) {
  const { t, lang } = useI18n();
  const winner = playerById(state, state.winnerId);
  const objectives = state.revealedObjectives ?? {};
  const isHost = state.you?.isHost ?? false;
  const connectedPlayers = state.players.filter((player) => player.connected).length;
  const enoughPlayers = connectedPlayers >= 2;

  return (
    <Modal title={t('gameOver')} dismissable={false} wide>
      <div className="winner-block">
        <span className="winner-swatch" style={{ background: colorHex(winner?.color) }} />
        <h3>{t('winner', { name: winner?.name ?? '-' })}</h3>
        {state.winnerId && objectives[state.winnerId] && (
          <>
            <small>{t('winningObjective')}</small>
            <p>{objectives[state.winnerId].description[lang]}</p>
          </>
        )}
      </div>

      <h3>{t('allObjectives')}</h3>
      <ul className="objectives-reveal">
        {state.players.map((player) => (
          <li key={player.id} className={player.id === state.winnerId ? 'winner' : ''}>
            <span className="player-swatch" style={{ background: colorHex(player.color) }} />
            <div>
              <strong>{player.name}</strong>
              <p>{objectives[player.id]?.description[lang] ?? t('noObjective')}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="modal-actions-row">
        {isHost ? (
          <button
            className="primary-button"
            disabled={busy || !enoughPlayers}
            onClick={onRematch}
          >
            {t('rematch')}
          </button>
        ) : (
          <span className="form-hint">{t('rematchWaitingHost')}</span>
        )}
        <button className="ghost-button" onClick={onLeave} disabled={busy}>
          {t('backToLobby')}
        </button>
      </div>
      {isHost && !enoughPlayers && <p className="form-hint">{t('needPlayers')}</p>}
    </Modal>
  );
}
