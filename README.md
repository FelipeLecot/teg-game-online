# TEG Online

An online multiplayer implementation of **TEG (Táctica y Estrategia de la Guerra)**, the Argentine conquest board game. Two to six players fight over a world map, spend dice cards in battles, collect special cards, and race to complete a secret objective.

The game is played in the browser over Socket.IO. The server is authoritative: it owns the deck, the hands, the objectives and every battle result.

## Features

- **2-6 players** in a private room with a five-letter code.
- **Standard TEG map**: the canonical 50 countries across six continents, with the original borders and continent bonuses.
- **Random map mode**: a seeded generator builds a connected 50-country map across six continents, with balanced continent sizes and at least two borders per country.
- **Secret objectives**: occupation objectives scaled to the number of players, plus optional elimination objectives. Objectives are only shown to their owner and revealed at the end.
- **Dice cards**: the 56 unique descending triples (`666` … `111`). Attackers play a card, defenders either play one of their own or draw a random card from the central deck. Higher value wins each slot; ties go to the defender; the majority wins the battle. Both cards are discarded and recycle into the deck.
- **Special cards**: Spy, Steal Card, Extra Dice, Instant Conquest, Block Attack and Conditional Conquest. Most can be played at any time; Block Attack is a battle reaction; Conditional Conquest takes the last country of a continent when you already own every other country there. The set is data-driven and easy to extend.
- **Round economy**: at the end of a round each player draws one die per two countries, a special card if they conquered at least one country (configurable), and special cards from controlled continents based on continent size (configurable as one per N countries, default 5). Hands are limited to 15 cards; players choose what to discard.
- **Elimination**: losing your last country eliminates you. Elimination objectives are optional, and a target eliminated by someone else converts the objective into the common “control N countries” objective.
- **Pre-game phase** (optional): starting special cards can be played in reverse turn order before the first round.
- **Reconnection**: a private token stored in the browser resumes your seat after a refresh.
- **Bilingual UI**: English and Spanish, including country names, objectives, cards and the battle log.
- **Idle handling**: defences auto-resolve after 45 seconds; disconnected players auto-finish their turn, defence or discard after 8 seconds.

## How a turn works

1. The active player may attack any bordering enemy country, play special cards, or both, in any order.
2. To attack: select one of your countries, then a bordering enemy country, then a dice card. The defender chooses a random card or one of their own (or blocks with a special card).
3. A player may end their turn at any time, even with cards left.
4. When the last player of the round ends their turn, rewards are dealt, players discard down to the hand limit, and the next round starts with the next player in the rotation (for `A → B → C`, the next round starts `B → C → A`).

## Project structure

```
shared/   Shared TypeScript types, protocol, canonical map, objectives, cards and config
server/   Authoritative game engine, room manager and Socket.IO server
client/   React + Vite client
```

- `shared/src/map.ts`: standard 50-country map.
- `shared/src/objectives.ts`: official occupation cards, scaling and descriptions.
- `shared/src/effectCards.ts`: special card catalogue.
- `server/src/engine/GameEngine.ts`: state machine, combat, rewards, eliminations and victory.
- `server/src/engine/mapGenerator.ts`: seeded random map generator.
- `server/src/rooms.ts`: rooms, reconnect tokens, per-player state and timers.
- `client/src/pages/Landing.tsx` / `Lobby.tsx`: create/join and host settings.
- `client/src/pages/Game.tsx`: board, hands, attacks and modals.

## Requirements

- Node.js 20.19+ or 22.12+ (the client uses Vite 5, which also works on older Node 22 releases).
- npm 10+.

## Development

```bash
npm install
npm run dev
```

This starts:

- the server on `http://localhost:3001`;
- the Vite client on `http://localhost:5173`, proxying `/socket.io` to the server.

Open the client URL in two browser tabs or two devices on the same network, create a game in one tab and join with the code in the other.

### Scripts

```bash
npm run dev        # server + client in watch mode
npm run dev:server # server only
npm run dev:client # client only
npm run typecheck  # shared, server and client
npm test           # engine and map tests
npm run build      # production client build
npm run lint       # client ESLint checks
npm start          # production server (serves client/dist)
```

## Production

```bash
npm install
npm run build
npm start
```

The server serves `client/dist` when it exists, so a single process can host the whole game. Set `PORT` if needed.

### Docker

```bash
docker build -t teg-online .
docker run -p 3001:3001 teg-online
```

Open `http://localhost:3001`.

### Environment

Copy `server/.env.example` to `server/.env` and adjust:

```env
PORT=3001
# Optional: comma-separated allowed origins. Defaults to same-origin / reflected origin.
# CLIENT_ORIGIN=https://teg.example.com
# Optional: GA4 measurement ID. Without it, analytics is off.
# GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

With `GA_MEASUREMENT_ID`, the game asks for permission and then sends the current
screen (`/`, `/lobby` or `/game`) to Google Analytics. It does not send names or
game codes. Players change their choice with **Cookies** on the first screen.

Each push to `main` that changes the app runs the tests and publishes an ARM64 image tagged `main-<commit>` (`.github/workflows/publish-image.yml`). Games are kept in memory, so a new version ends the games in progress.

## Game data

- **Countries**: 50, grouped as North America (10, +5), South America (6, +3), Europe (9, +5), Africa (6, +3), Asia (15, +7) and Oceania (4, +2).
- **Dice deck**: all 56 non-increasing triples of 1-6.
- **Objective scaling**: the total-country target is `ceil((countries / players) * 1.25)`: a two-player objective requires at least 32 countries, a three-player objective 21, and a six-player objective 11.
- **Special deck**: three copies of each of the six cards (18 cards), reshuffled from the used pile when empty.
- **Hand limit**: 15 cards, dice and specials combined.

## Testing

```bash
npm test
```

The server tests cover:

- the 56-card deck and tie rules;
- standard and random map validity, symmetry, connectivity and bridge guarantees;
- objective uniqueness, bounds, scaling, and never starting with a completed or self-targeted objective;
- setup, attacks, defence, blocking, effects, turn rotation, discards, elimination and victory;
- session resume, stale-tab disconnects, host election, and private-vs-public seed separation.

## Status and next steps

The full playable loop is implemented: lobby, map, secret objectives, battles, special cards, round rewards, discards, elimination, victory, rematch and reconnection.

Known limitations / possible next work:

- The standard map uses simplified world-map outlines with bridge links for game borders; custom and random maps use a schematic fallback layout.
- The special card list is a starter set of six; adding a card means adding a definition in `shared/src/effectCards.ts` and a resolution branch in `shared`/`engine`.
- Games live in server memory; restarting the server drops them. There are no accounts or database.
- Server error messages are English strings; the client maps known messages to its bilingual dictionary in `client/src/lib/errors.ts`, so new server errors need a matching entry there and in `client/src/lib/i18n.tsx`.
