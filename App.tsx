
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameState, TileType, Tile, WildIsland, Vector2, Particle, FloatingText } from './types';
import { TILE_SIZE, PLAYER_SPEED, GROWTH_RATE, COSTS, TILE_COLORS, INITIAL_CAPTURE_RANGE } from './constants';
import GameCanvas from './components/GameCanvas';
import HUD from './components/HUD';

const INITIAL_STATE: GameState = {
  playerPos: { x: TILE_SIZE / 2, y: TILE_SIZE / 2 },
  playerTiles: [
    { id: '0,0', x: 0, y: 0, type: TileType.SOIL },
    { id: '1,0', x: 1, y: 0, type: TileType.SOIL },
    { id: '0,1', x: 0, y: 1, type: TileType.SOIL },
    { id: '1,1', x: 1, y: 1, type: TileType.SOIL },
  ],
  wildIslands: [],
  particles: [],
  floatingTexts: [],
  selectedTileId: null,
  captureRange: INITIAL_CAPTURE_RANGE,
  resources: {
    wood: 15,
    seeds: 5,
    soil: 10,
    stone: 0,
    coins: 5,
    population: 1,
    maxPopulation: 2,
  },
  lastUpdate: Date.now(),
};

const MAX_WILD_ISLANDS = 30;
const MAX_ISLAND_LIFE_MS = 25000;
const CLEANUP_DISTANCE = 1500; 

const App: React.FC = () => {
  // Use Ref for high-frequency engine data to bypass React diffing
  const engineStateRef = useRef<GameState>({ ...INITIAL_STATE });
  
  // Use State only for UI/HUD relevant data
  const [resources, setResources] = useState(INITIAL_STATE.resources);
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [captureRange, setCaptureRange] = useState(INITIAL_STATE.captureRange);
  const [playerTilesCount, setPlayerTilesCount] = useState(INITIAL_STATE.playerTiles.length);
  const [showRules, setShowRules] = useState(false);
  
  const keysPressed = useRef<Set<string>>(new Set());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => keysPressed.current.add(e.key.toLowerCase());
    const handleKeyUp = (e: KeyboardEvent) => keysPressed.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const spawnParticles = (x: number, y: number, color: string, count = 5) => {
    const state = engineStateRef.current;
    if (state.particles.length > 200) state.particles.splice(0, count); // Limit total particles
    for (let i = 0; i < count; i++) {
      state.particles.push({
        id: Math.random().toString(),
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 1,
        maxLife: 1,
        color
      });
    }
  };

  const addFloatingText = (x: number, y: number, text: string, color: string) => {
    engineStateRef.current.floatingTexts.push({
      id: Math.random().toString(),
      x,
      y,
      text,
      color,
      life: 1
    });
  };

  const syncUI = useCallback(() => {
    const state = engineStateRef.current;
    setResources({ ...state.resources });
    setCaptureRange(state.captureRange);
    setPlayerTilesCount(state.playerTiles.length);
  }, []);

  useEffect(() => {
    const spawnInterval = setInterval(() => {
      const state = engineStateRef.current;
      if (state.wildIslands.length >= MAX_WILD_ISLANDS) return;
      
      const side = Math.floor(Math.random() * 4);
      let spawnX = 0, spawnY = 0;
      const margin = 800; 
      
      if (side === 0) { spawnX = Math.random() * window.innerWidth; spawnY = -margin; }
      else if (side === 1) { spawnX = window.innerWidth + margin; spawnY = Math.random() * window.innerHeight; }
      else if (side === 2) { spawnX = Math.random() * window.innerWidth; spawnY = window.innerHeight + margin; }
      else { spawnX = -margin; spawnY = Math.random() * window.innerHeight; }

      const worldSpawnX = spawnX + state.playerPos.x - window.innerWidth/2;
      const worldSpawnY = spawnY + state.playerPos.y - window.innerHeight/2;

      const isGoldIsland = Math.random() > 0.85;
      const type = isGoldIsland ? TileType.GOLD : (Math.random() > 0.4 ? TileType.SOIL : TileType.ROCK);

      const dx = state.playerPos.x - worldSpawnX;
      const dy = state.playerPos.y - worldSpawnY;
      const mag = Math.hypot(dx, dy);
      const speed = (2.0 + Math.random() * 3.0) * 0.35;

      state.wildIslands.push({
        id: Math.random().toString(),
        pos: { x: worldSpawnX, y: worldSpawnY },
        velocity: { 
          x: (dx / mag) * speed + (Math.random() - 0.5) * 0.5, 
          y: (dy / mag) * speed + (Math.random() - 0.5) * 0.5 
        },
        tiles: [{ id: 'w' + Math.random(), x: 0, y: 0, type }],
        createdAt: Date.now()
      });
    }, 600); 
    return () => clearInterval(spawnInterval);
  }, []);

  const update = useCallback(() => {
    const state = engineStateRef.current;
    const now = Date.now();
    
    // Player movement
    let moveX = 0, moveY = 0;
    if (keysPressed.current.has('w')) moveY -= PLAYER_SPEED;
    if (keysPressed.current.has('s')) moveY += PLAYER_SPEED;
    if (keysPressed.current.has('a')) moveX -= PLAYER_SPEED;
    if (keysPressed.current.has('d')) moveX += PLAYER_SPEED;

    const nextX = state.playerPos.x + moveX;
    const nextY = state.playerPos.y + moveY;
    
    const onTile = state.playerTiles.some(t => {
      const tx = t.x * TILE_SIZE;
      const ty = t.y * TILE_SIZE;
      return nextX >= tx && nextX <= tx + TILE_SIZE && nextY >= ty && nextY <= ty + TILE_SIZE;
    });

    if (onTile) {
      state.playerPos.x = nextX;
      state.playerPos.y = nextY;
    }

    // Island movement and cleanup
    state.wildIslands = state.wildIslands.filter(i => {
      i.pos.x += i.velocity.x;
      i.pos.y += i.velocity.y;
      const dist = Math.hypot(i.pos.x - state.playerPos.x, i.pos.y - state.playerPos.y);
      const age = now - i.createdAt;
      return dist < CLEANUP_DISTANCE && age < MAX_ISLAND_LIFE_MS;
    });

    // Particle update
    state.particles = state.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.02;
      return p.life > 0;
    });

    // Floating text update
    state.floatingTexts = state.floatingTexts.filter(t => {
      t.y -= 0.6;
      t.life -= 0.015;
      return t.life > 0;
    });

    // Tree growth
    state.playerTiles.forEach(t => {
      if (t.hasTree && (t.growthStage || 0) < 100) {
        t.growthStage = Math.min(100, (t.growthStage || 0) + GROWTH_RATE);
      }
    });
  }, []);

  useEffect(() => {
    let frameId: number;
    const loop = () => {
      update();
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [update]);

  const handleTileAction = (tile: Tile) => {
    const worldX = tile.x * TILE_SIZE + TILE_SIZE / 2;
    const worldY = tile.y * TILE_SIZE + TILE_SIZE / 2;
    const state = engineStateRef.current;

    if (tile.hasTree && tile.growthStage === 100) {
      spawnParticles(worldX, worldY, '#228B22', 12);
      addFloatingText(worldX, worldY, '+2 木头', '#A0522D');
      state.resources.wood += 2;
      if (Math.random() > 0.6) state.resources.seeds += 1;
      if (Math.random() > 0.7) state.resources.soil += 1;
      if (Math.random() > 0.9) state.resources.coins += 1;
      
      const target = state.playerTiles.find(t => t.id === tile.id);
      if (target) {
        target.hasTree = false;
        target.growthStage = 0;
      }
      syncUI();
    } else {
      const newId = selectedTileId === tile.id ? null : tile.id;
      setSelectedTileId(newId);
      state.selectedTileId = newId;
    }
  };

  const collectWildTile = (islandId: string, wildTile: Tile, worldPos: Vector2) => {
    const state = engineStateRef.current;
    const tileCenter = { x: worldPos.x + TILE_SIZE / 2, y: worldPos.y + TILE_SIZE / 2 };
    const dist = Math.hypot(tileCenter.x - state.playerPos.x, tileCenter.y - state.playerPos.y);
    
    if (dist > state.captureRange) {
      addFloatingText(tileCenter.x, tileCenter.y, "范围不足", "#ef4444");
      return;
    }

    const gridX = Math.round(worldPos.x / TILE_SIZE);
    const gridY = Math.round(worldPos.y / TILE_SIZE);

    spawnParticles(tileCenter.x, tileCenter.y, TILE_COLORS[wildTile.type], 12);
    
    let coinGain = 0;
    if (wildTile.type === TileType.GOLD) {
      coinGain = 5 + Math.floor(Math.random() * 5);
      addFloatingText(tileCenter.x, tileCenter.y, `+${coinGain} 金币!`, "#facc15");
    } else {
      addFloatingText(tileCenter.x, tileCenter.y, "地块吸收", "#3b82f6");
    }

    state.resources.soil += 2;
    state.resources.coins += coinGain;
    state.playerTiles.push({ ...wildTile, id: `${gridX},${gridY}`, x: gridX, y: gridY });
    
    state.wildIslands = state.wildIslands.map(i => {
      if (i.id !== islandId) return i;
      return { ...i, tiles: i.tiles.filter(t => t.id !== wildTile.id) };
    }).filter(i => i.tiles.length > 0);
    
    syncUI();
  };

  const craftPlant = () => {
    const state = engineStateRef.current;
    const tile = state.playerTiles.find(t => t.id === state.selectedTileId);
    if (tile && !tile.hasTree && !tile.building && state.resources.seeds > 0) {
      spawnParticles(tile.x * TILE_SIZE + TILE_SIZE / 2, tile.y * TILE_SIZE + TILE_SIZE / 2, '#DEB887', 6);
      state.resources.seeds -= 1;
      tile.hasTree = true;
      tile.growthStage = 0;
      syncUI();
    }
  };

  const craftDig = () => {
    const state = engineStateRef.current;
    const tile = state.playerTiles.find(t => t.id === state.selectedTileId);
    if (tile && (tile.type === TileType.SOIL || tile.type === TileType.GRASS)) {
      spawnParticles(tile.x * TILE_SIZE + TILE_SIZE/2, tile.y * TILE_SIZE + TILE_SIZE/2, '#8B4513', 8);
      addFloatingText(tile.x * TILE_SIZE + TILE_SIZE/2, tile.y * TILE_SIZE + TILE_SIZE/2, "+1 泥土", "#8B4513");
      state.resources.soil += 1;
      syncUI();
    }
  };

  const craftExpand = () => {
    const state = engineStateRef.current;
    const tile = state.playerTiles.find(t => t.id === state.selectedTileId);
    if (!tile || state.resources.soil < COSTS.EXPAND.soil) return;
    const neighbors = [{ x: tile.x + 1, y: tile.y }, { x: tile.x - 1, y: tile.y }, { x: tile.x, y: tile.y + 1 }, { x: tile.x, y: tile.y - 1 }];
    const freeNeighbor = neighbors.find(n => !state.playerTiles.some(pt => pt.x === n.x && pt.y === n.y));
    if (freeNeighbor) {
      spawnParticles(freeNeighbor.x * TILE_SIZE + TILE_SIZE/2, freeNeighbor.y * TILE_SIZE + TILE_SIZE/2, '#8B4513', 15);
      state.resources.soil -= COSTS.EXPAND.soil;
      state.playerTiles.push({ id: `${freeNeighbor.x},${freeNeighbor.y}`, x: freeNeighbor.x, y: freeNeighbor.y, type: TileType.SOIL });
      syncUI();
    }
  };

  const buildOrUpgradeBeacon = () => {
    const state = engineStateRef.current;
    const tile = state.playerTiles.find(t => t.id === state.selectedTileId);
    if (!tile) return;

    if (tile.building === 'BEACON') {
      const currentLevel = tile.level || 1;
      const upgradeCost = COSTS.BEACON_UPGRADE(currentLevel);
      if (state.resources.wood >= upgradeCost.wood && state.resources.coins >= upgradeCost.coins) {
        spawnParticles(tile.x * TILE_SIZE + TILE_SIZE/2, tile.y * TILE_SIZE + TILE_SIZE/2, '#FFD700', 20);
        addFloatingText(tile.x * TILE_SIZE + TILE_SIZE/2, tile.y * TILE_SIZE + TILE_SIZE/2, `升级 Lv.${currentLevel + 1}!`, "#facc15");
        state.captureRange += upgradeCost.rangeBonus;
        state.resources.wood -= upgradeCost.wood;
        state.resources.coins -= upgradeCost.coins;
        tile.level = currentLevel + 1;
        syncUI();
      }
    } else if (!tile.hasTree && !tile.building && state.resources.wood >= COSTS.BEACON.wood && state.resources.soil >= COSTS.BEACON.soil) {
      spawnParticles(tile.x * TILE_SIZE + TILE_SIZE/2, tile.y * TILE_SIZE + TILE_SIZE/2, '#ffd700', 20);
      state.captureRange += COSTS.BEACON.rangeBonus;
      state.resources.wood -= COSTS.BEACON.wood;
      state.resources.soil -= COSTS.BEACON.soil;
      tile.building = 'BEACON';
      tile.level = 1;
      syncUI();
    }
  };

  const buildTent = () => {
    const state = engineStateRef.current;
    const tile = state.playerTiles.find(t => t.id === state.selectedTileId);
    if (tile && !tile.hasTree && !tile.building && state.resources.wood >= COSTS.TENT.wood) {
      spawnParticles(tile.x * TILE_SIZE + TILE_SIZE/2, tile.y * TILE_SIZE + TILE_SIZE/2, '#3b82f6', 15);
      state.resources.wood -= COSTS.TENT.wood;
      state.resources.maxPopulation += COSTS.TENT.populationBonus;
      state.resources.population += 1;
      tile.building = 'TENT';
      syncUI();
    }
  };

  const selectedTile = engineStateRef.current.playerTiles.find(t => t.id === selectedTileId);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sky-100">
      <GameCanvas 
        gameStateRef={engineStateRef} 
        onTileClick={handleTileAction} 
        onWildTileClick={collectWildTile}
      />
      
      <HUD 
        resources={resources} 
        selectedTile={selectedTile}
        onPlant={craftPlant}
        onDig={craftDig}
        onExpand={craftExpand}
        onBuildTent={buildTent} 
        onBuildBeacon={buildOrUpgradeBeacon}
      />
      
      <div className="absolute top-1/2 -translate-y-1/2 left-4 z-10">
        <button 
          onClick={() => setShowRules(true)}
          className="bg-white/90 backdrop-blur hover:bg-white shadow-lg border border-sky-100 w-12 h-12 rounded-full flex items-center justify-center text-sky-600 transition-all transform hover:scale-110 active:scale-95"
        >
          <span className="text-2xl font-black">?</span>
        </button>
      </div>

      <div className="absolute top-4 left-4 p-4 bg-white/80 backdrop-blur rounded-xl shadow-sm pointer-events-none">
        <h1 className="text-xl font-bold text-gray-800 mb-2">空岛 (Sky Island)</h1>
        <ul className="text-xs text-gray-600 space-y-1">
          <li>• <span className="font-bold text-yellow-500">金色地块</span> 含有大量金币资源</li>
          <li>• <span className="font-bold text-yellow-600">引航灯</span> 可升级，扩大捕获半径</li>
          <li>• <span className="font-bold text-emerald-600">优化模式</span>: 已启用物理-UI 解耦渲染</li>
        </ul>
      </div>

      {showRules && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-8 relative">
            <button onClick={() => setShowRules(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 font-bold">✕</button>
            <h2 className="text-3xl font-black text-gray-800 mb-6 text-center">游戏规则</h2>
            <div className="space-y-4 text-gray-700">
               <p>• <b>移动</b>: WASD。注意不要掉进虚空。</p>
               <p>• <b>吸收</b>: 点击蓝色圈内的漂浮地块。</p>
               <p>• <b>发展</b>: 掘地获取泥土用于扩张；种植树木获取木材。</p>
               <p>• <b>生存</b>: 建造营地提升人口，升级引航灯扩大探索范围。</p>
            </div>
            <button onClick={() => setShowRules(false)} className="w-full mt-8 bg-sky-500 text-white font-bold py-3 rounded-2xl">确认</button>
          </div>
        </div>
      )}

      {playerTilesCount === 0 && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm z-[100]">
          <div className="bg-white p-10 rounded-3xl text-center shadow-2xl">
            <h2 className="text-4xl font-black mb-6 text-gray-800">坠入虚空</h2>
            <button onClick={() => window.location.reload()} className="bg-sky-500 text-white px-10 py-3 rounded-full font-bold">重新开始</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
