import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Trees, Wheat, Coins, Pickaxe, 
  Sword, Users, Home, Castle, Hammer, 
  ShieldAlert, Skull, ArrowUpCircle, Trash2, Map, Lock, 
  BookOpen, ShoppingBag, Anchor, Target, 
  Cross, Zap, Clock, Volume2, VolumeX, Eye, 
  Save, Download, Settings, Play, Music
} from 'lucide-react';

// --- AUDIO SYSTEM (Renesančná hudba & FX) ---

const AudioEngine = {
  ctx: null,
  musicInterval: null,
  isPlayingMusic: false,
  
  init: () => {
    if (!window.AudioContext) return;
    AudioEngine.ctx = new (window.AudioContext || window.webkitAudioContext)();
  },

  playTone: (freq, type, duration, vol = 0.1) => {
    if (!AudioEngine.ctx) AudioEngine.init();
    const osc = AudioEngine.ctx.createOscillator();
    const gain = AudioEngine.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, AudioEngine.ctx.currentTime);
    
    gain.gain.setValueAtTime(vol, AudioEngine.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, AudioEngine.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(AudioEngine.ctx.destination);
    
    osc.start();
    osc.stop(AudioEngine.ctx.currentTime + duration);
  },

  playMusic: () => {
    if (AudioEngine.musicInterval) clearInterval(AudioEngine.musicInterval);
    AudioEngine.isPlayingMusic = true;
    
    // Renesančná melódia (Lutna štýl)
    const melody = [
      293.66, 0, 329.63, 349.23, 392.00, 293.66, 220.00, 293.66, // D minor feel
      329.63, 0, 293.66, 261.63, 220.00, 246.94, 293.66, 0
    ];
    let noteIdx = 0;

    AudioEngine.musicInterval = setInterval(() => {
      const freq = melody[noteIdx];
      if (freq > 0 && AudioEngine.ctx) {
         // Lutna zvuk (Triangle s rýchlym decay)
         AudioEngine.playTone(freq, 'triangle', 0.4, 0.05);
         // Bassová linka
         if (noteIdx % 4 === 0) AudioEngine.playTone(freq / 2, 'sine', 0.8, 0.05);
      }
      noteIdx = (noteIdx + 1) % melody.length;
    }, 400); // BPM
  },

  stopMusic: () => {
    if (AudioEngine.musicInterval) clearInterval(AudioEngine.musicInterval);
    AudioEngine.isPlayingMusic = false;
  },

  playSfx: (type) => {
    if (!AudioEngine.ctx) AudioEngine.init();
    switch (type) {
      case 'click': AudioEngine.playTone(800, 'sine', 0.1, 0.05); break;
      case 'build': 
        AudioEngine.playTone(100, 'square', 0.1, 0.1); 
        setTimeout(() => AudioEngine.playTone(80, 'square', 0.2, 0.1), 150);
        break;
      case 'fanfare': // AoE style level up
        [440, 554, 659, 880].forEach((f, i) => setTimeout(() => AudioEngine.playTone(f, 'sawtooth', 0.3, 0.1), i * 100));
        break;
      case 'raid': // Horn
        AudioEngine.playTone(150, 'sawtooth', 1.5, 0.2);
        AudioEngine.playTone(148, 'sawtooth', 1.5, 0.2);
        break;
      case 'spy':
        AudioEngine.playTone(1200, 'sine', 0.5, 0.05);
        break;
      case 'error': AudioEngine.playTone(150, 'sawtooth', 0.2, 0.1); break;
    }
  }
};

// --- KONFIGURÁCIA ---

const COLS = 5;
const INITIAL_ROWS = 4;
const MAX_ROWS = 12;
const TICK_RATE = 1000;
const RAID_INTERVAL = 90; // Dlhší čas medzi útokmi, aby mal špeh zmysel

const BUILDINGS = {
  town_center: { name: 'Radnica', icon: <Castle size={24}/>, cost: { wood: 0, food: 0, gold: 0, stone: 0 }, baseHp: 2000, color: 'bg-blue-800', limit: 1, time: 10 },
  house: { name: 'Dom', icon: <Home size={24}/>, cost: { wood: 40, food: 0, gold: 0, stone: 0 }, baseHp: 200, color: 'bg-orange-800', time: 5 },
  farm: { name: 'Farma', icon: <Wheat size={24}/>, cost: { wood: 50, food: 0, gold: 0, stone: 0 }, baseHp: 150, color: 'bg-yellow-700', time: 5 },
  lumber: { name: 'Píla', icon: <Trees size={24}/>, cost: { wood: 25, food: 0, gold: 10, stone: 0 }, baseHp: 150, color: 'bg-emerald-800', time: 5 },
  quarry: { name: 'Kameňolom', icon: <Pickaxe size={24}/>, cost: { wood: 80, food: 50, gold: 0, stone: 0 }, baseHp: 200, color: 'bg-stone-600', time: 8 },
  mine: { name: 'Zlatá baňa', icon: <Coins size={24}/>, cost: { wood: 100, food: 100, gold: 0, stone: 20 }, baseHp: 300, color: 'bg-purple-900', time: 10 },
  chapel: { name: 'Kaplnka', icon: <Cross size={24}/>, cost: { wood: 150, food: 0, gold: 50, stone: 50 }, baseHp: 400, color: 'bg-sky-800', limit: 1, time: 15 },
  barracks: { name: 'Kasárne', icon: <Sword size={24}/>, cost: { wood: 150, food: 50, gold: 20, stone: 50 }, baseHp: 600, color: 'bg-red-800', time: 12 },
  academy: { name: 'Akadémia', icon: <BookOpen size={24}/>, cost: { wood: 300, food: 200, gold: 100, stone: 100 }, baseHp: 500, color: 'bg-indigo-800', limit: 1, time: 20 },
  market: { name: 'Trhovisko', icon: <ShoppingBag size={24}/>, cost: { wood: 200, food: 0, gold: 50, stone: 0 }, baseHp: 300, color: 'bg-amber-700', limit: 1, time: 8 },
  wall: { name: 'Hradba', icon: <Anchor size={24}/>, cost: { wood: 20, food: 0, gold: 0, stone: 10 }, baseHp: 1500, color: 'bg-stone-500', time: 3 },
  tower: { name: 'Veža', icon: <Target size={24}/>, cost: { wood: 100, food: 0, gold: 20, stone: 50 }, baseHp: 800, color: 'bg-slate-700', time: 10 }
};

const UNITS = {
  villager: { name: 'Osadník', cost: { food: 50, wood: 0, gold: 0, stone: 0 }, pop: 1 },
  spearman: { name: 'Kopijník', cost: { food: 60, wood: 25, gold: 0, stone: 0 }, pop: 1, power: 10, reqLvl: 1 },
  archer: { name: 'Lukostrelec', cost: { food: 80, wood: 50, gold: 10, stone: 0 }, pop: 1, power: 20, reqLvl: 2 },
  knight: { name: 'Rytier', cost: { food: 150, wood: 0, gold: 60, stone: 0 }, pop: 2, power: 50, reqLvl: 3, tech: 'chivalry' }
};

export default function PocketEmpireApp() {
  // --- STATE ---
  const [started, setStarted] = useState(false); // Pre Audio Context
  const [resources, setResources] = useState({ wood: 200, food: 200, gold: 50, stone: 0 });
  const [unlockedRows, setUnlockedRows] = useState(INITIAL_ROWS);
  const [grid, setGrid] = useState([]);
  const [units, setUnits] = useState({ villager: 2, spearman: 0, archer: 0, knight: 0 });
  const [researchedTechs, setResearchedTechs] = useState([]);
  
  // Herný cyklus
  const [gameTime, setGameTime] = useState(0);
  const [raidTimer, setRaidTimer] = useState(RAID_INTERVAL);
  const [nextRaidData, setNextRaidData] = useState(null); // { strength: int, targetIdx: int }
  
  // UI State
  const [selectedTile, setSelectedTile] = useState(null);
  const [message, setMessage] = useState(null);
  const [gameOver, setGameOver] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [spyReport, setSpyReport] = useState(null);

  const gridRef = useRef(null);

  // --- INIT & RAID GEN ---
  
  const generateRaidData = useCallback((currentTime, currentGrid, currentTcLevel) => {
    const timeFactor = 1 + Math.floor(currentTime / 120);
    const strength = Math.floor(30 * timeFactor * Math.pow(1.2, currentTcLevel));
    
    // Vyber cieľ
    const buildings = currentGrid.map((c, i) => ({c, i})).filter(x => x.c !== null);
    let targetIdx = -1;
    if (buildings.length > 0) {
        targetIdx = buildings[Math.floor(Math.random() * buildings.length)].i;
    }
    
    return { strength, targetIdx };
  }, []);

  // Prvotná inicializácia
  useEffect(() => {
    if (grid.length === 0) {
        const newGrid = Array(MAX_ROWS * COLS).fill(null);
        const centerIndex = Math.floor((INITIAL_ROWS * COLS) / 2);
        newGrid[centerIndex] = { type: 'town_center', level: 1, hp: 2000, maxHp: 2000, id: Date.now(), upgradeTimer: 0 };
        setGrid(newGrid);
        
        // Vygeneruj prvý útok
        setNextRaidData(generateRaidData(0, newGrid, 1));
    }
  }, [grid.length, generateRaidData]);

  // --- GAME LOOP ---
  useEffect(() => {
    if (gameOver || !started) return;

    const interval = setInterval(() => {
      setGameTime(t => t + 1);
      setRaidTimer(t => {
        if (t <= 1) {
          handleRaid();
          return RAID_INTERVAL;
        }
        return t - 1;
      });

      // Morálka
      const chapel = grid.find(t => t?.type === 'chapel' && t.upgradeTimer === 0);
      const morale = chapel ? 1 + (chapel.level * 0.1) : 1;

      // Produkcia
      let woodProd = Math.floor(units.villager * 0.2 * morale); 
      let foodProd = Math.floor(units.villager * 0.2 * morale);
      let goldProd = 0; let stoneProd = 0;

      setGrid(prevGrid => {
        return prevGrid.map(tile => {
            if (!tile) return null;
            if (tile.upgradeTimer === 0) {
                if (tile.type === 'lumber') woodProd += (tile.level * 2 * morale);
                if (tile.type === 'farm') foodProd += (tile.level * 2 * morale);
                if (tile.type === 'quarry') stoneProd += (tile.level * 1 * morale);
                if (tile.type === 'mine') goldProd += (tile.level * 1 * morale);
            } else {
                // Timer logic
                const newTimer = tile.upgradeTimer - 1;
                if (newTimer === 0) {
                    if(soundEnabled) AudioEngine.playSfx('fanfare');
                    return { ...tile, level: tile.level + 1, maxHp: tile.maxHp + 200, hp: tile.maxHp + 200, upgradeTimer: 0 };
                }
                return { ...tile, upgradeTimer: newTimer };
            }
            return tile;
        });
      });

      setResources(prev => ({
        wood: prev.wood + woodProd, food: prev.food + foodProd,
        gold: prev.gold + goldProd, stone: prev.stone + stoneProd
      }));

    }, TICK_RATE);

    return () => clearInterval(interval);
  }, [grid, units, gameOver, started, soundEnabled]);

  // --- ACTIONS ---

  const handleStart = () => {
      setStarted(true);
      AudioEngine.init();
      if(soundEnabled) AudioEngine.playMusic();
  };

  const showMessage = (text, type = 'info') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3500);
  };

  const handleRaid = () => {
    if(soundEnabled) AudioEngine.playSfx('raid');
    
    // Použi predpočítané dáta
    const raidData = nextRaidData || { strength: 20, targetIdx: -1 };
    const attackPower = raidData.strength;

    // Obrana
    const chapel = grid.find(t => t?.type === 'chapel' && t.upgradeTimer === 0);
    const morale = chapel ? 1 + (chapel.level * 0.1) : 1;
    
    let defense = ((units.spearman * 10) + (units.archer * 20) + (units.knight * 50)) * morale;
    if (researchedTechs.includes('tactics')) defense *= 1.1;
    
    grid.forEach(t => { if (t?.type === 'tower' && t.upgradeTimer === 0) defense += (t.level * 15 * morale); });

    if (defense >= attackPower) {
      showMessage(`Nájazd odrazený! (+${attackPower} Zlata)`, 'success');
      setResources(prev => ({ ...prev, gold: prev.gold + attackPower }));
    } else {
      const damage = attackPower - defense;
      showMessage(`OBRANA PRELOMENÁ! Škoda: ${Math.floor(damage)}`, 'error');
      if(soundEnabled) AudioEngine.playSfx('error');
      
      // Target Logic
      if (raidData.targetIdx !== -1 && grid[raidData.targetIdx]) {
          const target = grid[raidData.targetIdx];
          const newHp = target.hp - (damage * 8); // Veľký damage cielený
          
          setGrid(prev => {
              const ng = [...prev];
              if (newHp <= 0) {
                  ng[raidData.targetIdx] = null;
                  showMessage(`Barbari zničili: ${BUILDINGS[target.type].name}`, 'error');
                  if (target.type === 'town_center') setGameOver(true);
              } else {
                  ng[raidData.targetIdx] = { ...target, hp: newHp };
              }
              return ng;
          });
      }
      
      // Straty jednotiek
      setUnits(prev => ({
          ...prev,
          spearman: Math.max(0, prev.spearman - Math.floor(damage / 15)),
          archer: Math.max(0, prev.archer - Math.floor(damage / 25))
      }));
    }
    
    // Vygeneruj ďalší raid
    const tc = grid.find(t => t?.type === 'town_center');
    const lvl = tc ? tc.level : 1;
    setNextRaidData(generateRaidData(gameTime + RAID_INTERVAL, grid, lvl));
    setSpyReport(null); // Reset špionáže
  };

  const useSpy = () => {
      const cost = 50;
      if (resources.gold < cost) {
          showMessage("Nedostatok zlata (50z)", "error");
          return;
      }
      setResources(p => ({...p, gold: p.gold - cost}));
      if(soundEnabled) AudioEngine.playSfx('spy');
      
      // Odhalenie
      const targetName = nextRaidData.targetIdx !== -1 && grid[nextRaidData.targetIdx] 
        ? BUILDINGS[grid[nextRaidData.targetIdx].type].name 
        : "Neznámy cieľ";
      
      setSpyReport({
          strength: nextRaidData.strength,
          target: targetName
      });
  };

  const saveGame = () => {
      const state = { resources, unlockedRows, grid, units, researchedTechs, gameTime, raidTimer, nextRaidData };
      localStorage.setItem('pocketEmpireSave', JSON.stringify(state));
      showMessage("Hra uložená", "success");
      setShowSettings(false);
  };

  const loadGame = () => {
      const save = localStorage.getItem('pocketEmpireSave');
      if (save) {
          try {
              const parsed = JSON.parse(save);
              setResources(parsed.resources);
              setUnlockedRows(parsed.unlockedRows);
              setGrid(parsed.grid);
              setUnits(parsed.units);
              setResearchedTechs(parsed.researchedTechs || []);
              setGameTime(parsed.gameTime);
              setRaidTimer(parsed.raidTimer);
              setNextRaidData(parsed.nextRaidData);
              setSpyReport(null);
              showMessage("Hra načítaná", "success");
              setShowSettings(false);
          } catch (e) {
              showMessage("Chyba načítania uloženej hry", "error");
          }
      } else {
          showMessage("Žiadna uložená hra", "error");
      }
  };

  // --- RENDER HELPERS ---

  const renderCost = (cost) => (
    <div className="flex flex-wrap gap-2 text-[10px] mt-1 text-stone-300">
      {cost.wood > 0 && <span className="flex"><Trees size={10} className="text-emerald-400 mr-1"/>{cost.wood}</span>}
      {cost.food > 0 && <span className="flex"><Wheat size={10} className="text-yellow-400 mr-1"/>{cost.food}</span>}
      {cost.stone > 0 && <span className="flex"><Pickaxe size={10} className="text-stone-400 mr-1"/>{cost.stone}</span>}
      {cost.gold > 0 && <span className="flex"><Coins size={10} className="text-amber-400 mr-1"/>{cost.gold}</span>}
    </div>
  );

  const toggleMusic = () => {
      if (soundEnabled) {
          AudioEngine.stopMusic();
          setSoundEnabled(false);
      } else {
          setSoundEnabled(true);
          AudioEngine.playMusic();
      }
  };

  // --- START SCREEN ---
  if (!started) {
      return (
          <div className="h-screen w-full bg-stone-900 flex flex-col items-center justify-center text-white p-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] opacity-20"></div>
              <Castle size={64} className="text-yellow-500 mb-6 drop-shadow-lg" />
              <h1 className="text-4xl font-serif font-bold text-center mb-2 tracking-widest text-yellow-100">VRECKOVÁ RÍŠA</h1>
              <p className="text-stone-400 mb-10 text-sm italic">Age of Spies Update</p>
              
              <button onClick={handleStart} className="flex items-center gap-3 bg-red-800 hover:bg-red-700 text-white px-8 py-4 rounded-lg font-bold text-xl shadow-xl border border-red-600 transition-all transform hover:scale-105">
                  <Play fill="white" /> HRAŤ
              </button>
              
              <div className="mt-8 text-xs text-stone-600">v4.0.0 • Vyžaduje zvuk</div>
          </div>
      )
  }

  // --- MAIN GAME ---
  return (
    <div className="h-screen w-full bg-[#121212] text-stone-100 font-sans flex flex-col overflow-hidden select-none">
      
      {/* TOP BAR */}
      <div className="bg-stone-900 border-b border-stone-800 p-1 shadow-xl z-20 relative">
        {/* Resources */}
        <div className="flex justify-between px-2 py-2 bg-black/30 rounded mb-1 border border-stone-800">
             <div className="flex gap-4 text-xs font-mono font-bold">
                <div className="flex items-center text-emerald-400"><Trees size={12} className="mr-1"/>{resources.wood}</div>
                <div className="flex items-center text-yellow-400"><Wheat size={12} className="mr-1"/>{resources.food}</div>
                <div className="flex items-center text-stone-400"><Pickaxe size={12} className="mr-1"/>{resources.stone}</div>
                <div className="flex items-center text-amber-400"><Coins size={12} className="mr-1"/>{resources.gold}</div>
             </div>
             <button onClick={() => setShowSettings(true)}><Settings size={16} className="text-stone-500 hover:text-white"/></button>
        </div>

        {/* Status */}
        <div className="flex justify-between items-center px-2 text-[10px] text-stone-400 pb-1">
             <div className="flex gap-3">
                <span className="flex items-center" title="Populácia"><Users size={12} className="mr-1"/> {units.villager + units.spearman + units.archer + units.knight*2}/{(() => {
                    let pop = 5;
                    grid.forEach(t => { if(t?.type==='house' && t.upgradeTimer===0) pop += t.level*3; if(t?.type==='town_center') pop += t.level*5; });
                    return pop;
                })()}</span>
                <span className="flex items-center text-red-300"><Sword size={12} className="mr-1"/>{units.spearman + units.archer + units.knight}</span>
             </div>
             <div className="flex gap-3 items-center">
                 <span className={`flex items-center ${raidTimer<15?'text-red-500 font-bold animate-pulse':''}`}>
                     <ShieldAlert size={12} className="mr-1"/>{raidTimer}s
                 </span>
                 <button onClick={toggleMusic}>
                     {soundEnabled ? <Volume2 size={14} className="text-green-500"/> : <VolumeX size={14} className="text-red-500"/>}
                 </button>
             </div>
        </div>
      </div>

      {/* GAME GRID */}
      <div ref={gridRef} className="flex-1 overflow-y-auto bg-[#1a1c19] p-3 relative">
        <div className="max-w-md mx-auto pb-64">
            <div className="grid grid-cols-5 gap-1.5">
                {grid.map((tile, index) => {
                    const row = Math.floor(index / COLS);
                    if (row >= unlockedRows) return <div key={index} className="pt-[100%] bg-black/40 rounded border border-stone-900/50 flex items-center justify-center opacity-30"><Lock size={12}/></div>;
                    const isSelected = selectedTile === index;
                    return (
                        <div key={index} onClick={() => { setSelectedTile(index); if(soundEnabled) AudioEngine.playSfx('click'); }}
                            className={`relative w-full pt-[100%] rounded cursor-pointer border-2 transition-all duration-200 
                            ${isSelected ? 'border-yellow-400 z-10 shadow-[0_0_15px_rgba(250,204,21,0.3)]' : 'border-stone-800 hover:border-stone-600'} 
                            ${tile ? BUILDINGS[tile.type].color : 'bg-stone-800'}`}>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                {tile && (
                                    <>
                                        <div className="text-white scale-75 drop-shadow-md">{BUILDINGS[tile.type].icon}</div>
                                        {tile.upgradeTimer > 0 && (
                                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded">
                                                <div className="text-[10px] font-bold text-yellow-400 animate-pulse flex flex-col items-center">
                                                    <Clock size={12} className="mb-1"/>
                                                    {tile.upgradeTimer}s
                                                </div>
                                            </div>
                                        )}
                                        <div className="absolute top-0.5 right-0.5 text-[8px] bg-black/60 px-1 rounded text-white font-mono border border-white/10">v{tile.level}</div>
                                        {/* HP Bar */}
                                        <div className="absolute bottom-1 w-4/5 h-1 bg-black/50 rounded overflow-hidden">
                                            <div className={`h-full ${tile.hp < tile.maxHp*0.3 ? 'bg-red-500' : 'bg-green-500'}`} style={{width: `${(tile.hp/tile.maxHp)*100}%`}}></div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
      </div>

      {/* BOTTOM PANEL */}
      <div className="absolute bottom-0 left-0 right-0 h-64 bg-stone-900 border-t border-stone-800 shadow-2xl z-30 flex flex-col">
         <div className="max-w-md mx-auto w-full h-full flex flex-col p-3">
             <div className="flex justify-between mb-2 border-b border-stone-800 pb-2">
                 <span className="text-xs font-bold text-stone-500 uppercase tracking-widest">{selectedTile !== null ? 'Detail' : 'Výstavba'}</span>
                 {selectedTile !== null && <button onClick={() => setSelectedTile(null)} className="text-xs text-stone-400 hover:text-white">Zavrieť</button>}
             </div>
             
             <div className="flex-1 overflow-hidden overflow-y-auto">
                 {selectedTile === null ? (
                     /* BUILD MENU */
                     <div className="grid grid-cols-4 gap-2">
                         {Object.entries(BUILDINGS).map(([key, b]) => {
                             if (b.limit && grid.filter(t => t?.type === key).length >= b.limit) return null;
                             const can = resources.wood >= b.cost.wood && resources.food >= b.cost.food && resources.gold >= b.cost.gold && resources.stone >= b.cost.stone;
                             return (
                                 <button key={key} onClick={() => {
                                     if(can) { 
                                         setResources(p => ({wood: p.wood-b.cost.wood, food: p.food-b.cost.food, gold: p.gold-b.cost.gold, stone: p.stone-b.cost.stone}));
                                         setGrid(p => { const n=[...p]; n[selectedTile] = {type: key, level: 1, hp: b.baseHp, maxHp: b.baseHp, upgradeTimer: 0, id: Date.now()}; return n; });
                                     }
                                 }} disabled={!can} className={`flex flex-col items-center p-2 rounded border h-24 relative ${can ? 'bg-stone-800 border-stone-600 hover:bg-stone-700' : 'bg-stone-900 opacity-30 border-stone-800'}`}>
                                     <div className="text-stone-300 mb-1 scale-75">{b.icon}</div>
                                     <div className="text-[9px] font-bold text-center leading-tight mb-1">{b.name}</div>
                                     {renderCost(b.cost)}
                                 </button>
                             );
                         })}
                         {unlockedRows < MAX_ROWS && (
                            <button onClick={() => {
                                const cost = {wood: unlockedRows*300, food: unlockedRows*300, gold: unlockedRows*100, stone: unlockedRows*50};
                                if(resources.wood>=cost.wood && resources.food>=cost.food && resources.gold>=cost.gold && resources.stone>=cost.stone) {
                                    setResources(p => ({wood: p.wood-cost.wood, food: p.food-cost.food, gold: p.gold-cost.gold, stone: p.stone-cost.stone}));
                                    setUnlockedRows(p=>p+1);
                                    if(soundEnabled) AudioEngine.playSfx('fanfare');
                                } else showMessage("Drahé!", "error");
                            }} className="bg-stone-800 border border-stone-600 rounded flex flex-col items-center justify-center p-2 h-24">
                                <Map className="text-purple-400 mb-1"/>
                                <span className="text-[9px] font-bold">Rozšíriť</span>
                                <div className="text-[9px] text-stone-400">{unlockedRows*100}z</div>
                            </button>
                         )}
                     </div>
                 ) : (
                     /* BUILDING DETAIL */
                     (() => {
                         const tile = grid[selectedTile];
                         if (!tile) return <div className="text-center text-stone-500 mt-10">Prázdne pole. Vyber budovu zo zoznamu.</div>;
                         
                         const b = BUILDINGS[tile.type];
                         const upCost = { wood: b.cost.wood*(tile.level+1), food: b.cost.food*(tile.level+1), gold: b.cost.gold*(tile.level+1), stone: b.cost.stone*(tile.level+1) };
                         const upTime = b.time * (tile.level+1);

                         return (
                             <div className="space-y-3">
                                 <div className="flex justify-between items-center bg-stone-800 p-2 rounded border border-stone-700">
                                     <div>
                                         <div className="font-bold flex items-center gap-2">{b.name} <span className="text-xs bg-black px-1 rounded text-stone-400">Lv {tile.level}</span></div>
                                         <div className="text-xs text-stone-400 mt-1">HP: {tile.hp}/{tile.maxHp}</div>
                                     </div>
                                     <div className="flex gap-2">
                                        <button onClick={() => {
                                             if(resources.wood>=upCost.wood && resources.food>=upCost.food && resources.gold>=upCost.gold && resources.stone>=upCost.stone) {
                                                 setResources(p => ({wood: p.wood-upCost.wood, food: p.food-upCost.food, gold: p.gold-upCost.gold, stone: p.stone-upCost.stone}));
                                                 setGrid(p => { const n=[...p]; n[selectedTile].upgradeTimer = upTime; return n; });
                                                 if(soundEnabled) AudioEngine.playSfx('build');
                                             } else showMessage("Nedostatok!", "error");
                                        }} disabled={tile.upgradeTimer > 0} className={`px-3 py-2 rounded flex flex-col items-center border ${tile.upgradeTimer>0 ? 'opacity-30' : 'bg-purple-900 border-purple-700 hover:bg-purple-800'}`}>
                                            <ArrowUpCircle size={16}/>
                                            <span className="text-[9px] font-bold">Vylepšiť ({upTime}s)</span>
                                            {renderCost(upCost)}
                                        </button>
                                        {tile.type !== 'town_center' && (
                                            <button onClick={() => { setGrid(p=>{const n=[...p]; n[selectedTile]=null; return n;}); setSelectedTile(null); }} className="px-3 py-2 bg-red-900/30 border border-red-800 rounded text-red-500"><Trash2 size={16}/></button>
                                        )}
                                     </div>
                                 </div>
                                 
                                 {/* ACTIONS */}
                                 {tile.type === 'barracks' && (
                                     <div className="space-y-1">
                                         {/* SPY BUTTON */}
                                         <div className="bg-stone-800 p-2 rounded border border-stone-700 flex justify-between items-center mb-2">
                                             <div className="flex items-center gap-2">
                                                 <Eye size={18} className="text-cyan-400"/>
                                                 <div>
                                                     <div className="font-bold text-xs">Vyslať Špeha</div>
                                                     <div className="text-[9px] text-stone-400">Odhalí silu a cieľ útoku</div>
                                                 </div>
                                             </div>
                                             <button onClick={useSpy} className="bg-cyan-900 border border-cyan-700 hover:bg-cyan-800 px-3 py-1 rounded text-xs font-bold text-cyan-100">
                                                 50 <Coins size={10} className="inline"/>
                                             </button>
                                         </div>

                                         {Object.entries(UNITS).map(([key, u]) => {
                                             if (key === 'villager') return null;
                                             return (
                                                 <div key={key} className="flex justify-between items-center bg-stone-800 p-2 rounded border border-stone-700">
                                                     <div><span className="font-bold text-xs">{u.name}</span>{renderCost(u.cost)}</div>
                                                     <button onClick={() => {
                                                         if(resources.food>=u.cost.food && resources.wood>=u.cost.wood && resources.gold>=u.cost.gold) {
                                                             setResources(p => ({wood: p.wood-u.cost.wood, food: p.food-u.cost.food, gold: p.gold-u.cost.gold, stone: p.stone-u.cost.stone}));
                                                             setUnits(p => ({...p, [key]: p[key]+1}));
                                                             if(soundEnabled) AudioEngine.playSfx('build');
                                                         } else showMessage("Chýbajú suroviny", "error");
                                                     }} className="bg-red-800 border border-red-600 px-3 py-1 rounded text-xs font-bold">Cvičiť</button>
                                                 </div>
                                             )
                                         })}
                                     </div>
                                 )}
                                 
                                 {/* SPY REPORT POPUP */}
                                 {spyReport && (
                                     <div className="mt-2 bg-[url('https://www.transparenttextures.com/patterns/aged-paper.png')] bg-amber-100 text-stone-900 p-3 rounded shadow-inner font-serif text-sm border-2 border-amber-300">
                                         <div className="font-bold border-b border-stone-400 mb-1 flex items-center gap-2"><Eye size={14}/> Správa od Špeha:</div>
                                         <div>Sila Barbarov: <span className="font-bold text-red-700">{spyReport.strength}</span></div>
                                         <div>Plánovaný cieľ: <span className="font-bold text-red-700">{spyReport.target}</span></div>
                                     </div>
                                 )}
                             </div>
                         );
                     })()
                 )}
             </div>
         </div>
      </div>
      
      {/* SETTINGS MODAL */}
      {showSettings && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
              <div className="bg-stone-900 border border-stone-600 p-6 rounded-lg w-full max-w-sm text-center shadow-2xl">
                  <h2 className="text-xl font-bold mb-6 text-stone-200">Nastavenia</h2>
                  <div className="space-y-3">
                      <button onClick={saveGame} className="w-full py-3 bg-stone-800 hover:bg-stone-700 rounded border border-stone-600 flex items-center justify-center gap-2">
                          <Save size={18}/> Uložiť Hru
                      </button>
                      <button onClick={loadGame} className="w-full py-3 bg-stone-800 hover:bg-stone-700 rounded border border-stone-600 flex items-center justify-center gap-2">
                          <Download size={18}/> Načítať Hru
                      </button>
                      <button onClick={() => setShowSettings(false)} className="w-full py-3 bg-red-900 hover:bg-red-800 rounded mt-4 font-bold">
                          Zavrieť
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* TOAST */}
      {message && <div className={`fixed top-24 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded shadow-xl z-50 font-bold text-sm border-2 ${message.type === 'error' ? 'bg-red-950 text-red-100 border-red-800' : 'bg-emerald-950 text-emerald-100 border-emerald-800'}`}>{message.text}</div>}
      
      {/* GAME OVER */}
      {gameOver && (
          <div className="fixed inset-0 bg-black/90 z-[60] flex flex-col items-center justify-center text-white">
              <Skull size={80} className="text-red-600 mb-4 animate-bounce"/>
              <h1 className="text-4xl text-red-500 font-bold mb-2">PREHRA</h1>
              <p className="text-stone-400 mb-8">Tvoja ríša padla popolom.</p>
              <button onClick={() => window.location.reload()} className="px-8 py-3 bg-stone-700 rounded text-xl font-bold hover:bg-stone-600">Skúsiť znova</button>
          </div>
      )}

    </div>
  );
}
```eof
