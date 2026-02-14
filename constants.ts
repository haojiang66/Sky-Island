
import { TileType } from './types';

export const TILE_SIZE = 40;
export const WORLD_SPEED = 0.52; // Further reduced by 50% from 1.05
export const PLAYER_SPEED = 3.5;
export const GROWTH_RATE = 0.05;
export const INITIAL_CAPTURE_RANGE = 120;

export const TILE_COLORS: Record<TileType, string> = {
  [TileType.SOIL]: '#8B4513',
  [TileType.GRASS]: '#7CFC00',
  [TileType.ROCK]: '#808080',
  [TileType.WOOD]: '#A0522D',
  [TileType.GOLD]: '#FFD700',
  [TileType.EMPTY]: 'transparent',
};

export const COSTS = {
  TENT: { wood: 5, soil: 0, populationBonus: 2 },
  BEACON: { wood: 10, soil: 5, rangeBonus: 40 },
  BEACON_UPGRADE: (level: number) => ({
    wood: 5 + level * 5,
    coins: 2 + level * 3,
    rangeBonus: 30
  }),
  EXPAND: { soil: 4 },
  PLANT: { seeds: 1 }
};
