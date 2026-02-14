
import React from 'react';
import { COSTS } from '../constants';
import { Tile } from '../types';

interface HUDProps {
  resources: {
    wood: number;
    seeds: number;
    soil: number;
    stone: number;
    coins: number;
    population: number;
    maxPopulation: number;
  };
  selectedTile: Tile | undefined;
  onPlant: () => void;
  onDig: () => void;
  onExpand: () => void;
  onBuildTent: () => void;
  onBuildBeacon: () => void;
}

const HUD: React.FC<HUDProps> = ({ resources, selectedTile, onPlant, onDig, onExpand, onBuildTent, onBuildBeacon }) => {
  const isBeacon = selectedTile?.building === 'BEACON';
  const beaconLv = selectedTile?.level || 1;
  const upgradeCost = isBeacon ? COSTS.BEACON_UPGRADE(beaconLv) : null;
  
  const canBuild = selectedTile && !selectedTile.hasTree && !selectedTile.building;
  const canUpgrade = isBeacon && upgradeCost && resources.wood >= upgradeCost.wood && resources.coins >= upgradeCost.coins;

  return (
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 pointer-events-none">
      <div className="flex flex-col gap-4 items-center">
        
        {/* Resource Bar */}
        <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-xl px-6 py-4 flex items-center gap-8 pointer-events-auto border border-white/20">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">木头</span>
            <span className="text-xl font-black text-amber-900 leading-none">{resources.wood}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">金币</span>
            <span className="text-xl font-black text-yellow-600 leading-none">{resources.coins}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">泥土</span>
            <span className="text-xl font-black text-amber-700 leading-none">{resources.soil}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">人口</span>
            <span className={`text-xl font-black leading-none ${resources.population >= resources.maxPopulation ? 'text-rose-500' : 'text-blue-600'}`}>
              {resources.population} / {resources.maxPopulation}
            </span>
          </div>
        </div>

        {/* Action Menu */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-3xl shadow-2xl p-5 flex items-center gap-4 pointer-events-auto border border-white/10 w-full overflow-x-auto">
          <div className="bg-white/10 px-3 py-1.5 rounded-lg text-white font-black text-xs uppercase tracking-tighter whitespace-nowrap">
            制作台
          </div>

          <div className="flex gap-2 flex-1 pb-1">
            <button 
              onClick={onDig}
              disabled={!selectedTile || !!selectedTile.hasTree || !!selectedTile.building}
              className={`px-4 py-2.5 rounded-xl font-bold transition-all transform active:scale-95 flex flex-col items-start min-w-[90px] ${(!selectedTile || selectedTile.hasTree || selectedTile.building) ? 'bg-white/5 text-gray-600 cursor-not-allowed' : 'bg-orange-800 text-white hover:bg-orange-700'}`}
            >
              <span className="text-xs">⛏️ 掘地</span>
              <span className="text-[9px] opacity-60">获取泥土</span>
            </button>

            <button 
              onClick={onExpand}
              disabled={!selectedTile || resources.soil < COSTS.EXPAND.soil}
              className={`px-4 py-2.5 rounded-xl font-bold transition-all transform active:scale-95 flex flex-col items-start min-w-[90px] ${(selectedTile && resources.soil >= COSTS.EXPAND.soil) ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-white/5 text-gray-600 cursor-not-allowed'}`}
            >
              <span className="text-xs">🗺️ 扩张</span>
              <span className="text-[9px] opacity-60">-{COSTS.EXPAND.soil} 泥土</span>
            </button>

            {/* Upgrade or Build Beacon */}
            {isBeacon ? (
              <button 
                onClick={onBuildBeacon}
                disabled={!canUpgrade}
                className={`px-4 py-2.5 rounded-xl font-bold transition-all transform active:scale-95 flex flex-col items-start min-w-[100px] ${canUpgrade ? 'bg-yellow-500 text-black hover:bg-yellow-400' : 'bg-white/5 text-gray-600 cursor-not-allowed'}`}
              >
                <span className="text-xs font-black">⬆️ 升级灯塔</span>
                <span className="text-[9px] opacity-80">Lv.{beaconLv} → {beaconLv+1} (-{upgradeCost?.coins}💰)</span>
              </button>
            ) : (
              <button 
                onClick={onBuildBeacon}
                disabled={!canBuild || resources.wood < COSTS.BEACON.wood || resources.soil < COSTS.BEACON.soil}
                className={`px-4 py-2.5 rounded-xl font-bold transition-all transform active:scale-95 flex flex-col items-start min-w-[90px] ${(canBuild && resources.wood >= COSTS.BEACON.wood && resources.soil >= COSTS.BEACON.soil) ? 'bg-yellow-600 text-white hover:bg-yellow-500' : 'bg-white/5 text-gray-600 cursor-not-allowed'}`}
              >
                <span className="text-xs">💡 引航灯</span>
                <span className="text-[9px] opacity-60">范围++</span>
              </button>
            )}

            <button 
              onClick={onPlant}
              disabled={!canBuild || resources.seeds <= 0}
              className={`px-4 py-2.5 rounded-xl font-bold transition-all transform active:scale-95 flex flex-col items-start min-w-[90px] ${(canBuild && resources.seeds > 0) ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-white/5 text-gray-600 cursor-not-allowed'}`}
            >
              <span className="text-xs">🌱 播种</span>
              <span className="text-[9px] opacity-60">-1 种子</span>
            </button>

            <button 
              onClick={onBuildTent}
              disabled={!canBuild || resources.wood < COSTS.TENT.wood}
              className={`px-4 py-2.5 rounded-xl font-bold transition-all transform active:scale-95 flex flex-col items-start min-w-[100px] ${(canBuild && resources.wood >= COSTS.TENT.wood) ? 'bg-amber-700 text-white hover:bg-amber-800' : 'bg-white/5 text-gray-600 cursor-not-allowed'}`}
            >
              <span className="text-xs">⛺ 营地</span>
              <span className="text-[9px] opacity-60">-{COSTS.TENT.wood} 木头</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default HUD;
