import React from 'react';
import {
  EFFECT_CARDS,
  type ClientGameState,
  type DiceCard as DiceCardType,
  type EffectCardInstance,
} from '@teg/shared';
import Board from '../components/game/Board.tsx';
import PlayerList from '../components/game/PlayerList.tsx';
import ObjectiveCard from '../components/game/ObjectiveCard.tsx';
import LogPanel from '../components/game/LogPanel.tsx';
import { DiceHand, EffectHand } from '../components/game/Hands.tsx';
import { AttackPanel, LastBattle, TurnPanel } from '../components/game/TurnPanel.tsx';
import {
  DefenseModal,
  DiscardModal,
  EffectResultModal,
  GameOverModal,
  PlayerTargetModal,
} from '../components/game/Modals.tsx';
import LanguageToggle from '../components/LanguageToggle.tsx';
import ConfirmDialog from '../components/ConfirmDialog.tsx';
import { useGame } from '../lib/game.tsx';
import { useI18n } from '../lib/i18n.tsx';
import {
  colorHex,
  countryById,
  playerById,
  validAttackTargets,
  validEffectCountries,
} from '../lib/gameUtils.ts';

const sameCard = (left: DiceCardType, right: DiceCardType) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

const phaseLabelKey = (state: ClientGameState): string => {
  switch (state.phase) {
    case 'turn':
      return 'phaseTurn';
    case 'defense':
      return 'phaseDefense';
    case 'discard':
      return 'phaseDiscard';
    case 'pregame':
      return 'phasePregame';
    case 'ended':
      return 'phaseEnded';
    default:
      return 'waiting';
  }
};

export default function Game() {
  const { t, lang } = useI18n();
  const {
    state,
    connected,
    attack,
    defend,
    playEffect,
    endTurn,
    discard,
    passPregame,
    leaveGame,
    effectResult,
    clearEffectResult,
    rematch,
  } = useGame();
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const [origin, setOrigin] = React.useState<string | undefined>();
  const [target, setTarget] = React.useState<string | undefined>();
  const [card, setCard] = React.useState<DiceCardType | undefined>();
  const [effectTarget, setEffectTarget] = React.useState<EffectCardInstance | null>(null);
  const [playerTarget, setPlayerTarget] = React.useState<EffectCardInstance | null>(null);
  const [defenseOpen, setDefenseOpen] = React.useState(true);

  React.useEffect(() => {
    if (!localError) return;
    const timer = window.setTimeout(() => setLocalError(null), 4000);
    return () => window.clearTimeout(timer);
  }, [localError]);

  React.useEffect(() => {
    setOrigin(undefined);
    setTarget(undefined);
    setCard(undefined);
    setEffectTarget(null);
    setPlayerTarget(null);
  }, [state?.currentPlayerId, state?.phase]);

  React.useEffect(() => {
    if (!effectTarget) return;
    const stillHave = state?.you?.effectCards.some((item) => item.id === effectTarget.id);
    if (!stillHave) setEffectTarget(null);
  }, [state?.you?.effectCards, effectTarget]);

  const defenseKey = `${state?.pendingAttack?.attackerId ?? ''}-${state?.pendingAttack?.toCountryId ?? ''}`;
  React.useEffect(() => {
    if (state?.phase === 'defense') setDefenseOpen(true);
  }, [state?.phase, defenseKey]);

  if (!state) return null;
  const you = state.you;
  const isMyTurn = state.phase === 'turn' && state.currentPlayerId === you?.id;
  const pendingAttack = state.pendingAttack;
  const isDefender = state.phase === 'defense' && pendingAttack?.defenderId === you?.id;
  const mustDiscard =
    state.phase === 'discard' &&
    you !== null &&
    (state.pendingDiscard?.playerIds.includes(you.id) ?? false);
  const isPregameTurn =
    state.phase === 'pregame' && state.pregamePlayerIds?.[0] === you?.id;
  const effectTargets = effectTarget
    ? new Set(validEffectCountries(state, you?.id ?? '', effectTarget.kind))
    : undefined;
  const boardDisabled =
    !you ||
    you.eliminated ||
    pending ||
    (!effectTarget && (!isMyTurn || state.phase !== 'turn'));
  const currentPlayer = playerById(state, state.currentPlayerId);

  const run = async (action: () => Promise<boolean>) => {
    setPending(true);
    const ok = await action();
    setPending(false);
    return ok;
  };

  const handleCountryClick = async (countryId: string) => {
    if (effectTarget) {
      if (pending || !you || you.eliminated) return;
      if (!effectTargets?.has(countryId)) return;
      const ok = await run(() => playEffect(effectTarget.id, countryId));
      if (ok) setEffectTarget(null);
      return;
    }
    if (!you || you.eliminated || !isMyTurn || pending) return;
    const owner = state.owners[countryId];
    if (owner === you.id) {
      if (origin === countryId) {
        setOrigin(undefined);
        setTarget(undefined);
        return;
      }
      setOrigin(countryId);
      if (target) {
        const country = countryById(state, countryId);
        if (!country?.neighbors.includes(target)) setTarget(undefined);
      }
      return;
    }
    if (origin && validAttackTargets(state, you.id, origin).includes(countryId)) {
      setTarget(countryId);
    }
  };

  const handlePlayEffect = (item: EffectCardInstance) => {
    const definition = EFFECT_CARDS[item.kind];
    if (definition.target === 'player') {
      setPlayerTarget(item);
      return;
    }
    if (definition.target === 'country') {
      const valid = validEffectCountries(state, you?.id ?? '', item.kind);
      if (valid.length === 0) {
        setLocalError(t('noTargets'));
        return;
      }
      setEffectTarget(item);
      return;
    }
    void run(() => playEffect(item.id));
  };

  const handlePlayerTarget = async (playerId: string) => {
    if (!playerTarget) return;
    const ok = await run(() => playEffect(playerTarget.id, playerId));
    if (ok) setPlayerTarget(null);
  };

  const handleAttack = async () => {
    if (!origin || !target || !card) return;
    const ok = await run(() => attack(origin, target, card));
    if (ok) {
      setTarget(undefined);
      setCard(undefined);
    }
  };

  const handleDefend = async (
    choice: { type: 'random' } | { type: 'own'; card: DiceCardType } | { type: 'block'; cardId: string },
  ) => {
    await run(() => defend(choice));
  };

  const handleDiscard = async (dice: DiceCardType[], effects: string[]) => {
    await run(() => discard(dice, effects));
  };

  const handleEndTurn = async () => {
    const ok = await run(endTurn);
    if (ok) {
      setOrigin(undefined);
      setTarget(undefined);
      setCard(undefined);
    }
  };

  const totalHand = (you?.diceCards.length ?? 0) + (you?.effectCards.length ?? 0);

  return (
    <main className="game-shell">
      <header className="game-topbar">
        <div className="brand">
          <span className="brand-mark">TEG</span>
          <span className="brand-name">Online</span>
        </div>
        <div className="game-meta">
          <span className="code-chip">{state.code}</span>
          <span className="meta-pill">
            {t('round')} {state.round}
          </span>
          <span className="meta-pill">
            <span className="dot" style={{ background: colorHex(currentPlayer?.color) }} />
            {currentPlayer?.name ?? '—'}
          </span>
          <span className={`meta-pill phase-${state.phase}`}>{t(phaseLabelKey(state))}</span>
        </div>
        <div className="game-topbar-actions">
          <span className={`connection-pill${connected ? ' online' : ' offline'}`}>
            <span className="dot" />
            {connected ? t('connected') : t('offline')}
          </span>
          <LanguageToggle />
          <button
            className="ghost-button"
            onClick={() => {
              if (state.phase === 'ended') void leaveGame();
              else setConfirmLeave(true);
            }}
          >
            {t('leave')}
          </button>
        </div>
      </header>

      {!connected && <div className="connection-banner">{t('disconnected')}</div>}
      {you?.eliminated && state.phase !== 'ended' && (
        <div className="spectator-banner">{t('youWereEliminated')}</div>
      )}
      {localError && <div className="local-error">{localError}</div>}

      <div className="game-layout">
        <aside className="game-side left-side">
          <PlayerList state={state} youId={you?.id} />
          <ObjectiveCard state={state} youId={you?.id} />
          <LogPanel state={state} />
        </aside>

        <section className="game-center">
          <div className="board-wrap">
            <Board
              state={state}
              youId={you?.id}
              selectedOrigin={origin}
              selectedTarget={target}
              effectTargets={effectTargets}
              onCountryClick={(countryId) => void handleCountryClick(countryId)}
              disabled={boardDisabled}
            />
          </div>

          {effectTarget && (
            <div className="target-banner">
              <span>
                {t('targetingCountry', { card: EFFECT_CARDS[effectTarget.kind].name[lang] })}
              </span>
              <button className="ghost-button" onClick={() => setEffectTarget(null)}>
                {t('cancelTargeting')}
              </button>
            </div>
          )}

          {state.phase === 'defense' && !isDefender && (
            <div className="target-banner">
              <span>
                {t('waitingForDefense', {
                  name: playerById(state, pendingAttack?.defenderId)?.name ?? '—',
                })}
              </span>
            </div>
          )}

          {isDefender && !defenseOpen && (
            <div className="target-banner defense-banner">
              <span>{t('defenseTitle')}</span>
              <button className="primary-button small-button" onClick={() => setDefenseOpen(true)}>
                {t('defend')}
              </button>
            </div>
          )}

          {state.phase === 'discard' && !mustDiscard && (
            <div className="target-banner">
              <span>
                {t('discardWaiting', {
                  names:
                    state.pendingDiscard?.playerIds
                      .map((id) => playerById(state, id)?.name ?? '—')
                      .join(', ') ?? '—',
                })}
              </span>
            </div>
          )}

          {state.phase === 'pregame' && !isPregameTurn && (
            <div className="target-banner">
              <span>
                {t('pregameWaiting', {
                  name: playerById(state, state.pregamePlayerIds?.[0])?.name ?? '—',
                })}
              </span>
            </div>
          )}

          <LastBattle state={state} />
        </section>

        <aside className="game-side right-side">
          <TurnPanel
            state={state}
            busy={pending}
            onEndTurn={() => void handleEndTurn()}
            onPassPregame={() => void run(passPregame)}
          />

          <AttackPanel
            state={state}
            origin={origin}
            target={target}
            card={card}
            busy={pending}
            onAttack={() => void handleAttack()}
            onClear={() => {
              setOrigin(undefined);
              setTarget(undefined);
              setCard(undefined);
            }}
          />

          <DiceHand
            state={state}
            selected={card}
            onSelect={(next) => setCard((current) => (current && sameCard(current, next) ? undefined : next))}
            disabled={!isMyTurn || pending || state.phase !== 'turn' || Boolean(you?.eliminated)}
          />

          <EffectHand
            state={state}
            disabled={pending || Boolean(you?.eliminated) || state.phase === 'ended'}
            onPlay={handlePlayEffect}
          />

          <p className="tiny-hint">
            {t('cardsInHand')}: {totalHand}/{state.config.handLimit}
          </p>
        </aside>
      </div>

      {isDefender && defenseOpen && (
        <DefenseModal
          state={state}
          busy={pending}
          onDefend={(choice) => void handleDefend(choice)}
          onDefer={() => setDefenseOpen(false)}
          onPlaySpecial={handlePlayEffect}
        />
      )}
      {mustDiscard && (
        <DiscardModal state={state} busy={pending} onDiscard={(dice, effects) => void handleDiscard(dice, effects)} />
      )}
      {playerTarget && (
        <PlayerTargetModal
          state={state}
          kind={playerTarget.kind}
          cardName={EFFECT_CARDS[playerTarget.kind].name[lang]}
          onSelect={(playerId) => void handlePlayerTarget(playerId)}
          onClose={() => setPlayerTarget(null)}
        />
      )}
      {effectResult && (
        <EffectResultModal event={effectResult.event} state={state} onClose={clearEffectResult} />
      )}
      {state.phase === 'ended' && (
        <GameOverModal
          state={state}
          busy={pending}
          onRematch={() => void run(rematch)}
          onLeave={() => void leaveGame()}
        />
      )}
      {confirmLeave && (
        <ConfirmDialog
          title={t('confirmLeaveTitle')}
          message={t('confirmLeaveMessage')}
          confirmLabel={t('confirmLeaveAction')}
          onCancel={() => setConfirmLeave(false)}
          onConfirm={() => {
            setConfirmLeave(false);
            void leaveGame();
          }}
        />
      )}
    </main>
  );
}
