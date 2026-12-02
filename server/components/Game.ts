import { CountryType, PlayerType, ActionType, EffectCardType, GameType, ContinentType, EnumGameStates, GameConfigType, ObjectiveType, EnumObjectiveType, SpecialCardQueueItem } from "../types.ts";
import { Country } from "./Country.ts";
import { Player } from "./Player.ts";
import { EffectCardExecutor, EFFECT_CARDS } from "./EffectCards.ts";

export class Game implements GameType {
  id: string;
  countries: CountryType[] = [];
  continents: ContinentType[] = [];
  players: PlayerType[] = [];
  currentPlayer: PlayerType;
  round = 0;
  state = EnumGameStates.Waiting;
  owner: PlayerType;
  gameConfig: GameConfigType[] = [];
  currentAction?: ActionType;
  specialCardQueue: SpecialCardQueueItem[] = [];
  
  // Card management
  centralDeck: number[][] = [];
  usedCards: number[][] = [];
  effectCardDeck: EffectCardType[] = [];
  objectives: ObjectiveType[] = [];
  
  constructor(gameId: string, ownerName: string) {
    this.id = gameId;
    const ownerPlayer = new Player(ownerName);
    this.owner = ownerPlayer;
    this.currentPlayer = ownerPlayer;
    this.players = [ownerPlayer];
    this.generateDiceCards();
    this.generateContinents();
    this.initializeEffectCards();
  }

  private initializeEffectCards() {
    // Create multiple copies of each effect card
    this.effectCardDeck = [];
    EFFECT_CARDS.forEach(card => {
      for (let i = 0; i < 3; i++) { // 3 copies of each card
        this.effectCardDeck.push({...card});
      }
    });
    // Shuffle the effect card deck
    this.effectCardDeck = this.effectCardDeck.sort(() => Math.random() - 0.5);
  }

  // Generate only valid descending dice cards (56 total)
  private generateDiceCards() {
    this.centralDeck = [];
    for (let first = 6; first >= 1; first--) {
      for (let second = first; second >= 1; second--) {
        for (let third = second; third >= 1; third--) {
          this.centralDeck.push([first, second, third]);
        }
      }
    }
    // Shuffle the deck
    this.centralDeck = this.centralDeck.sort(() => Math.random() - 0.5);
  }

  private generateContinents() {
    // Using the countries from client defaults but generating proper continents
    this.continents = [
      { name: "South America", countries: ["Argentina", "Brazil", "Chile", "Peru", "Colombia"], reward: 2, color: "green" },
      { name: "North America", countries: ["Mexico", "United States", "Canada"], reward: 2, color: "yellow" },
      { name: "Europe", countries: ["Greenland", "Iceland", "Norway", "Sweden", "Finland"], reward: 2, color: "blue" },
      { name: "Asia", countries: ["Russia", "China", "Mongolia", "India", "Pakistan", "Afghanistan"], reward: 3, color: "red" },
      { name: "Africa", countries: ["Egypt", "Libya", "Algeria", "Mali", "Senegal", "Sudan"], reward: 2, color: "orange" },
      { name: "Oceania", countries: ["Australia", "New Zealand", "Indonesia", "Papua New Guinea"], reward: 2, color: "purple" }
    ];

    // Create country objects with proper neighbors
    this.countries = [
      // South America
      new Country("Argentina", ["Chile", "Brazil"], "South America"),
      new Country("Brazil", ["Argentina", "Colombia", "Peru"], "South America"),
      new Country("Chile", ["Argentina", "Peru"], "South America"),
      new Country("Peru", ["Chile", "Brazil", "Colombia"], "South America"),
      new Country("Colombia", ["Brazil", "Peru", "Mexico"], "South America"),

      // North America
      new Country("Mexico", ["Colombia", "United States"], "North America"),
      new Country("United States", ["Mexico", "Canada"], "North America"),
      new Country("Canada", ["United States", "Greenland"], "North America"),

      // Europe
      new Country("Greenland", ["Canada", "Iceland"], "Europe"),
      new Country("Iceland", ["Greenland", "Norway"], "Europe"),
      new Country("Norway", ["Iceland", "Sweden", "Finland"], "Europe"),
      new Country("Sweden", ["Norway", "Finland"], "Europe"),
      new Country("Finland", ["Norway", "Sweden", "Russia"], "Europe"),

      // Asia
      new Country("Russia", ["Finland", "China", "Mongolia"], "Asia"),
      new Country("China", ["Russia", "India", "Mongolia"], "Asia"),
      new Country("Mongolia", ["Russia", "China"], "Asia"),
      new Country("India", ["China", "Pakistan"], "Asia"),
      new Country("Pakistan", ["India", "Afghanistan"], "Asia"),
      new Country("Afghanistan", ["Pakistan"], "Asia"),

      // Africa
      new Country("Egypt", ["Libya", "Sudan"], "Africa"),
      new Country("Libya", ["Egypt", "Sudan", "Algeria"], "Africa"),
      new Country("Algeria", ["Libya", "Mali"], "Africa"),
      new Country("Mali", ["Algeria", "Senegal"], "Africa"),
      new Country("Senegal", ["Mali"], "Africa"),
      new Country("Sudan", ["Libya", "Egypt"], "Africa"),

      // Oceania
      new Country("Australia", ["New Zealand", "Indonesia"], "Oceania"),
      new Country("New Zealand", ["Australia"], "Oceania"),
      new Country("Indonesia", ["Australia", "Papua New Guinea"], "Oceania"),
      new Country("Papua New Guinea", ["Indonesia"], "Oceania")
    ];
  }

  private generateObjectives() {
    const playerCount = this.players.length;
    this.objectives = [];

    // Generate balanced objectives based on player count
    const objectiveTemplates = [
      // Continent control objectives
      { type: EnumObjectiveType.Continent, target: "Asia", amount: 1 },
      { type: EnumObjectiveType.Continent, target: "South America", amount: 1 },
      { type: EnumObjectiveType.Continent, target: "North America", amount: 1 },
      
      // Multiple continent objectives
      { type: EnumObjectiveType.Country, target: "any", amount: Math.floor(24 / playerCount) + 2 },
      { type: EnumObjectiveType.Country, target: "Europe,Africa", amount: Math.floor(11 / playerCount) + 1 },
      
      // Player elimination (only if 3+ players)
      ...(playerCount >= 3 ? [{ type: EnumObjectiveType.Player, target: "random", amount: 1 }] : [])
    ];

    // Create objectives ensuring no duplicates
    for (let i = 0; i < playerCount && i < objectiveTemplates.length; i++) {
      const template = objectiveTemplates[i];
      this.objectives.push({
        description: this.generateObjectiveDescription(template),
        players: 1,
        objetiveConditions: [{
          type: template.type,
          amount: template.amount,
          target: template.target
        }]
      });
    }
  }

  private generateObjectiveDescription(template: any): string {
    switch (template.type) {
      case EnumObjectiveType.Continent:
        return `Control the entire continent of ${template.target}`;
      case EnumObjectiveType.Country:
        if (template.target === "any") {
          return `Control ${template.amount} countries`;
        }
        return `Control ${template.amount} countries in ${template.target.replace(',', ' or ')}`;
      case EnumObjectiveType.Player:
        return `Eliminate a specific player`;
      default:
        return "Unknown objective";
    }
  }

  addNewPlayer = (name: string, socketId: string): PlayerType => {
    if (this.players.length >= 6) {
      throw new Error("Maximum number of players reached");
    }
    if (this.state !== EnumGameStates.Waiting) {
      throw new Error("Game has already started");
    }
    
    const newPlayer = new Player(name, socketId);
    this.players.push(newPlayer);
    return newPlayer;
  };

  startGame = () => {
    if (this.players.length < 2) {
      throw new Error("Need at least 2 players to start");
    }
    
    this.state = EnumGameStates.Started;
    this.generateObjectives();
    this.assignObjectives();
    this.distributeCountries();
    this.assignInitialDiceCards();
    
    // Set first player randomly
    this.currentPlayer = this.players[Math.floor(Math.random() * this.players.length)];
  };

  private assignObjectives() {
    const shuffledObjectives = [...this.objectives].sort(() => Math.random() - 0.5);
    this.players.forEach((player, index) => {
      if (shuffledObjectives[index]) {
        player.objective = shuffledObjectives[index];
      }
    });
  }

  private distributeCountries() {
    const shuffledCountries = [...this.countries].sort(() => Math.random() - 0.5);
    
    this.players.forEach((player, playerIndex) => {
      const startIndex = playerIndex * Math.floor(this.countries.length / this.players.length);
      const endIndex = (playerIndex === this.players.length - 1) 
        ? this.countries.length 
        : (playerIndex + 1) * Math.floor(this.countries.length / this.players.length);
      
      for (let i = startIndex; i < endIndex; i++) {
        if (shuffledCountries[i]) {
          shuffledCountries[i].changeOwner(player);
        }
      }
    });
  }

  private assignInitialDiceCards() {
    const cardsPerPlayer = 5;
    
    this.players.forEach(player => {
      const cards = this.getDiceCard(cardsPerPlayer);
      player.addDiceCards(cards);
    });
  }

  getDiceCard = (count = 1): number[][] => {
    if (this.centralDeck.length < count) {
      // Shuffle used cards back into deck
      this.centralDeck = [...this.centralDeck, ...this.usedCards].sort(() => Math.random() - 0.5);
      this.usedCards = [];
      
      if (this.centralDeck.length < count) {
        throw new Error("Not enough dice cards available");
      }
    }
    
    const cards: number[][] = [];
    for (let i = 0; i < count; i++) {
      const card = this.centralDeck.pop();
      if (card) {
        cards.push(card);
      }
    }
    return cards;
  };

  setAttack = (attacker: PlayerType, defender: PlayerType, attackingCountry: CountryType, defensiveCountry: CountryType, diceCard: number[]) => {
    if (!this.isPlayerTurn(attacker)) {
      throw new Error("It's not the attacker's turn");
    }
    
    if (attackingCountry.owner !== attacker) {
      throw new Error("Attacker doesn't own the attacking country");
    }
    
    if (defensiveCountry.owner !== defender) {
      throw new Error("Defender doesn't own the defensive country");
    }
    
    if (!attackingCountry.isNeighbor(defensiveCountry.name)) {
      throw new Error("Countries are not neighbors");
    }
    
    if (!attacker.removeDiceCard(diceCard)) {
      throw new Error("Attacker doesn't have the specified dice card");
    }
    
    this.currentAction = {
      type: "attack",
      attacker,
      defender,
      attackingCountry,
      defensiveCountry,
      attackCard: diceCard,
      status: "pending"
    };
    
    this.usedCards.push(diceCard);
  };

  setDefense = (player: PlayerType, diceCard: number[]) => {
    if (!this.currentAction || this.currentAction.status !== "pending") {
      throw new Error("No pending attack");
    }
    
    if (this.currentAction.defender !== player) {
      throw new Error("Not the defending player");
    }
    
    // Player can either use their own card or draw from deck
    if (diceCard) {
      if (!player.removeDiceCard(diceCard)) {
        throw new Error("Defender doesn't have the specified dice card");
      }
    } else {
      // Draw random card from deck
      const drawnCards = this.getDiceCard(1);
      diceCard = drawnCards[0];
    }
    
    this.currentAction.defenseCard = diceCard;
    this.usedCards.push(diceCard);
  };

  attackConclude = (): ActionType => {
    if (!this.currentAction || !this.currentAction.defenseCard) {
      throw new Error("Attack not ready to conclude");
    }
    
    const { attackCard, defenseCard, attacker, defender, defensiveCountry } = this.currentAction;
    
    let attackerWins = 0;
    let defenderWins = 0;
    
    // Compare each position (higher wins, defender wins ties)
    for (let i = 0; i < 3; i++) {
      if (attackCard[i] > defenseCard[i]) {
        attackerWins++;
      } else {
        defenderWins++;
      }
    }
    
    if (attackerWins > defenderWins) {
      // Attacker wins - takes the country
      defensiveCountry.changeOwner(attacker);
      this.currentAction.result = "attacker_wins";
    } else {
      // Defender wins - keeps the country
      this.currentAction.result = "defender_wins";
    }
    
    this.currentAction.status = "success";
    const completedAction = this.currentAction;
    this.currentAction = undefined;
    
    return completedAction;
  };

  isPlayerTurn = (player: PlayerType): boolean => {
    return this.currentPlayer === player;
  };

  advanceTurn = (): PlayerType => {
    const currentIndex = this.players.indexOf(this.currentPlayer);
    const nextIndex = (currentIndex + 1) % this.players.length;
    
    // Check if round is complete
    if (nextIndex === 0) {
      this.endRound();
    }
    
    this.currentPlayer = this.players[nextIndex];
    return this.currentPlayer;
  };

  private endRound = () => {
    this.round++;
    
    // Give dice cards based on countries owned
    this.players.forEach(player => {
      const countryCount = player.countries.length;
      const newCardsCount = Math.floor(countryCount / 2) + 1;
      const newCards = this.getDiceCard(newCardsCount);
      const unusedCards = player.addDiceCards(newCards);
      
      // Put unused cards back in deck
      if (unusedCards.length > 0) {
        this.centralDeck = [...this.centralDeck, ...unusedCards].sort(() => Math.random() - 0.5);
      }
      
      // Give effect card if they conquered at least one country this round
      // TODO: Track conquests per round - for now give 1 card to everyone
      if (this.effectCardDeck.length > 0) {
        const effectCard = this.effectCardDeck.pop();
        if (effectCard) {
          player.addEffectCard(effectCard);
        }
      }
      
      // Give bonus effect cards for controlling continents
      this.continents.forEach(continent => {
        if (player.controlsContinent(continent)) {
          if (this.effectCardDeck.length > 0) {
            const bonusCard = this.effectCardDeck.pop();
            if (bonusCard) {
              player.addEffectCard(bonusCard);
            }
          }
        }
      });
    });
    
    // New turn order: last player becomes first
    const lastPlayerIndex = this.players.length - 1;
    this.currentPlayer = this.players[lastPlayerIndex];
  };

  checkWinConditions = (): PlayerType | null => {
    for (const player of this.players) {
      if (this.playerMeetsObjective(player)) {
        this.state = EnumGameStates.Ended;
        return player;
      }
    }
    return null;
  };

  private playerMeetsObjective(player: PlayerType): boolean {
    if (!player.objective) return false;
    
    for (const condition of player.objective.objetiveConditions) {
      switch (condition.type) {
        case EnumObjectiveType.Country:
          if (condition.target === "any") {
            if (player.countries.length < condition.amount) return false;
          } else {
            const targetContinents = condition.target.split(',');
            const countriesInTargets = player.countries.filter(country =>
              targetContinents.includes(country.continent)
            );
            if (countriesInTargets.length < condition.amount) return false;
          }
          break;
          
        case EnumObjectiveType.Continent:
          const continent = this.continents.find(c => c.name === condition.target);
          if (!continent || !player.controlsContinent(continent)) return false;
          break;
          
        case EnumObjectiveType.Player:
          // TODO: Implement player elimination tracking
          break;
      }
    }
    return true;
  }

  playEffectCard = (player: PlayerType, cardName: string, target?: string) => {
    if (!player.hasEffectCard(cardName)) {
      throw new Error(`Player doesn't have effect card: ${cardName}`);
    }
    
    const card = player.effectcards.find(c => c.name === cardName);
    if (!card) return;
    
    // Execute the effect card
    const result = EffectCardExecutor.executeCard(this, player, cardName, target);
    
    // Remove the card from player's hand
    player.removeEffectCard(cardName);
    
    return result;
  };
}
  };

  addPlayer = (playerName: string, socketId: string) => {
    if (this.players.length >= 8) {
      throw new Error("Maximum number of players reached");
    }
    const newPlayer = new Player(playerName, socketId);
    this.players.push(newPlayer);
  };

  private generateDiceCards() {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        for (let k = 0; k < 6; k++) {
          this.availableDiceCards.push([i + 1, j + 1, k + 1]);
        }
      }
    }

    this.availableDiceCards = this.availableDiceCards.sort(() => Math.random() - 0.5);
  }

  startGame = () => {
    this.state = "started" as EnumGameStates;
    this.generateCountriesAndAssignToPlayers();
    this.generateDiceCards();
    this.assignDiceCards();
    this.assignEffectCards();
  }

  playEffectCard = (playerIndex: number, cardName: string) => {
    
  };

  getDiceCard = (n = 1) => {
    if (this.availableDiceCards.length < n) {
      throw new Error("Not enough dice cards available");
    }
    let cards: number[][] = [];
    for (let i = 0; i < n; i++) {
      const cardIndex = Math.floor(Math.random() * this.availableDiceCards.length);
      let card = this.availableDiceCards.splice(cardIndex, 1)[0];
      if (!card) {
        throw new Error("Failed to get a dice cards");
      }
      
      cards.push(card)
    }
    return cards;
  }

  isPlayerTurn = (playerIndex: number) => {
    return ((this.turn + 1) % this.players.length + this.turnOffset % this.players.length) === playerIndex;
  };

  private generateCountriesAndAssignToPlayers() {
    const numCountries = this.players.length * 8;
    const selectedNames = FAKE_COUNTRY_NAMES.slice(0, numCountries);
    const continentCount = this.continents.length;

    const allCountries: CountryType[] = selectedNames.map((name, idx) => {
      const continent = this.continents[idx % continentCount];
      continent.countries.push(name);
      return new Country(
        name,
        [],
        continent.name
      )
    });

    const adjacency: Record<string, Set<string>> = {};

    for (const country of allCountries) {
      adjacency[country.name] = new Set();
    }

    for (const country of allCountries) {
      const sameContinent = allCountries.filter(
        (c) => c.continent === country.continent && c.name !== country.name
      );
      const otherContinent = allCountries.filter(
        (c) => c.continent !== country.continent
      );

      const numNeighbors = Math.min(
        allCountries.length - 1,
        Math.floor(Math.random() * 5) + 1
      );

      const neighbors = new Set<string>();

      const numSameContinent = Math.floor(numNeighbors * 0.7);
      const numOtherContinent = numNeighbors - numSameContinent;

      while (neighbors.size < numSameContinent && sameContinent.length > 0) {
        const candidate =
          sameContinent[Math.floor(Math.random() * sameContinent.length)];
        if (candidate.name !== country.name) {
          neighbors.add(candidate.name);
        }
      }

      while (neighbors.size < numNeighbors && otherContinent.length > 0) {
        const candidate =
          otherContinent[Math.floor(Math.random() * otherContinent.length)];
        if (candidate.name !== country.name) {
          neighbors.add(candidate.name);
        }
      }

      for (const neighbor of neighbors) {
        adjacency[country.name].add(neighbor);
        adjacency[neighbor].add(country.name);
      }
    }

    for (const country of allCountries) {
      country.neighbors = [...adjacency[country.name]];
    }
  }

  private assignDiceCards() {
    const numCardsPerPlayer: number = this.gameConfig.find(config => config.type === "diceCards")?.value as number || 7;
    
    for (const player of this.players) {
      player.dicecards = [];
      for (let i = 0; i < numCardsPerPlayer; i++) {
        if (this.availableDiceCards.length === 0) {
          throw new Error("No dice cards available");
        }
        const cardIndex = Math.floor(Math.random() * this.availableDiceCards.length);
        const card = this.availableDiceCards[cardIndex];
        player.dicecards.push(card);
        this.availableDiceCards.splice(cardIndex, 1);
      }
    }
  }

  private assignEffectCards() {

  }

  advanceTurn = () => {
    this.turn = this.turn + 1;
    if ((this.turn + 1) % this.players.length + this.turnOffset % this.players.length === 0) {
      this.endRound();
    }
    return (this.turn + 1) % this.players.length + this.turnOffset % this.players.length;
  };

  private endRound = () => {
    this.round++;
    this.turnOffset++;
    this.players.forEach((element, index) => {
      const diceCardsToAdd = element.countries.length % 2 + Math.floor(element.countries.length);
      const newDiceCards = this.getDiceCard(diceCardsToAdd);
      this.players[index].addDiceCards(newDiceCards); 
    })
  };

  addDiceCardToDeck = () => {

  }

  addEffectCardToDeck = () => {

  }

  getCountryOwner = (country: string) => {
    const foundPlayer = this.players.find(player => player.countries.some(c => c.name === country));
    if (!foundPlayer) {
      throw new Error(`Country ${country} does not have an owner`);
    }
    return foundPlayer.name;
  }
}
