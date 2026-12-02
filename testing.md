# Effect Cards Testing Guide

This document provides comprehensive testing instructions for the new class-based effect card system.

## Prerequisites

1. Start the server:
```bash
cd server
npm start
# or
node server.ts
```

2. The server should be running on `http://localhost:3001` (or your configured port)

## Testing Setup

### Method 1: Using Socket.IO Client (Recommended)

Install a Socket.IO client for testing:
```bash
npm install -g socket.io-client-tool
# or use a browser-based Socket.IO tester
```

### Method 2: Browser Console Testing

Open multiple browser tabs to `http://localhost:3000` and use the browser console.

### Method 3: Postman/Thunder Client

Use HTTP client tools that support WebSocket/Socket.IO connections.

## Test Scenarios

### 1. Multi-Game Support Test

**Objective**: Verify multiple games can run simultaneously with isolated effect card states.

```javascript
// Tab/Client 1 - Create Game A
socket.emit('create-game', 'game-alpha');

// Tab/Client 2 - Create Game B  
socket.emit('create-game', 'game-beta');

// Tab/Client 3 - Join Game A
socket.emit('join-game', 'game-alpha');

// Tab/Client 4 - Join Game B
socket.emit('join-game', 'game-beta');
```

**Expected**: Two separate games running independently.

### 2. Effect Card Registry Test

**Objective**: Verify all cards are properly registered and retrievable.

```javascript
// In browser console or Node.js test script
const { EffectCardRegistry } = require('./server/components/effectCards/EffectCardRegistry');

// Test card registration
console.log('All cards:', EffectCardRegistry.getAllCardNames());
console.log('Card metadata:', EffectCardRegistry.getAllCardMetadata());

// Test individual card retrieval
const spyCard = EffectCardRegistry.getCard('Spy');
console.log('Spy card:', spyCard ? 'Found' : 'Not found');
```

### 3. Instant Effect Cards Testing

#### Test Spy Card
```javascript
// Prerequisites: Game started with at least 2 players
socket.emit('play-effect-card', {
  cardName: 'Spy',
  target: 'player2'  // Replace with actual player name
});

// Expected response:
// { action: "spy_result", targetPlayer: "player2", dicecards: [...], effectcards: [...] }
```

#### Test Extra Dice Card
```javascript
socket.emit('play-effect-card', {
  cardName: 'Extra Dice'
  // No target needed
});

// Expected response:
// { action: "extra_dice_drawn", cardsReceived: 2, cardsDiscarded: 0 }
```

#### Test Steal Card
```javascript
socket.emit('play-effect-card', {
  cardName: 'Steal Card',
  target: 'player2'  // Target must have cards
});

// Expected response:
// { action: "card_stolen", cardType: "dice|effect", targetPlayer: "player2", stolenCard: ... }
```

### 4. Conditional Effect Cards Testing

#### Test Block Attack Card
```javascript
// Can be played during any turn (reactive)
socket.emit('play-effect-card', {
  cardName: 'Block Attack'
});

// Expected response:
// { action: "attack_blocked", player: "yourPlayer", statusId: "block_..." }
```

#### Test Conditional Conquer Card
```javascript
// Prerequisites: Player must control entire continent
socket.emit('play-effect-card', {
  cardName: 'Conditional Conquer',
  target: 'countryName'  // Country in controlled continent
});

// Expected response:
// { action: "conditional_conquer", country: "countryName", continent: "continentName", newOwner: "yourPlayer" }
```

### 5. Card Validation Testing

**Objective**: Test that cards properly validate conditions before execution.

```javascript
// Test invalid scenarios
socket.emit('play-effect-card', {
  cardName: 'Spy',
  target: 'nonexistent-player'
});
// Expected: Error response

socket.emit('play-effect-card', {
  cardName: 'Spy'
  // No target provided
});
// Expected: Error response

socket.emit('play-effect-card', {
  cardName: 'Conditional Conquer',
  target: 'enemy-country'  // When you don't control continent
});
// Expected: Error response
```

### 6. Status Manager Testing

**Objective**: Test temporary effects and status tracking.

```javascript
// 1. Apply a debuff effect (if you have country debuff card)
socket.emit('play-effect-card', {
  cardName: 'Country Debuff',
  target: 'enemy-country'
});

// 2. Check status via server logs or add debug endpoints
// Status should expire after specified rounds/turns

// 3. Apply block attack
socket.emit('play-effect-card', {
  cardName: 'Block Attack'
});

// 4. Try to attack - should be blocked
// Status should clear after one turn
```

### 7. Game Flow Integration Test

**Complete game flow test:**

```javascript
// 1. Create and join game
socket.emit('create-game', 'test-game');
// ... other players join ...

// 2. Start game
socket.emit('start-game');

// 3. Play various effect cards during turns
// 4. Verify effects work correctly
// 5. Verify status effects expire properly
// 6. Complete game and verify cleanup
```

## Testing Checklist

### ✅ Basic Functionality
- [ ] Server starts without errors
- [ ] Multiple games can be created simultaneously
- [ ] Effect card registry loads all cards
- [ ] Cards can be retrieved by name

### ✅ Instant Cards
- [ ] Spy card reveals target's hand
- [ ] Extra Dice card adds 2 dice cards to player
- [ ] Steal Card successfully steals random card
- [ ] Instant Conquer works on neighboring countries

### ✅ Conditional Cards  
- [ ] Block Attack card creates defensive status
- [ ] Conditional Conquer requires continent control
- [ ] Cards respect timing restrictions

### ✅ Validation System
- [ ] Invalid targets are rejected
- [ ] Cards cannot be played at wrong times
- [ ] Missing required parameters cause errors
- [ ] Players cannot target themselves inappropriately

### ✅ Status Management
- [ ] Temporary statuses are applied correctly
- [ ] Statuses expire at correct times
- [ ] Status effects are isolated per game
- [ ] Status cleanup works properly

### ✅ Multi-Game Isolation
- [ ] Card effects don't affect other games
- [ ] Status effects are game-specific
- [ ] Game state remains separate

## Debugging Tips

1. **Check Server Logs**: Monitor console output for errors and debug info

2. **Add Debug Endpoints**: Temporarily add routes to inspect game state:
```javascript
app.get('/debug/games', (req, res) => {
  res.json({
    games: Array.from(gamesMap.keys()),
    players: Array.from(playerGameMap.entries())
  });
});
```

3. **Browser DevTools**: Use Network tab to monitor Socket.IO messages

4. **Add Logging**: Temporarily add console.log statements in effect card execution

## Common Issues & Solutions

1. **Cards Not Found**: Check EffectCardRegistry imports and registrations
2. **Validation Failures**: Verify game state meets card requirements  
3. **Status Not Expiring**: Check game.round vs game.currentRound property names
4. **Multi-Game Issues**: Verify game.id is properly set and used

## Sample Test Script

Create a `test-effects.js` file for automated testing:

```javascript
const io = require('socket.io-client');

async function testEffectCards() {
  const socket = io('http://localhost:3001');
  
  socket.on('connect', () => {
    console.log('Connected to server');
    
    // Run your test sequences here
    socket.emit('create-game', 'test-' + Date.now());
  });
  
  socket.on('game-created', (data) => {
    console.log('Game created:', data);
    // Continue testing...
  });
  
  // Add more event handlers and test logic
}

testEffectCards();
```

Run with: `node test-effects.js`

## Performance Testing

Test with multiple concurrent games and players to ensure the system scales properly:

```bash
# Create multiple test games simultaneously
for i in {1..10}; do node test-effects.js & done
```

Monitor memory usage and response times during heavy load.