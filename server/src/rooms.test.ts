import { describe, expect, it } from 'vitest';
import type { Server, Socket } from 'socket.io';
import type { Ack, Result, SessionInfo } from '@teg/shared';
import { RoomManager } from './rooms.ts';
import type { GameEngine } from './engine/GameEngine.ts';

class FakeSocket {
  readonly joined = new Set<string>();

  constructor(readonly id: string) {}

  join(code: string): void {
    this.joined.add(code);
  }

  leave(code: string): void {
    this.joined.delete(code);
  }
}

const makeHarness = () => {
  const sockets = new Map<string, FakeSocket>();
  const io = {
    to: () => ({ emit: () => {} }),
    sockets: { sockets },
  } as unknown as Server;
  const manager = new RoomManager(io);

  const socket = (id: string): Socket => {
    const fake = new FakeSocket(id);
    sockets.set(id, fake);
    return fake as unknown as Socket;
  };

  const invoke = <T,>(action: (ack: Ack<T>) => void): Result<T> => {
    let result: Result<T> | undefined;
    action((value) => {
      result = value;
    });
    if (!result) throw new Error('missing acknowledgement');
    return result;
  };

  const roomOf = (code: string) => {
    const rooms = (
      manager as unknown as {
        rooms: Map<string, { engine: GameEngine; timer?: NodeJS.Timeout }>;
      }
    ).rooms;
    const room = rooms.get(code);
    if (!room) throw new Error('missing room');
    return room;
  };

  return { manager, socket, invoke, roomOf };
};

const createRoom = (
  harness: ReturnType<typeof makeHarness>,
  socketId = 'host',
  name = 'Host',
) => {
  const hostSocket = harness.socket(socketId);
  const result = harness.invoke<SessionInfo>((ack) =>
    harness.manager.createGame(hostSocket, { name }, ack),
  );
  if (!result.ok) throw new Error(result.error);
  return { hostSocket, ...result.data };
};

describe('room sessions and host election', () => {
  it('promotes a connected guest when the host disconnects', () => {
    const harness = makeHarness();
    const { hostSocket, code } = createRoom(harness);
    const guestSocket = harness.socket('guest');
    const joined = harness.invoke<SessionInfo>((ack) =>
      harness.manager.joinGame(guestSocket, { code, name: 'Guest' }, ack),
    );
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;

    harness.manager.disconnect(hostSocket);
    const room = harness.roomOf(code);
    expect(room.engine.getPlayer(joined.data.playerId)?.isHost).toBe(true);
  });

  it('assigns the host role to a new or returning player when no connected host remains', () => {
    const harness = makeHarness();
    const { hostSocket, code, token, playerId } = createRoom(harness);
    harness.manager.disconnect(hostSocket);

    const guestSocket = harness.socket('guest');
    const joined = harness.invoke<SessionInfo>((ack) =>
      harness.manager.joinGame(guestSocket, { code, name: 'Guest' }, ack),
    );
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    const room = harness.roomOf(code);
    expect(room.engine.getPlayer(joined.data.playerId)?.isHost).toBe(true);
    expect(room.engine.getPlayer(playerId)?.isHost).toBe(false);

    // The old disconnected host may still resume before the lobby grace timer.
    const returningSocket = harness.socket('returning-host');
    const resumed = harness.invoke<SessionInfo>((ack) =>
      harness.manager.resumeGame(returningSocket, { code, token }, ack),
    );
    expect(resumed.ok).toBe(true);
    expect(room.engine.getPlayer(joined.data.playerId)?.isHost).toBe(true);
  });

  it('lets an old tab resume in place without removing the lobby seat', () => {
    const harness = makeHarness();
    const { hostSocket, code, token, playerId } = createRoom(harness);
    const resumed = harness.invoke<SessionInfo>((ack) =>
      harness.manager.resumeGame(hostSocket, { code, token }, ack),
    );

    expect(resumed.ok).toBe(true);
    const room = harness.roomOf(code);
    expect(room.engine.players).toHaveLength(1);
    expect(room.engine.getPlayer(playerId)?.isHost).toBe(true);
  });

  it('rejects a bad token without detaching the current session', () => {
    const harness = makeHarness();
    const { hostSocket, code } = createRoom(harness);
    const rejected = harness.invoke<SessionInfo>((ack) =>
      harness.manager.resumeGame(hostSocket, { code, token: 'not-a-token' }, ack),
    );
    expect(rejected.ok).toBe(false);

    const updated = harness.invoke<SessionInfo>((ack) =>
      harness.manager.updateConfig(hostSocket, { startingDiceCards: 4 }, ack),
    );
    expect(updated.ok).toBe(true);
  });

  it('does not detach the current session when joining a full room fails', () => {
    const harness = makeHarness();
    const full = createRoom(harness, 'full-host', 'FullHost');
    const limited = harness.invoke<SessionInfo>((ack) =>
      harness.manager.updateConfig(full.hostSocket, { maxPlayers: 2 }, ack),
    );
    expect(limited.ok).toBe(true);
    const guestSocket = harness.socket('guest');
    const guestJoined = harness.invoke<SessionInfo>((ack) =>
      harness.manager.joinGame(guestSocket, { code: full.code, name: 'Guest' }, ack),
    );
    expect(guestJoined.ok).toBe(true);

    const outsider = createRoom(harness, 'outsider', 'Outsider');
    const rejected = harness.invoke<SessionInfo>((ack) =>
      harness.manager.joinGame(outsider.hostSocket, { code: full.code, name: 'Outsider' }, ack),
    );
    expect(rejected.ok).toBe(false);

    const stillInOwnRoom = harness.invoke<SessionInfo>((ack) =>
      harness.manager.updateConfig(outsider.hostSocket, { startingDiceCards: 4 }, ack),
    );
    expect(stillInOwnRoom.ok).toBe(true);
    expect(harness.roomOf(outsider.code).engine.players).toHaveLength(1);
  });

  it('keeps the newest socket bound to a seat after a stale tab disconnects', () => {
    const harness = makeHarness();
    const { hostSocket, code, token, playerId } = createRoom(harness, 'old-tab');
    const freshSocket = harness.socket('new-tab');
    const resumed = harness.invoke<SessionInfo>((ack) =>
      harness.manager.resumeGame(freshSocket, { code, token }, ack),
    );
    expect(resumed.ok).toBe(true);

    harness.manager.disconnect(hostSocket);
    const room = harness.roomOf(code);
    const player = room.engine.getPlayer(playerId);
    expect(player?.socketId).toBe('new-tab');
    expect(player?.connected).toBe(true);
    expect((hostSocket as unknown as FakeSocket).joined.has(code)).toBe(false);

    const staleAction = harness.invoke<SessionInfo>((ack) =>
      harness.manager.updateConfig(hostSocket, { startingDiceCards: 4 }, ack),
    );
    expect(staleAction.ok).toBe(false);
    const staleLeave = harness.invoke<null>((ack) =>
      harness.manager.leaveGame(hostSocket, ack),
    );
    expect(staleLeave.ok).toBe(true);
    expect(room.engine.getPlayer(playerId)).toBeDefined();

    const freshAction = harness.invoke<SessionInfo>((ack) =>
      harness.manager.updateConfig(freshSocket, { startingDiceCards: 4 }, ack),
    );
    expect(freshAction.ok).toBe(true);
  });
});
