
import React, { useRef, useEffect } from 'react';
import { GameState, Tile, Vector2 } from '../types';
import { TILE_SIZE, TILE_COLORS } from '../constants';

interface GameCanvasProps {
  gameStateRef: React.MutableRefObject<GameState>;
  onTileClick: (tile: Tile) => void;
  onWildTileClick: (islandId: string, tile: Tile, worldPos: Vector2) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameStateRef, onTileClick, onWildTileClick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fpsRef = useRef({ lastTime: 0, frameCount: 0, currentFps: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    let frameId: number;

    const render = (time: number) => {
      const state = gameStateRef.current;
      
      // FPS Calculation Logic
      const fps = fpsRef.current;
      fps.frameCount++;
      if (time - fps.lastTime >= 1000) {
        fps.currentFps = fps.frameCount;
        fps.frameCount = 0;
        fps.lastTime = time;
      }

      // Draw background
      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const offsetX = canvas.width / 2 - state.playerPos.x;
      const offsetY = canvas.height / 2 - state.playerPos.y;

      // 0. Draw Capture Range Indicator
      const pulse = Math.sin(time / 400) * 4;
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, state.captureRange + pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.03)';
      ctx.fill();

      // 1. Draw Player Tiles
      for (const tile of state.playerTiles) {
        const x = tile.x * TILE_SIZE + offsetX;
        const y = tile.y * TILE_SIZE + offsetY;
        
        ctx.fillStyle = TILE_COLORS[tile.type];
        ctx.fillRect(x, y, TILE_SIZE - 2, TILE_SIZE - 2);

        if (state.selectedTileId === tile.id) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 6, TILE_SIZE - 6);
        }

        if (tile.building === 'TENT') {
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(x + 5, y + 15, TILE_SIZE - 10, TILE_SIZE - 20);
          ctx.beginPath();
          ctx.moveTo(x + TILE_SIZE/2, y + 5);
          ctx.lineTo(x + 5, y + 15);
          ctx.lineTo(x + TILE_SIZE - 5, y + 15);
          ctx.fill();
        } else if (tile.building === 'BEACON') {
          const lv = tile.level || 1;
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x + 12, y + 10, TILE_SIZE - 24, TILE_SIZE - 15);
          ctx.shadowBlur = 8 + lv * 2;
          ctx.shadowColor = '#facc15';
          ctx.beginPath();
          ctx.arc(x + TILE_SIZE/2, y + 10, 6 + lv, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        if (tile.hasTree) {
          const size = (tile.growthStage || 0) / 100 * (TILE_SIZE * 0.7);
          ctx.fillStyle = (tile.growthStage === 100) ? '#166534' : '#b45309';
          ctx.beginPath();
          ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Draw Wild Islands
      for (const island of state.wildIslands) {
        for (const tile of island.tiles) {
          const worldX = island.pos.x + tile.x * TILE_SIZE;
          const worldY = island.pos.y + tile.y * TILE_SIZE;
          const x = worldX + offsetX;
          const y = worldY + offsetY;

          const dist = Math.hypot(worldX + TILE_SIZE/2 - state.playerPos.x, worldY + TILE_SIZE/2 - state.playerPos.y);
          const inRange = dist < state.captureRange;

          ctx.fillStyle = TILE_COLORS[tile.type];
          ctx.globalAlpha = inRange ? 0.9 : 0.4;
          ctx.fillRect(x, y, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.globalAlpha = 1.0;
          
          if (inRange) {
            ctx.strokeStyle = tile.type === 'GOLD' ? '#ffd700' : '#3b82f6';
            ctx.lineWidth = 2;
            ctx.strokeRect(x - 2, y - 2, TILE_SIZE + 2, TILE_SIZE + 2);
          }
        }
      }

      // 3. Draw Particles
      for (const p of state.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.fillRect(p.x + offsetX, p.y + offsetY, 4, 4);
      }
      ctx.globalAlpha = 1.0;

      // 4. Draw Player
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 5. Draw Floating Text
      ctx.font = 'bold 14px Inter';
      ctx.textAlign = 'center';
      for (const t of state.floatingTexts) {
        ctx.fillStyle = t.color;
        ctx.globalAlpha = t.life;
        ctx.fillText(t.text, t.x + offsetX, t.y + offsetY);
      }
      ctx.globalAlpha = 1.0;

      // 6. Draw FPS Counter (New)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(canvas.width - 85, 15, 70, 26);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`FPS: ${fps.currentFps}`, canvas.width - 25, 33);
      
      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const state = gameStateRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const offsetX = canvas.width / 2 - state.playerPos.x;
    const offsetY = canvas.height / 2 - state.playerPos.y;

    for (const tile of state.playerTiles) {
      const tx = tile.x * TILE_SIZE + offsetX;
      const ty = tile.y * TILE_SIZE + offsetY;
      if (clickX >= tx && clickX <= tx + TILE_SIZE && clickY >= ty && clickY <= ty + TILE_SIZE) {
        onTileClick(tile);
        return;
      }
    }

    for (const island of state.wildIslands) {
      for (const tile of island.tiles) {
        const worldX = island.pos.x + tile.x * TILE_SIZE;
        const worldY = island.pos.y + tile.y * TILE_SIZE;
        const tx = worldX + offsetX;
        const ty = worldY + offsetY;
        if (clickX >= tx && clickX <= tx + TILE_SIZE && clickY >= ty && clickY <= ty + TILE_SIZE) {
          onWildTileClick(island.id, tile, { x: worldX, y: worldY });
          return;
        }
      }
    }
  };

  return <canvas ref={canvasRef} className="cursor-crosshair block" onClick={handleClick} />;
};

export default GameCanvas;
