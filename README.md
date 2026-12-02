# TEG Game Online

An online implementation of the TEG (Táctica y Estrategia de Guerra) board game, a strategic conquest game where players compete to complete objectives by conquering countries across different continents.

## Game Overview

TEG is a strategic board game similar to Risk, where players use armies and dice to conquer territories. This online version features unique mechanics including dice "cards" and special effect cards that add tactical depth to the classic formula.

## 🎯 Game Objective

Players must complete their assigned objective to win the game. Objectives can include:
- **Player Elimination**: Destroy a specific player
- **Continent Control**: Control all countries in specific continents
- **Country Control**: Control a specific number of countries

## 🎲 Core Game Mechanics

### Dice Cards System
Unlike traditional dice rolling, TEG uses a unique "dice cards" system:
- Each player draws from a central deck of **56 unique dice cards**
- Each card contains 3 numbers ordered from highest to lowest (6 to 1)
- Examples: 666, 654, 611, 543, 322, 111
- **Cards cannot be repeated** - once used, they're returned to the central deck
- Players must strategically manage their dice cards throughout the game

### Country Conquest
- Countries can **only attack neighboring countries** (see country borders in game)

### Special Effect Cards
Players can earn special effect cards during gameplay:
- Cards are claimed when you **conquer at least one country** in your turn
- Some special cards can be **used at any time**

## 🔄 Game Flow

### Pre-Game Special Cards Phase
Before the main game begins, there's a special card usage phase:
- Players decide special cards to use in **reverse turn order**
- Players can choose to skip and use cards later
- Initial turn order is decided at random

### Main Game Phase
- After special cards phase, the starting player begins
- Players can attack and use special cards in any order during their turn
- Turns continue until a player completes their objective and wins the game
- At the end of each round, players receive new dice cards and special cards based on their conquests
- Turn order is determined by the last player in the previous round, who goes first in the next round
- Players can choose to end their turn at any time, even if they have dice cards left

## 🗺️ World Map

The game features a simplified world map with the following continents:
- **South America**: Argentina, Brazil, Chile, Peru, Colombia, Venezuela, Bolivia
- **North America**: Mexico, United States, Canada, Alaska
- **Europe**: Greenland, Iceland, Norway, Sweden, Finland, United Kingdom, France, Germany, Spain, Italy, Poland, Ukraine
- **Asia**: Russia, China, Mongolia, India, Pakistan, Afghanistan, Iran, Saudi Arabia, Turkey, Japan, Korea, Vietnam, Thailand, Kamchaska, Philippines
- **Africa**: Egypt, Sudan, Nigeria, South Africa, Kenya, Ethiopia
- **Oceania**: Australia, New Zealand, Indonesia

## 🔧 Technical Implementation

### Architecture
- **Frontend**: React + TypeScript + Vite
- **Backend**: Node.js + TypeScript
- **Real-time Communication**: WebSockets

### Key Components
- **Game State Management**: Centralized game state on server
- **Queue System**: Host-side queue for managing game actions and special card usage
- **Country Management**: Border validation and conquest logic
- **Player Management**: Turn order, objectives, and card management

## 🚧 Questions & Clarifications Needed

### Game Rules

1. **Dice Cards Replenishment**: How do players get new dice cards after using them?  
   Players get initially 5 dice cards at the start of the game. After using a card, it is discarded and cannot be used again (it gets back in the deck). Players can get more dice cards using special cards, or by conquering countries. At the end of the round players get 1 new dice card for each 2 countries, max of 15 CARDS (special and dice cards combined) in hand.

2. **Central Dice Deck**: There is a central deck containing all possible dice cards.  
   The deck contains **56 unique dice cards** with 3 numbers each, ordered from highest to lowest (6 to 1). Examples: 666, 654, 611, 543, 322, 111. Cards like 116 or 245 are invalid since numbers must be in descending order.

3. **Combat System**: How exactly does combat work with dice cards? (attacker vs defender)  
   When the player who is currently in turn attacks they choose a dice card to use, the defender can either choose a random card from the central deck or use one of their own cards. The cards consist of 3 numbers, each is compared to the corresponding number on the opponent's card. The player with the higher number wins that comparison. The defender wins ties. The player who wins the most comparisons wins the attack and conquers the country. If the defender wins, they keep their country. If the attacker wins, they conquer the country, taking the country card.

4. **Special Cards**: Complete list of special card types and their effects?  
   I will define this later, but they have different effects, some of them are:
   - Interrupt the game to play a card
   - Instantly conquer a country
   - Get extra dice cards
   - Debuff a country
   - Buff your turn
   - Buff your country
   - Steal a card from another player
   - View another player's hand

5. **Win Conditions**: How are objectives assigned? Are they secret?  
   Objectives are assigned at the start of the game, they are secret and only the player who has it knows it. They can be a combination of the following conditions:
   - Conquer a specific number of countries of a certain continent
   - Conquer a specific number of countries from any continent
   - Conquer a specific continent
   
   Making sure to distribute the amount of countries needed depending on the number of players, so they are achievable but not too easy. Also not having two players with the same objective, and making sure to not spread the objective across more than 2 continents, to make it more achievable.

### Turn Structure

1. **Game Order**: Random turn order is decided at the start, after that, the player who was last is first.

2. **Turn Phases**: Turns are very simple, you may attack or use special cards, in any order, as many times as you want, until you decide to end your turn or run out of dice cards. You can also choose to skip using special cards and save them for later turns.

3. **Attack Limits**: How many attacks can a player make per turn?  
   Until they run out of dice cards or decide to end their turn. They can attack as many times as they want, but they need to have dice cards to do so. They can also choose to end their turn at any time, even if they have dice cards left.

### Special Mechanics

1. **Card Distribution**: How are special cards distributed when multiple are available?  
   Special cards are distributed at random on the start (if enabled) or in the end of the round (1 if you conquered at least one country, and extras if you control a whole continent). Dice cards take priority over special cards, so you get dice cards first, and if you have space in your hand you get special cards. If there are more special cards than space in the player's hand the player only gets the number of cards that fit in their hand.

2. **Card Timing**: Which special cards can interrupt other players' turns?  
   There are many, but some examples are:
   - Steal a card from another player: can be used at any time, even during another player's turn
   - View another player's hand: can be used at any time, even during another player's turn
   - Interrupt the game to play a card: can be used at any time, even during another player's turn
   - Get extra dice cards: can be used at any time, even during another player's turn
   - Instantly conquer a country: can be used at any time, even during another player's turn

## 🎮 Getting Started

### Prerequisites
- Node.js (version 14+)
- npm or yarn

### Installation
```bash
# Clone the repository
git clone [repository-url]
cd teg-game-online

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Running the Game
```bash
# Start the server
cd server
npm start

# Start the client (in another terminal)
cd client
npm run dev
```

## 📝 Development Status

This project is currently in development. The basic structure includes:
- ✅ Country and continent definitions
- ✅ Basic game state management
- ✅ Player and game components
- 🚧 Combat system implementation
- 🚧 Special cards system
- 🚧 Queue management for special cards
- 🚧 WebSocket integration
- 🚧 UI/UX implementation

---

**Note**: This README will be updated as game rules are clarified and implementation progresses.