import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {
  SOCKET_EVENTS,
  type Ack,
  type AttackPayload,
  type CreateGamePayload,
  type DefendPayload,
  type DiscardPayload,
  type JoinGamePayload,
  type PlayEffectPayload,
  type ResumeGamePayload,
  type SessionInfo,
} from '@teg/shared';
import { RoomManager } from './rooms.ts';

const app = express();
const server = http.createServer(app);

const allowedOrigins = process.env.CLIENT_ORIGIN?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : true,
    methods: ['GET', 'POST'],
  },
});

const rooms = new RoomManager(io);

app.get('/api/health', (_request, response) => {
  response.json({ ok: true, uptime: process.uptime() });
});

app.get('/api/config', (_request, response) => {
  response.json({ analyticsId: process.env.GA_MEASUREMENT_ID?.trim() || null });
});

app.use(express.json());

io.on('connection', (socket) => {
  socket.on(SOCKET_EVENTS.createGame, (payload: CreateGamePayload, ack?: Ack<SessionInfo>) => {
    rooms.createGame(socket, payload, ack);
  });
  socket.on(SOCKET_EVENTS.joinGame, (payload: JoinGamePayload, ack?: Ack<SessionInfo>) => {
    rooms.joinGame(socket, payload, ack);
  });
  socket.on(SOCKET_EVENTS.resumeGame, (payload: ResumeGamePayload, ack?: Ack<SessionInfo>) => {
    rooms.resumeGame(socket, payload, ack);
  });
  socket.on(SOCKET_EVENTS.leaveGame, (ack?: Ack<null>) => {
    rooms.leaveGame(socket, ack);
  });
  socket.on(SOCKET_EVENTS.updateConfig, (config, ack?: Ack<SessionInfo>) => {
    rooms.updateConfig(socket, config, ack);
  });
  socket.on(SOCKET_EVENTS.startGame, (ack?: Ack<SessionInfo>) => {
    rooms.startGame(socket, ack);
  });
  socket.on(SOCKET_EVENTS.attack, (payload: AttackPayload, ack?: Ack<null>) => {
    rooms.attack(socket, payload, ack);
  });
  socket.on(SOCKET_EVENTS.defend, (payload: DefendPayload, ack?: Ack<null>) => {
    rooms.defend(socket, payload, ack);
  });
  socket.on(SOCKET_EVENTS.playEffect, (payload: PlayEffectPayload, ack?: Ack<null>) => {
    rooms.playEffect(socket, payload, ack);
  });
  socket.on(SOCKET_EVENTS.endTurn, (ack?: Ack<null>) => {
    rooms.endTurn(socket, ack);
  });
  socket.on(SOCKET_EVENTS.discard, (payload: DiscardPayload, ack?: Ack<null>) => {
    rooms.discard(socket, payload, ack);
  });
  socket.on(SOCKET_EVENTS.passPregame, (ack?: Ack<null>) => {
    rooms.passPregame(socket, ack);
  });
  socket.on(SOCKET_EVENTS.rematch, (ack?: Ack<SessionInfo>) => {
    rooms.rematch(socket, ack);
  });
  socket.on('disconnect', () => {
    rooms.disconnect(socket);
  });
});

const clientDist = path.resolve(fileURLToPath(new URL('../../client/dist', import.meta.url)));
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.use((request, response, next) => {
    if (request.method !== 'GET') return next();
    if (request.path.startsWith('/api') || request.path.startsWith('/socket.io')) return next();
    response.sendFile(path.join(clientDist, 'index.html'));
  });
}

const port = Number(process.env.PORT ?? 3001);
server.listen(port, () => {
  console.log(`TEG server listening on http://localhost:${port}`);
});
