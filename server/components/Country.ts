import { CountryType, PlayerType } from "../types";

export class Country implements CountryType {
    name: string;
    neighbors: string[];
    continent: string;
    owner?: PlayerType;

    constructor(name: string, neighbors: string[] = [], continent: string = "", owner?: PlayerType) {
        this.name = name;
        this.neighbors = neighbors;
        this.continent = continent;
        this.owner = owner;
    }

    isNeighbor = (country: string) => {
        return this.neighbors.includes(country);
    };

    changeOwner = (newOwner: PlayerType) => {
        // Remove from current owner
        if (this.owner) {
            const countryIndex = this.owner.countries.findIndex(c => c.name === this.name);
            if (countryIndex !== -1) {
                this.owner.countries.splice(countryIndex, 1);
            }
        }
        
        // Add to new owner
        this.owner = newOwner;
        if (!newOwner.countries.find(c => c.name === this.name)) {
            newOwner.countries.push(this);
        }
    };
}