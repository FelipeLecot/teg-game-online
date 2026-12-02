import type { ClientGameState, DiceCard as DiceCardType, EffectCardInstance, EffectCardKind } from '@teg/shared';
import { EFFECT_CARDS } from '@teg/shared';
import DiceCard from '../DiceCard.tsx';
import { useI18n } from '../../lib/i18n.tsx';

const sameCard = (left: DiceCardType, right: DiceCardType) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

export function DiceHand({
  state,
  selected,
  onSelect,
  disabled,
}: {
  state: ClientGameState;
  selected?: DiceCardType;
  onSelect: (card: DiceCardType) => void;
  disabled: boolean;
}) {
  const { t } = useI18n();
  const cards = state.you?.diceCards ?? [];
  const limit = state.config.handLimit;

  return (
    <section className="panel hand-panel">
      <header className="panel-header">
        <h2>{t('diceCards')}</h2>
        <span className="badge">
          {cards.length}/{limit}
        </span>
      </header>
      {cards.length === 0 ? (
        <p className="empty-state">{t('noDiceCards')}</p>
      ) : (
        <div className="dice-hand">
          {cards.map((card, index) => (
            <DiceCard
              key={card.join('-')}
              values={card}
              index={index}
              total={cards.length}
              compact={cards.length > 8}
              selected={selected !== undefined && sameCard(selected, card)}
              disabled={disabled}
              onClick={disabled ? undefined : () => onSelect(card)}
            />
          ))}
        </div>
      )}
      <p className="hand-hint">{t('attackHelp')}</p>
    </section>
  );
}

const ICONS: Record<EffectCardKind, string> = {
  spy: '🕵️',
  steal: '🎴',
  'extra-dice': '🎲',
  'instant-conquer': '⚔️',
  'block-attack': '🛡️',
  'conditional-conquer': '🌍',
  salvage: '♻️',
  sabotage: '💥',
  rally: '📣',
  fortify: '🏰',
  'sabotage-country': '🧨',
  'weaken-player': '🥀',
  truce: '🕊️',
};

export function EffectHand({
  state,
  onPlay,
  disabled,
}: {
  state: ClientGameState;
  onPlay: (card: EffectCardInstance) => void;
  disabled: boolean;
}) {
  const { t, lang } = useI18n();
  const cards = state.you?.effectCards ?? [];
  const isMyTurn = state.phase === 'turn' && state.currentPlayerId === state.you?.id;
  const isPregameTurn = state.phase === 'pregame' && state.pregamePlayerIds?.[0] === state.you?.id;

  return (
    <section className="panel hand-panel">
      <header className="panel-header">
        <h2>{t('effectCards')}</h2>
        <span className="badge">{cards.length}</span>
      </header>
      {cards.length === 0 ? (
        <p className="empty-state">{t('noEffectCards')}</p>
      ) : (
        <ul className="effect-hand">
          {cards.map((card) => {
            const definition = EFFECT_CARDS[card.kind];
            const timingLabel =
              definition.timing === 'anytime'
                ? t('anyTime')
                : definition.timing === 'battle'
                  ? t('battleCard')
                  : t('ownTurn');
            const needsOwnTurn = definition.timing === 'own-turn';
            const isBattleOnly = definition.timing === 'battle';
            const blockedByPhase =
              disabled ||
              isBattleOnly ||
              (needsOwnTurn && !isMyTurn) ||
              (state.phase === 'pregame' && !isPregameTurn) ||
              state.phase === 'discard' ||
              state.phase === 'ended';
            const cannotPlayHere =
              state.phase === 'defense' && card.kind === 'instant-conquer';

            return (
              <li key={card.id} className={`effect-card effect-${card.kind}`}>
                <div className="effect-icon">{ICONS[card.kind]}</div>
                <div className="effect-body">
                  <div className="effect-title">
                    <strong>{definition.name[lang]}</strong>
                    <span className="badge subtle">{timingLabel}</span>
                  </div>
                  <p>{definition.description[lang]}</p>
                </div>
                <button
                  type="button"
                  className="small-button"
                  disabled={blockedByPhase || cannotPlayHere}
                  onClick={() => onPlay(card)}
                  title={
                    isBattleOnly
                      ? t('defensive')
                      : cannotPlayHere
                        ? t('waiting')
                        : undefined
                  }
                >
                  {t('play')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
