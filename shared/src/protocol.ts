export const SOCKET_EVENTS = {
  createGame: 'lobby:create',
  joinGame: 'lobby:join',
  resumeGame: 'lobby:resume',
  leaveGame: 'lobby:leave',
  updateConfig: 'lobby:update-config',
  startGame: 'game:start',
  attack: 'game:attack',
  defend: 'game:defend',
  playEffect: 'game:effect',
  endTurn: 'game:endTurn',
  discard: 'game:discard',
  passPregame: 'game:pass-pregame',
  rematch: 'game:rematch',
  state: 'game:state',
  error: 'game:error',
  effectResult: 'game:effect-result',
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];

export const GAME_CODE_LENGTH = 5;
export const GAME_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
