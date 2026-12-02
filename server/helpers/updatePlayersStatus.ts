import { Server } from 'socket.io';
import { GameType } from '../types.ts';

export function updatePlayersStatus(io: Server, game: GameType) {
    const playersStatus = game.players.map(player => player.getStatus());
    
    const gameStatus = {
        state: game.state,
        currentPlayer: game.currentPlayer.name,
        round: game.round,
        players: playersStatus,
        countries: game.countries.map(country => ({
            name: country.name,
            continent: country.continent,
            owner: country.owner?.name,
            neighbors: country.neighbors
        }))
    };
    
    io.emit('game-status-update', gameStatus);
}