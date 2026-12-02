import { CountryType, EffectCardType, PlayerType, ObjectiveType, ContinentType, PlayerStatus } from "../types";

const PLAYER_COLORS = ["red", "blue", "green", "yellow", "purple", "orange", "black", "white", "pink", "brown"];

export class Player implements PlayerType {
    name: string;
    dicecards: number[][];
    effectcards: EffectCardType[];
    color: string;
    countries: CountryType[];
    socketId: string;
    objective: ObjectiveType;
    
    constructor(name: string, socketId: string = "") {
        this.name = name;
        this.color = PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)];
        this.dicecards = [];
        this.effectcards = [];
        this.countries = [];
        this.socketId = socketId;
        this.objective = {
            description: "",
            players: 0,
            objetiveConditions: []
        };
    }

    getStatus = (): PlayerStatus => {
        return {
            name: this.name,
            dicecards: this.dicecards.length,
            effectcards: this.effectcards.length,
            countries: this.countries.map(c => c.name),
            buff: [],
            debuff: []
        };
    };

    addDiceCards = (cards: number[][]) => {
        const maxCards = 15;
        const currentTotal = this.dicecards.length + this.effectcards.length;
        const spaceLeft = maxCards - currentTotal;
        const cardsToAdd = cards.slice(0, Math.max(0, spaceLeft));
        this.dicecards = [...this.dicecards, ...cardsToAdd];
        return cards.slice(cardsToAdd.length); // Return unused cards
    };

    removeDiceCard = (card: number[]): boolean => {
        const cardIndex = this.dicecards.findIndex(d => 
            d.length === card.length && d.every((val, i) => val === card[i])
        );
        if (cardIndex !== -1) {
            this.dicecards.splice(cardIndex, 1);
            return true;
        }
        return false;
    };

    addEffectCard = (card: EffectCardType) => {
        const maxCards = 15;
        const currentTotal = this.dicecards.length + this.effectcards.length;
        if (currentTotal < maxCards) {
            this.effectcards.push(card);
            return true;
        }
        return false;
    };

    removeEffectCard = (cardName: string): boolean => {
        const cardIndex = this.effectcards.findIndex(c => c.name === cardName);
        if (cardIndex !== -1) {
            this.effectcards.splice(cardIndex, 1);
            return true;
        }
        return false;
    };
    
    hasEffectCard = (card: string): boolean => {
        return this.effectcards.some((c) => c.name === card);
    };
    
    hasDiceCard = (card: number[]): boolean => {
        return this.dicecards.some((d) => 
            d.length === card.length && d.every((val, i) => val === card[i])
        );
    };

    getCountriesByContinent = (continent: string): CountryType[] => {
        return this.countries.filter(country => country.continent === continent);
    };

    controlsContinent = (continent: ContinentType): boolean => {
        const continentCountries = continent.countries;
        const playerCountries = this.countries.map(c => c.name);
        return continentCountries.every(countryName => playerCountries.includes(countryName));
    };
}