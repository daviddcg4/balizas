import { useEffect, useState, useMemo, useCallback } from 'react';
import { fetchBeacons } from './services/api';
import type { Beacon } from './services/api';
import { fetchDgtIncidents, type DgtIncident } from './services/dgtService';
import Map from './components/Map';
import Login from './components/Login';
import { supabase } from './lib/supabase';
import {
  ShieldCheck,
  Map as MapIcon,
  RefreshCw,
  Search,
  Activity,
  Layers,
  Navigation as NavIcon,
  Sun,
  Moon,
  User,
  LogOut
} from 'lucide-react';

function App() {
  const [beacons, setBeacons] = useState<Beacon[]>([]);
  const [dgtIncidents, setDgtIncidents] = useState<DgtIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [destSearch, setDestSearch] = useState('');
  const [destination, setDestination] = useState<[number, number] | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<'map' | 'stats' | 'nav'>('map');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [showLogin, setShowLogin] = useState(false);
  const [user, setUser] = useState<any>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [beaconsData, dgtData] = await Promise.all([
        fetchBeacons(),
        fetchDgtIncidents()
      ]);
      setBeacons(beaconsData);
      setDgtIncidents(dgtData);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Increased from 5 to 10 minutes to reduce load on Android
    const interval = setInterval(loadData, 60000 * 10);

    // Auth Listener
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      clearInterval(interval);
      subscription.unsubscribe();
    };
  }, [loadData]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  }, []);

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const filteredBeacons = useMemo(() => {
    return beacons.filter(b =>
      b.imei.toLowerCase().includes(search.toLowerCase()) ||
      b.road.toLowerCase().includes(search.toLowerCase()) ||
      b.city.toLowerCase().includes(search.toLowerCase())
    );
  }, [beacons, search]);

  const activeCount = useMemo(() => {
    const activeBeacons = beacons.filter(b => b.active).length;
    const detainedVehicles = dgtIncidents.filter(inc => {
      const c = inc.cause.toLowerCase();
      return c.includes('detenido') || c.includes('avería') || c.includes('breakdown') || c.includes('vehicle');
    }).length;
    return activeBeacons + detainedVehicles;
  }, [beacons, dgtIncidents]);

  const handleSearchDest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destSearch) return;
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destSearch)}&limit=1`);
      const data = await resp.json();
      if (data && data.length > 0) {
        setDestination([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
        setActiveTab('map');
      }
    } catch (err) {
      console.error('Geocoding error:', err);
    }
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col md:flex-row font-outfit transition-colors duration-500" style={{ backgroundColor: 'var(--bg-primary)' }}>

      {/* Floating Theme & User Corner (Mobile & PC) */}
      <div className="fixed top-24 right-6 md:top-6 md:right-6 z-[2000] flex flex-col gap-3 pointer-events-auto">
        <button
          onClick={toggleTheme}
          className="glass p-4 rounded-2xl border border-white/10 shadow-2xl hover:scale-105 active:scale-95 transition-all group"
          style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
        >
          {theme === 'dark' ? <Sun size={20} className="group-hover:text-amber-400 transition-colors" /> : <Moon size={20} className="group-hover:text-blue-500 transition-colors" />}
        </button>

        {user ? (
          <button
            onClick={handleLogout}
            className="glass p-4 rounded-2xl border border-red-500/20 shadow-2xl hover:scale-105 active:scale-95 transition-all text-red-400 group"
            style={{ background: 'var(--bg-secondary)' }}
          >
            <LogOut size={20} />
          </button>
        ) : (
          <button
            onClick={() => setShowLogin(true)}
            className="glass p-4 rounded-2xl border border-blue-500/20 shadow-2xl hover:scale-105 active:scale-95 transition-all text-blue-400 group"
            style={{ background: 'var(--bg-secondary)' }}
          >
            <User size={20} />
          </button>
        )}
      </div>

      {/* PC Sidebar */}
      <div className="hidden md:flex z-[1000] w-[340px] glass m-4 rounded-3xl p-6 shadow-2xl flex-col gap-6 relative pointer-events-auto h-[calc(100vh-2rem)] border border-white/5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600 rounded-xl shadow-lg shadow-blue-600/20">
            <ShieldCheck className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight uppercase italic" style={{ color: 'var(--text-primary)' }}>
              V16 <span className="text-blue-500">LIVE</span> TRACKER
            </h1>
            <p className="text-[9px] text-blue-400 font-bold uppercase tracking-[0.15em] leading-tight">Red de Seguridad DGT 3.0</p>
          </div>
        </div>

        {/* Navigator Search */}
        <div className="flex flex-col gap-3">
          <div className="text-[10px] font-black uppercase tracking-widest text-blue-500 pl-1">Establecer Destino</div>
          <form onSubmit={handleSearchDest} className="relative group">
            <input
              type="text"
              placeholder="¿A dónde quieres ir?"
              value={destSearch}
              onChange={(e) => setDestSearch(e.target.value)}
              className="w-full bg-blue-500/5 border border-blue-500/20 group-hover:border-blue-500/40 focus:border-blue-500 rounded-2xl py-3.5 pl-4 pr-10 text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-blue-500/40"
              style={{ color: 'var(--text-primary)' }}
            />
            <button type="submit" className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500">
              <NavIcon size={18} />
            </button>
          </form>
        </div>

        <div className="w-full h-px bg-white/10"></div>

        <div className="flex flex-col gap-2">
          <div className="text-[10px] font-black uppercase tracking-widest text-gray-500 pl-1">Filtrar Balizas</div>
          <div className="relative group">
            <input
              type="text"
              placeholder="Búsqueda por IMEI, Vía..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/5 border border-white/10 group-hover:border-white/20 focus:border-blue-500/50 rounded-2xl py-3 pl-4 pr-10 text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
              style={{ color: 'var(--text-primary)' }}
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
              <Search size={18} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/10 to-transparent border border-white/5 group hover:border-blue-500/30 transition-all">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-gray-400">
                <Activity size={16} className="text-red-500" />
                <span className="text-[10px] font-black uppercase tracking-widest leading-none">Balizas Activas</span>
              </div>
              <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_#ef4444]"></div>
            </div>
            <span className="text-3xl font-black tabular-nums" style={{ color: 'var(--text-primary)' }}>{activeCount}</span>
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-3 text-white">
          <button
            onClick={loadData}
            disabled={loading}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all rounded-2xl font-black text-xs tracking-widest text-white flex items-center justify-center gap-2 disabled:opacity-50 shadow-xl shadow-blue-600/20"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            REFRESCAR RED
          </button>

          <div className="flex items-center justify-between px-2">
            <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest leading-tight">
              Navigator v3.5
            </div>
            <div className="text-[9px] text-gray-500 font-mono">
              SINC: {lastUpdate.toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>

      {/* Main Map Area */}
      <div className="flex-1 w-full h-full relative">
        {/* Mobile Mini Stats Overlay */}
        <div className="absolute top-4 left-4 right-4 z-[500] md:hidden">
          <div className="glass px-4 py-3 rounded-2xl flex items-center justify-between border border-white/10 backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-600 rounded-lg">
                <ShieldCheck className="text-white" size={16} />
              </div>
              <span className="text-[10px] font-black italic uppercase tracking-tighter" style={{ color: 'var(--text-primary)' }}>V16 LIVE TRACKER</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-[10px] text-red-500 font-bold">
                <Activity size={10} /> {activeCount}
              </span>
              <button onClick={loadData} className="text-gray-500">
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
        </div>

        <Map
          beacons={filteredBeacons}
          dgtIncidents={dgtIncidents}
          destination={destination}
          theme={theme}
          isLoggedIn={!!user}
          onRequestLogin={() => setShowLogin(true)}
        />

        {/* Mobile Nav Search */}
        <div className="absolute bottom-[80px] left-4 right-4 md:hidden pointer-events-auto z-[1000]">
          <form onSubmit={handleSearchDest} className="relative">
            <input
              type="text"
              placeholder="¿A dónde quieres ir?"
              value={destSearch}
              onChange={(e) => setDestSearch(e.target.value)}
              className="w-full glass-deep border border-blue-500/30 rounded-2xl py-4 pl-4 pr-12 text-sm shadow-2xl focus:outline-none focus:border-blue-500"
              style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
            />
            <button type="submit" className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500">
              <NavIcon size={22} />
            </button>
          </form>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden glass w-full py-3 px-8 flex justify-between items-center z-[1000] border-t border-white/5 pointer-events-auto">
        <button onClick={() => setActiveTab('map')} className={`flex flex-col items-center gap-1 ${activeTab === 'map' ? 'text-blue-500' : 'text-gray-500'}`}>
          <MapIcon size={20} />
          <span className="text-[9px] font-bold uppercase tracking-widest">Mapa</span>
        </button>
        <button onClick={loadData} className="flex flex-col items-center gap-1 text-gray-500">
          <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          <span className="text-[9px] font-bold uppercase tracking-widest">Sinc</span>
        </button>
        <button onClick={() => setActiveTab('stats')} className={`flex flex-col items-center gap-1 ${activeTab === 'stats' ? 'text-blue-500' : 'text-gray-500'}`}>
          <Layers size={20} />
          <span className="text-[9px] font-bold uppercase tracking-widest">Info</span>
        </button>
      </div>

      {showLogin && (
        <Login onClose={() => setShowLogin(false)} onSuccess={() => setShowLogin(false)} />
      )}

      {/* Global Background UI Elements */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full"></div>
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-red-600/5 blur-[120px] rounded-full"></div>
      </div>
    </div>
  );
}

export default App;
