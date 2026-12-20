import React from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  SOCKET_EVENTS,
  type ClientGameState,
  type CreateGamePayload,
  type DefenseChoice,
  type DiceCard,
  type EffectResultEvent,
  type GameConfig,
  type Result,
  type SessionInfo,
} from '@teg/shared';
import { clearSession, loadSession, saveSession, type StoredSession } from './session.ts';

let socketSingleton: Socket | null = null;

const getSocket = (): Socket => {
  if (!socketSingleton) {
    socketSingleton = io({
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
    });
  }
  return socketSingleton;
};

const REQUEST_TIMEOUT_MS = 12_000;

const request = <T,>(event: string, payload?: unknown): Promise<Result<T>> =>
  new Promise((resolve) => {
    const socket = getSocket();
    const timer = window.setTimeout(
      () => resolve({ ok: false, error: 'The server did not respond. Check your connection.' }),
      REQUEST_TIMEOUT_MS,
    );
    const done = (result: Result<T>) => {
      window.clearTimeout(timer);
      resolve(result);
    };
    if (payload === undefined) {
      socket.emit(event, done);
    } else {
      socket.emit(event, payload, done);
    }
  });

export interface GameApi {
  state: ClientGameState | null;
  connected: boolean;
  booting: boolean;
  error: string | null;
  clearError: () => void;
  effectResult: { event: EffectResultEvent; from: string } | null;
  clearEffectResult: () => void;
  createGame: (name: string, config: Partial<GameConfig>) => Promise<boolean>;
  joinGame: (code: string, name: string) => Promise<boolean>;
  leaveGame: () => Promise<void>;
  startGame: () => Promise<boolean>;
  updateConfig: (config: Partial<GameConfig>) => Promise<boolean>;
  attack: (fromCountryId: string, toCountryId: string, card: DiceCard) => Promise<boolean>;
  defend: (choice: DefenseChoice) => Promise<boolean>;
  playEffect: (cardId: string, target?: string) => Promise<boolean>;
  endTurn: () => Promise<boolean>;
  discard: (dice: DiceCard[], effects: string[]) => Promise<boolean>;
  passPregame: () => Promise<boolean>;
  rematch: () => Promise<boolean>;
}

const GameContext = React.createContext<GameApi | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<ClientGameState | null>(null);
  const [connected, setConnected] = React.useState(false);
  const [booting, setBooting] = React.useState(() => loadSession() !== null);
  const [error, setError] = React.useState<string | null>(null);
  const [effectResult, setEffectResult] = React.useState<GameApi['effectResult']>(null);

  const sessionRef = React.useRef<StoredSession | null>(loadSession());
  const stateRef = React.useRef<ClientGameState | null>(null);
  const resumeInFlight = React.useRef(false);
  const resumeRetryRef = React.useRef<number | null>(null);
  const resumeRef = React.useRef<() => Promise<void>>(async () => {});

  const clearResumeRetry = React.useCallback(() => {
    if (resumeRetryRef.current !== null) {
      window.clearTimeout(resumeRetryRef.current);
      resumeRetryRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    stateRef.current = state;
  }, [state]);

  React.useEffect(() => () => clearResumeRetry(), [clearResumeRetry]);

  const applySession = React.useCallback(
    (info: SessionInfo) => {
      clearResumeRetry();
      const stored = { code: info.code, token: info.token };
      sessionRef.current = stored;
      saveSession(stored);
      setState(info.state);
      setBooting(false);
    },
    [clearResumeRetry],
  );

  const resume = React.useCallback(async () => {
    const stored = sessionRef.current;
    if (!stored) {
      setBooting(false);
      return;
    }
    if (resumeInFlight.current) return;
    clearResumeRetry();
    resumeInFlight.current = true;
    const result = await request<SessionInfo>(SOCKET_EVENTS.resumeGame, stored);
    resumeInFlight.current = false;
    // Ignore a late response if the player has since created/joined/left another game.
    if (sessionRef.current !== stored) return;
    if (result.ok) {
      applySession(result.data);
      return;
    }
    const message = result.error;
    const isDefinitive =
      /game not found/i.test(message) || /no longer available/i.test(message);
    if (isDefinitive) {
      clearSession();
      sessionRef.current = null;
      setState(null);
      setBooting(false);
      if (!/no longer available/i.test(message)) setError(message);
      return;
    }
    // A timeout or temporary network failure must not discard a recoverable seat.
    setBooting(false);
    setError(message);
    if (getSocket().connected && resumeRetryRef.current === null) {
      resumeRetryRef.current = window.setTimeout(() => {
        resumeRetryRef.current = null;
        if (sessionRef.current === stored && getSocket().connected) {
          void resumeRef.current();
        }
      }, 3000);
    }
  }, [applySession, clearResumeRetry]);

  React.useEffect(() => {
    resumeRef.current = resume;
  }, [resume]);

  React.useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setConnected(true);
      if (sessionRef.current) void resume();
      else setBooting(false);
    };
    const handleDisconnect = () => setConnected(false);
    const handleState = (next: ClientGameState) => {
      stateRef.current = next;
      setState(next);
      setBooting(false);
    };
    const handleError = (payload: { message?: string } | string) => {
      setError(typeof payload === 'string' ? payload : payload?.message ?? 'Something went wrong.');
    };
    const handleEffect = (event: EffectResultEvent) => {
      setEffectResult({ event, from: event.targetPlayerId ?? '' });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on(SOCKET_EVENTS.state, handleState);
    socket.on(SOCKET_EVENTS.error, handleError);
    socket.on(SOCKET_EVENTS.effectResult, handleEffect);

    if (socket.connected) {
      setConnected(true);
      if (sessionRef.current) void resume();
      else setBooting(false);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off(SOCKET_EVENTS.state, handleState);
      socket.off(SOCKET_EVENTS.error, handleError);
      socket.off(SOCKET_EVENTS.effectResult, handleEffect);
    };
  }, [resume]);

  const createGame = React.useCallback(
    async (name: string, config: Partial<GameConfig>) => {
      const payload: CreateGamePayload = { name, config };
      const result = await request<SessionInfo>(SOCKET_EVENTS.createGame, payload);
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      applySession(result.data);
      return true;
    },
    [applySession],
  );

  const joinGame = React.useCallback(
    async (code: string, name: string) => {
      const result = await request<SessionInfo>(SOCKET_EVENTS.joinGame, {
        code: code.trim().toUpperCase(),
        name,
      });
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      applySession(result.data);
      return true;
    },
    [applySession],
  );

  const leaveGame = React.useCallback(async () => {
    clearResumeRetry();
    await request<null>(SOCKET_EVENTS.leaveGame);
    clearSession();
    sessionRef.current = null;
    setState(null);
    setEffectResult(null);
  }, [clearResumeRetry]);

  const runAction = React.useCallback(
    async (event: string, payload?: unknown): Promise<boolean> => {
      const result = await request<unknown>(event, payload);
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      return true;
    },
    [],
  );

  const startGame = React.useCallback(
    () => runAction(SOCKET_EVENTS.startGame),
    [runAction],
  );

  const updateConfig = React.useCallback(
    (config: Partial<GameConfig>) => runAction(SOCKET_EVENTS.updateConfig, config),
    [runAction],
  );

  const attack = React.useCallback(
    (fromCountryId: string, toCountryId: string, card: DiceCard) =>
      runAction(SOCKET_EVENTS.attack, { fromCountryId, toCountryId, card }),
    [runAction],
  );

  const defend = React.useCallback(
    (choice: DefenseChoice) => runAction(SOCKET_EVENTS.defend, { choice }),
    [runAction],
  );

  const playEffect = React.useCallback(
    (cardId: string, target?: string) => runAction(SOCKET_EVENTS.playEffect, { cardId, target }),
    [runAction],
  );

  const endTurn = React.useCallback(() => runAction(SOCKET_EVENTS.endTurn), [runAction]);

  const discard = React.useCallback(
    (dice: DiceCard[], effects: string[]) =>
      runAction(SOCKET_EVENTS.discard, { dice, effects }),
    [runAction],
  );

  const passPregame = React.useCallback(
    () => runAction(SOCKET_EVENTS.passPregame),
    [runAction],
  );

  const rematch = React.useCallback(
    () => runAction(SOCKET_EVENTS.rematch),
    [runAction],
  );

  const clearError = React.useCallback(() => setError(null), []);
  const clearEffectResult = React.useCallback(() => setEffectResult(null), []);

  const value = React.useMemo<GameApi>(
    () => ({
      state,
      connected,
      booting,
      error,
      clearError,
      effectResult,
      clearEffectResult,
      createGame,
      joinGame,
      leaveGame,
      startGame,
      updateConfig,
      attack,
      defend,
      playEffect,
      endTurn,
      discard,
      passPregame,
      rematch,
    }),
    [
      state,
      connected,
      booting,
      error,
      clearError,
      effectResult,
      clearEffectResult,
      createGame,
      joinGame,
      leaveGame,
      startGame,
      updateConfig,
      attack,
      defend,
      playEffect,
      endTurn,
      discard,
      passPregame,
      rematch,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export const useGame = (): GameApi => {
  const value = React.useContext(GameContext);
  if (!value) throw new Error('useGame must be used inside GameProvider');
  return value;
};
