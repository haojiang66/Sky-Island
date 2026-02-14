
export enum TileType {
  SOIL = 'SOIL',
  GRASS = 'GRASS',
  ROCK = 'ROCK',
  WOOD = 'WOOD',
  GOLD = 'GOLD',
  EMPTY = 'EMPTY'
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface Tile {
  id: string;
  x: number;
  y: number;
  type: TileType;
  hasTree?: boolean;
  growthStage?: number; // 0 to 100
  building?: 'TENT' | 'BEACON';
  level?: number; // For upgradable buildings
}

export interface WildIsland {
  id: string;
  pos: Vector2;
  velocity: Vector2;
  tiles: Tile[];
  createdAt: number; // Added for lifecycle management
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface GameState {
  playerPos: Vector2;
  playerTiles: Tile[];
  wildIslands: WildIsland[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  selectedTileId: string | null;
  captureRange: number;
  resources: {
    wood: number;
    seeds: number;
    soil: number;
    stone: number;
    coins: number;
    population: number;
    maxPopulation: number;
  };
  lastUpdate: number;
}
