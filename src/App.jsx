import { useState, useEffect, useRef } from 'react';
import { INITIAL_STATE, calculateMaxEnergy, RANKS } from './logic/engine';
import { parseCommand } from './logic/parser';

function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem('aetherian_character');
      return saved ? JSON.parse(saved) : INITIAL_STATE;
    } catch (e) {
      console.error("Failed to load state", e);
      return INITIAL_STATE;
    }
  });

  const [input, setInput] = useState('');
  const [logs, setLogs] = useState([{ type: 'system', message: 'Welcome to Aetherian Calculator. Type commands to begin.' }]);
  const scrollRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('aetherian_character', JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const result = parseCommand(state, input);

    if (result.error) {
      setLogs(prev => [...prev, { type: 'error', message: `> ${input}\nError: ${result.error}` }]);
    } else {
      let logMsg = `> ${input}\n${result.message}`;
      if (result.damage) logMsg += ` | Damage: ${result.damage}`;
      setLogs(prev => [...prev, { type: 'success', message: logMsg }]);
      if (result.state) {
        setState(result.state);
      }
    }
    setInput('');
  };

  const maxEnergy = calculateMaxEnergy(state);
  const energyPercent = (state.currentEnergy / maxEnergy) * 100;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-zinc-950 text-zinc-300">
      {/* Left side: Terminal */}
      <div className="flex flex-col w-1/2 border-r border-zinc-800 bg-black p-4">
        <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-2 mb-4 scrollbar-hide font-mono text-sm">
          {logs.map((log, i) => (
            <div key={i} className={`whitespace-pre-wrap ${
              log.type === 'error' ? 'text-red-400' :
              log.type === 'success' ? 'text-emerald-400' : 'text-blue-400'
            }`}>
              {log.message}
            </div>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="relative">
          <span className="absolute left-2 top-1.5 text-emerald-500 font-bold">{'>'}</span>
          <input
            autoFocus
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded px-8 py-1.5 focus:outline-none focus:border-emerald-500 text-emerald-400"
            placeholder="Type a command... (e.g., cast fire 1)"
          />
        </form>
      </div>

      {/* Right side: UI */}
      <div className="w-1/2 overflow-y-auto p-8 space-y-8 bg-zinc-950">
        <header className="border-b border-zinc-800 pb-4">
          <h1 className="text-3xl font-bold text-white tracking-tighter uppercase">{state.name}</h1>
          <p className="text-emerald-500 font-bold uppercase tracking-widest text-sm">{RANKS[state.rankIndex]}</p>
        </header>

        {/* Energy Bar */}
        <section className="space-y-2">
          <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-zinc-500">
            <span>Energy Pool</span>
            <span>{state.currentEnergy} / {maxEnergy}</span>
          </div>
          <div className="h-4 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-500"
              style={{ width: `${energyPercent}%` }}
            />
          </div>
        </section>

        <div className="grid grid-cols-2 gap-8">
          {/* Physical Stats */}
          <section className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500 border-b border-zinc-800 pb-2">Physical</h2>
            <div className="space-y-3">
              {Object.entries(state.stats).map(([key, val]) => (
                <div key={key} className="flex justify-between items-end">
                  <span className="text-sm uppercase tracking-wider text-zinc-400">{key}</span>
                  <div className="flex-1 mx-4 border-b border-zinc-800 border-dotted mb-1"></div>
                  <span className="text-xl font-bold text-white">{val}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Weapon Skills */}
          <section className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500 border-b border-zinc-800 pb-2">Weapons</h2>
            <div className="space-y-3">
              {Object.entries(state.weaponSkills).map(([key, val]) => (
                <div key={key} className="flex justify-between items-end">
                  <span className="text-sm uppercase tracking-wider text-zinc-400">{key}</span>
                  <div className="flex-1 mx-4 border-b border-zinc-800 border-dotted mb-1"></div>
                  <span className="text-xl font-bold text-white">{val}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Magic Levels */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500 border-b border-zinc-800 pb-2">Magic Mastery</h2>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            {Object.entries(state.magic).map(([key, val]) => {
              let max = 20;
              if (['gas', 'energy', 'environmental'].includes(key)) max = 40;
              if (key === 'resplendent') max = 100;

              return (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
                    <span>{key}</span>
                    <span>{val} / {max}</span>
                  </div>
                  <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white opacity-40 transition-all duration-300"
                      style={{ width: `${Math.min(100, (val / max) * 100)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Inventory */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500 border-b border-zinc-800 pb-2">Inventory</h2>
          <div className="grid grid-cols-1 gap-2">
            {state.inventory.length === 0 && <p className="text-zinc-600 italic text-sm">Empty inventory</p>}
            {state.inventory.map((item, i) => (
              <div key={i} className="flex justify-between items-center bg-zinc-900/50 p-3 rounded border border-zinc-800/50 hover:bg-zinc-900 transition-colors">
                <div className="flex flex-col">
                    <span className="text-sm text-white font-bold capitalize">{item.name}</span>
                    {item.properties && Object.keys(item.properties).length > 0 && (
                        <div className="flex gap-2 mt-1">
                            {Object.entries(item.properties).map(([k, v]) => (
                                <span key={k} className="text-[9px] px-1.5 py-0.5 bg-zinc-800 text-zinc-400 rounded uppercase font-bold tracking-tighter">
                                    {k} +{v}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-emerald-500 text-xs font-bold font-mono">x{item.quantity}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
