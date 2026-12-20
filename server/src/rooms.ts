import { randomInt as secureRandomInt, randomUUID } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import {
  GAME_CODE_ALPHABET,
  GAME_CODE_LENGTH,
  SOCKET_EVENTS,
  normalizeConfig,
  type Ack,
  type AttackPayload,
  type CreateGamePayload,
  type DefendPayload,
  type DiscardPayload,
  type EffectResultEvent,
  type GameConfig,
  type JoinGamePayload,
  type PlayEffectPayload,
  type ResumeGamePayload,
  type SessionInfo,
} from '@teg/shared';
import { GameEngine, type EngineAction } from './engine/GameEngine.ts';

interface Room {
  engine: GameEngine;
  timer?: NodeJS.Timeout;
  emptyTimer?: NodeJS.Timeout;
  lobbyTimers: Map<string, NodeJS.Timeout>;
  lastActivity: number;
}

interface SocketSession {
  code: string;
  playerId: string;
  token: string;
}

const DEFENSE_TIMEOUT_MS = 45_000;
const DISCONNECTED_ACTION_MS = 8_000;
const LOBBY_GRACE_MS = 60_000;
const EMPTY_ROOM_MS = 30 * 60_000;

export class RoomManager {
  private readonly rooms = new Map<string, Room>();
  private readonly sessions = new Map<string, SocketSession>();

  constructor(private readonly io: Server) {}

  createGame = (socket: Socket, payload: CreateGamePayload, ack?: Ack<SessionInfo>): void => {
    this.respond(ack, () => {
      this.detach(socket);
      const code = this.generateCode();
      const engine = new GameEngine(code, normalizeConfig(payload?.config));
      const token = randomUUID();
      const player = engine.addPlayer(payload?.name ?? 'Player', token, socket.id);
      const room: Room = {
        engine,
        lobbyTimers: new Map(),
        lastActivity: Date.now(),
      };
      this.rooms.set(code, room);
      this.bindSocket(socket, code, player.id, token);
      this.broadcast(room);
      return this.sessionInfo(room, player.id, token);
    });
  };

  joinGame = (socket: Socket, payload: JoinGamePayload, ack?: Ack<SessionInfo>): void => {
    this.respond(ack, () => {
      const code = (payload?.code ?? '').trim().toUpperCase();
      const room = this.rooms.get(code);
      if (!room) throw new Error('Game not found. Check the code.');
      if (room.engine.phase !== 'lobby') throw new Error('That game has already started.');
      if (room.engine.players.length >= room.engine.config.maxPlayers) {
        throw new Error('This game is full.');
      }

      this.detach(socket);
      const token = randomUUID();
      const player = room.engine.addPlayer(payload?.name ?? 'Player', token, socket.id);
      this.bindSocket(socket, code, player.id, token);
      this.clearEmptyTimer(room);
      this.broadcast(room);
      return this.sessionInfo(room, player.id, token);
    });
  };

  resumeGame = (socket: Socket, payload: ResumeGamePayload, ack?: Ack<SessionInfo>): void => {
    this.respond(ack, () => {
      const code = (payload?.code ?? '').trim().toUpperCase();
      const room = this.rooms.get(code);
      if (!room) throw new Error('Game not found. Check the code.');
      const token = typeof payload?.token === 'string' ? payload.token : '';
      const existing = room.engine.getPlayerByToken(token);
      if (!existing) throw new Error('That seat is no longer available.');

      // Only detach a socket from whatever it was doing after the token has
      // been validated. Resuming the same seat from the same socket is a no-op
      // rather than a lobby leave/rejoin.
      const current = this.sessions.get(socket.id);
      const sameSeat =
        current?.code === code && current.playerId === existing.id;
      if (!sameSeat) this.detach(socket);

      const player = room.engine.reconnect(token, socket.id);
      if (!player) throw new Error('That seat is no longer available.');

      const lobbyTimer = room.lobbyTimers.get(player.id);
      if (lobbyTimer) clearTimeout(lobbyTimer);
      room.lobbyTimers.delete(player.id);
      this.clearEmptyTimer(room);

      this.bindSocket(socket, code, player.id, player.token);
      this.broadcast(room);
      this.scheduleTimers(room);
      return this.sessionInfo(room, player.id, player.token);
    });
  };

  leaveGame = (socket: Socket, ack?: Ack<null>): void => {
    this.respond(ack, () => {
      const session = this.sessions.get(socket.id);
      if (!session) return null;
      this.leaveSession(socket, session);
      return null;
    });
  };

  updateConfig = (
    socket: Socket,
    config: Partial<GameConfig>,
    ack?: Ack<SessionInfo>,
  ): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      room.engine.updateConfig(session.playerId, config);
      room.lastActivity = Date.now();
      this.broadcast(room);
      return this.sessionInfo(room, session.playerId, session.token);
    });
  };

  startGame = (socket: Socket, ack?: Ack<SessionInfo>): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      room.engine.startGame(session.playerId);
      room.lastActivity = Date.now();
      this.broadcast(room);
      this.scheduleTimers(room);
      return this.sessionInfo(room, session.playerId, session.token);
    });
  };

  attack = (socket: Socket, payload: AttackPayload, ack?: Ack<null>): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      const action = room.engine.attack(
        session.playerId,
        payload?.fromCountryId,
        payload?.toCountryId,
        payload?.card,
      );
      this.afterAction(room, action);
      return null;
    });
  };

  defend = (socket: Socket, payload: DefendPayload, ack?: Ack<null>): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      const action = room.engine.defend(session.playerId, payload?.choice);
      this.afterAction(room, action);
      return null;
    });
  };

  playEffect = (socket: Socket, payload: PlayEffectPayload, ack?: Ack<null>): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      const action = room.engine.playEffect(
        session.playerId,
        payload?.cardId,
        payload?.target,
      );
      this.afterAction(room, action);
      return null;
    });
  };

  endTurn = (socket: Socket, ack?: Ack<null>): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      room.engine.endTurn(session.playerId);
      this.afterAction(room);
      return null;
    });
  };

  discard = (socket: Socket, payload: DiscardPayload, ack?: Ack<null>): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      room.engine.discard(session.playerId, payload?.dice ?? [], payload?.effects ?? []);
      this.afterAction(room);
      return null;
    });
  };

  passPregame = (socket: Socket, ack?: Ack<null>): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      room.engine.passPregame(session.playerId);
      this.afterAction(room);
      return null;
    });
  };

  rematch = (socket: Socket, ack?: Ack<SessionInfo>): void => {
    this.respond(ack, () => {
      const { room, session } = this.requireSession(socket);
      room.engine.rematch(session.playerId);
      room.lastActivity = Date.now();
      this.broadcast(room);
      this.scheduleTimers(room);
      return this.sessionInfo(room, session.playerId, session.token);
    });
  };

  disconnect = (socket: Socket): void => {
    const session = this.sessions.get(socket.id);
    if (!session) return;
    this.sessions.delete(socket.id);

    const room = this.rooms.get(session.code);
    if (!room) return;
    const player = room.engine.getPlayer(session.playerId);
    if (!player) return;
    // A stale socket from an old tab must never disconnect the seat after a
    // newer socket has resumed it.
    if (player.socketId !== socket.id) return;
    if (!player.connected) return;

    room.engine.setConnected(player.id, false);
    room.lastActivity = Date.now();

    if (room.engine.phase === 'lobby') {
      const previousTimer = room.lobbyTimers.get(player.id);
      if (previousTimer) clearTimeout(previousTimer);
      const timer = setTimeout(() => {
        room.lobbyTimers.delete(player.id);
        if (room.engine.phase !== 'lobby') return;
        room.engine.removePlayer(player.id);
        this.broadcast(room);
        if (room.engine.players.length === 0) this.deleteRoom(room);
      }, LOBBY_GRACE_MS);
      timer.unref();
      room.lobbyTimers.set(player.id, timer);
    }

    this.broadcast(room);
    this.scheduleTimers(room);
    this.scheduleEmptyRoom(room);
  };

  private bindSocket(socket: Socket, code: string, playerId: string, token: string): void {
    // The newest socket for a seat owns it. Drop any older session binding so
    // the old tab cannot act or accidentally disconnect the new connection.
    for (const [otherSocketId, otherSession] of [...this.sessions.entries()]) {
      if (otherSocketId === socket.id) continue;
      if (otherSession.code === code && otherSession.playerId === playerId) {
        this.sessions.delete(otherSocketId);
        this.io.sockets.sockets.get(otherSocketId)?.leave(code);
      }
    }
    this.sessions.set(socket.id, { code, playerId, token });
    socket.join(code);
  }

  private leaveSession(socket: Socket, session: SocketSession): void {
    this.sessions.delete(socket.id);
    socket.leave(session.code);
    const room = this.rooms.get(session.code);
    if (!room) return;
    const player = room.engine.getPlayer(session.playerId);
    if (!player || player.socketId !== socket.id) return;

    if (room.engine.phase === 'lobby') {
      const timer = room.lobbyTimers.get(session.playerId);
      if (timer) clearTimeout(timer);
      room.lobbyTimers.delete(session.playerId);
      room.engine.removePlayer(session.playerId);
      this.broadcast(room);
      if (room.engine.players.length === 0) this.deleteRoom(room);
      return;
    }

    room.engine.setConnected(session.playerId, false);
    this.broadcast(room);
    this.scheduleTimers(room);
    this.scheduleEmptyRoom(room);
  }

  private detach(socket: Socket): void {
    const session = this.sessions.get(socket.id);
    if (session) this.leaveSession(socket, session);
  }

  private requireSession(socket: Socket): { room: Room; session: SocketSession } {
    const session = this.sessions.get(socket.id);
    if (!session) throw new Error('Join or create a game first.');
    const room = this.rooms.get(session.code);
    if (!room) throw new Error('That game no longer exists.');
    return { room, session };
  }

  private afterAction(room: Room, action?: EngineAction): void {
    room.lastActivity = Date.now();
    this.broadcast(room);
    if (action?.effectFor && action.effectResult) {
      const target = room.engine.getPlayer(action.effectFor);
      if (target?.socketId) {
        this.io.to(target.socketId).emit(SOCKET_EVENTS.effectResult, action.effectResult);
      }
    }
    this.scheduleTimers(room);
  }

  private broadcast(room: Room): void {
    for (const player of room.engine.players) {
      if (!player.connected || !player.socketId) continue;
      this.io
        .to(player.socketId)
        .emit(SOCKET_EVENTS.state, room.engine.getStateFor(player.id));
    }
  }

  private scheduleTimers(room: Room): void {
    if (room.timer) clearTimeout(room.timer);
    room.timer = undefined;

    const engine = room.engine;
    let delay: number | undefined;
    let action: (() => void) | undefined;

    if (engine.phase === 'defense' && engine.pendingAttack) {
      const defender = engine.getPlayer(engine.pendingAttack.defenderId);
      delay = defender?.connected ? DEFENSE_TIMEOUT_MS : DISCONNECTED_ACTION_MS;
      action = () => {
        if (engine.phase === 'defense') engine.autoDefend(engine.pendingAttack?.defenderId ?? '');
        this.afterAction(room);
      };
    } else if (engine.phase === 'turn' && engine.currentPlayerId) {
      const current = engine.getPlayer(engine.currentPlayerId);
      if (current && !current.connected) {
        const playerId = current.id;
        delay = DISCONNECTED_ACTION_MS;
        action = () => {
          if (engine.phase === 'turn' && engine.currentPlayerId === playerId) {
            engine.endTurn(playerId);
          }
          this.afterAction(room);
        };
      }
    } else if (engine.phase === 'discard' && engine.pendingDiscard.size > 0) {
      const disconnected = [...engine.pendingDiscard].filter(
        (id) => !engine.getPlayer(id)?.connected,
      );
      if (disconnected.length > 0) {
        // Finish absent players promptly without auto-discarding connected ones.
        delay = DISCONNECTED_ACTION_MS;
        action = () => {
          for (const id of disconnected) {
            if (engine.pendingDiscard.has(id)) engine.autoDiscard(id);
          }
          this.afterAction(room);
        };
      } else {
        delay = DEFENSE_TIMEOUT_MS;
        action = () => {
          for (const id of [...engine.pendingDiscard]) engine.autoDiscard(id);
          this.afterAction(room);
        };
      }
    } else if (engine.phase === 'pregame') {
      const current = engine.pregameQueue[0];
      const player = current ? engine.getPlayer(current) : undefined;
      if (current && !player?.connected) {
        delay = DISCONNECTED_ACTION_MS;
        action = () => {
          if (engine.phase === 'pregame' && engine.pregameQueue[0] === current) {
            engine.passPregame(current);
          }
          this.afterAction(room);
        };
      }
    }

    if (delay !== undefined && action) {
      const timer = setTimeout(action, delay);
      timer.unref();
      room.timer = timer;
    }
  }

  private scheduleEmptyRoom(room: Room): void {
    if (room.engine.players.some((player) => player.connected)) {
      this.clearEmptyTimer(room);
      return;
    }
    if (room.emptyTimer) return;
    room.emptyTimer = setTimeout(() => {
      if (!room.engine.players.some((player) => player.connected)) this.deleteRoom(room);
    }, EMPTY_ROOM_MS);
    room.emptyTimer.unref();
  }

  private clearEmptyTimer(room: Room): void {
    if (!room.emptyTimer) return;
    clearTimeout(room.emptyTimer);
    room.emptyTimer = undefined;
  }

  private deleteRoom(room: Room): void {
    if (room.timer) clearTimeout(room.timer);
    if (room.emptyTimer) clearTimeout(room.emptyTimer);
    for (const timer of room.lobbyTimers.values()) clearTimeout(timer);
    room.lobbyTimers.clear();
    this.rooms.delete(room.engine.code);
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      let code = '';
      for (let index = 0; index < GAME_CODE_LENGTH; index += 1) {
        code += GAME_CODE_ALPHABET[secureRandomInt(GAME_CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('Could not create a room code. Try again.');
  }

  private sessionInfo(room: Room, playerId: string, token: string): SessionInfo {
    return {
      code: room.engine.code,
      playerId,
      token,
      state: room.engine.getStateFor(playerId),
    };
  }

  private respond<T>(ack: Ack<T> | undefined, action: () => T): void {
    try {
      const data = action();
      if (ack) ack({ ok: true, data });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (ack) ack({ ok: false, error: message });
    }
  }
}

export type { EffectResultEvent };
