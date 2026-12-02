import express from 'express';
import http from 'http';
import { Game } from './components/Game.ts';
import { parseCookies } from './helpers/getCookies.ts'
import { Server, Socket } from 'socket.io';
import { GameType, CountryType, PlayerType } from './types.ts'

const gamesMap = new Map<string, GameType>();
const playerGameMap = new Map<string, string>(); // playerName -> gameId

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
	cors: {
		origin: 'http://localhost:3000',
		methods: ['GET', 'POST']
	}
});

const findPlayerGame = (playerName: string): { game: GameType, player: PlayerType } | null => {
	const gameId = playerGameMap.get(playerName);
	if (!gameId) return null;
	
	const game = gamesMap.get(gameId);
	if (!game) return null;
	
	const player = game.players.find(p => p.name === playerName);
	if (!player) return null;
	
	return { game, player };
};

io.on('connection', (socket: Socket) => {
	console.log(`Cliente conectado: ${socket.id}`);

	socket.on('create-game', (gameId: string) => {
		try {
			const cookies = parseCookies(socket.handshake.headers.cookie);
			const game = new Game(gameId, cookies.playerName);
			gamesMap.set(gameId, game);
			playerGameMap.set(cookies.playerName, gameId);
			
			game.players[0].socketId = socket.id;
			
			socket.emit('game-created', { 
				gameId, 
				owner: cookies.playerName,
				players: game.players.map(p => p.getStatus())
			});
		} catch (error) {
			console.error(error);
			socket.emit('error', error.message);
		}
	});

	socket.on('join-game', (gameId: string) => {
		try {
			const cookies = parseCookies(socket.handshake.headers.cookie);
			const game = gamesMap.get(gameId);
			
			if (!game) {
				throw new Error('Game not found');
			}
			
			const newPlayer = game.addNewPlayer(cookies.playerName, socket.id);
			playerGameMap.set(cookies.playerName, gameId);
			
			io.emit('player-joined', {
				gameId,
				player: newPlayer.getStatus(),
				players: game.players.map(p => p.getStatus())
			});
		} catch (error) {
			console.error(error);
			socket.emit('error', error.message);
		}
	});

	socket.on('start-game', () => {
		try {
			const cookies = parseCookies(socket.handshake.headers.cookie);
			const result = findPlayerGame(cookies.playerName);
			
			if (!result) {
				throw new Error('Player not in any game');
			}
			
			const { game, player } = result;
			
			if (game.owner !== player) {
				throw new Error('Only the game owner can start the game');
			}
			
			game.startGame();
			
			io.emit('game-started', {
				currentPlayer: game.currentPlayer.name,
				players: game.players.map(p => p.getStatus()),
				countries: game.countries.map(c => ({
					name: c.name,
					continent: c.continent,
					owner: c.owner?.name,
					neighbors: c.neighbors
				}))
			});
		} catch (error) {
			console.error(error);
			socket.emit('error', error.message);
		}
	});

	socket.on('set-attack', (attackingCountryName: string, defensiveCountryName: string, diceCard: number[]) => {
		try {
			const cookies = parseCookies(socket.handshake.headers.cookie);
			const result = findPlayerGame(cookies.playerName);
			
			if (!result) {
				throw new Error('Player not in any game');
			}
			
			const { game, player } = result;
			
			const attackingCountry = game.countries.find(c => c.name === attackingCountryName);
			const defensiveCountry = game.countries.find(c => c.name === defensiveCountryName);
			
			if (!attackingCountry || !defensiveCountry) {
				throw new Error('Invalid countries');
			}
			
			const defender = defensiveCountry.owner;
			if (!defender) {
				throw new Error('Defensive country has no owner');
			}
			
			game.setAttack(player, defender, attackingCountry, defensiveCountry, diceCard);
			
			io.emit('attack-set', {
				attacker: player.name,
				defender: defender.name,
				attackingCountry: attackingCountryName,
				defensiveCountry: defensiveCountryName
			});
			
			// Notify defender to set defense
			io.to(defender.socketId).emit('set-defense-request', {
				attackingCountry: attackingCountryName,
				defensiveCountry: defensiveCountryName,
				attackCard: diceCard
			});
			
		} catch (error) {
			console.error(error);
			socket.emit('error', error.message);
		}
	});

	socket.on('set-defense', (useOwnCard: boolean, diceCard?: number[]) => {
		try {
			const cookies = parseCookies(socket.handshake.headers.cookie);
			const result = findPlayerGame(cookies.playerName);
			
			if (!result) {
				throw new Error('Player not in any game');
			}
			
			const { game, player } = result;
			
			if (useOwnCard && diceCard) {
				game.setDefense(player, diceCard);
			} else {
				// Use random card from deck
				game.setDefense(player, null);
			}
			
			const attackResult = game.attackConclude();
			
			io.emit('attack-concluded', {
				attacker: attackResult.attacker.name,
				defender: attackResult.defender.name,
				attackCard: attackResult.attackCard,
				defenseCard: attackResult.defenseCard,
				result: attackResult.result,
				countries: game.countries.map(c => ({
					name: c.name,
					owner: c.owner?.name
				}))
			});
			
			// Check win conditions
			const winner = game.checkWinConditions();
			if (winner) {
				io.emit('game-ended', {
					winner: winner.name,
					objective: winner.objective?.description
				});
			}
			
		} catch (error) {
			console.error(error);
			socket.emit('error', error.message);
		}
	});

	socket.on('end-turn', () => {
		try {
			const cookies = parseCookies(socket.handshake.headers.cookie);
			const result = findPlayerGame(cookies.playerName);
			
			if (!result) {
				throw new Error('Player not in any game');
			}
			
			const { game, player } = result;
			
			if (!game.isPlayerTurn(player)) {
				throw new Error(`It's not ${player.name}'s turn`);
			}

			const nextPlayer = game.advanceTurn();

			io.emit('turn-advanced', {
				currentPlayer: nextPlayer.name,
				round: game.round,
				players: game.players.map(p => p.getStatus())
			});
		} catch (error) {
			console.error(error);
			socket.emit('error', error.message);
		}
	});

	socket.on('play-effect-card', (cardName: string) => {
		try {
			const cookies = parseCookies(socket.handshake.headers.cookie);
			const result = findPlayerGame(cookies.playerName);
			
			if (!result) {
				throw new Error('Player not in any game');
			}
			
			const { game, player } = result;
			
			game.playEffectCard(player, cardName);
			
			io.emit('effect-card-played', {
				player: player.name,
				cardName,
				players: game.players.map(p => p.getStatus())
			});
		} catch (error) {
			console.error(error);
			socket.emit('error', error.message);
		}
	});

	socket.on('disconnect', () => {
		console.log(`Cliente desconectado: ${socket.id}`);
		// TODO: Handle player disconnection
	});
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
	console.log(`Servidor corriendo en http://localhost:${PORT}`);
});