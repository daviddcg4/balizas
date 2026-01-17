<<<<<<< HEAD
import { useState } from 'react';
import { AppDataProvider } from './contexts/AppDataContext';
import { AuthProvider } from './contexts/AuthContext';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { AndroidAutoProvider } from './contexts/AndroidAutoContext';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import MainLayout from './layouts/MainLayout';
import MapContainer from './features/map/MapContainer';
=======
import { useEffect, useState, useMemo, useCallback } from 'react';
import { fetchBeacons } from './services/api';
import type { Beacon } from './services/api';
import { fetchDgtIncidents, type DgtIncident } from './services/dgtService';
import Map from './components/Map';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import { supabase } from './lib/supabase';
import { useAndroidAuto } from './components/AndroidAutoProvider';
import {
  ShieldCheck,
  RefreshCw,
  Search,
  Activity,
  Navigation as NavIcon,
  Menu,
  Check,
  Minus,
  Plus,
  SlidersHorizontal,
  X
} from 'lucide-react';
>>>>>>> b33c3bfb0ad1badc4ae277cbe12aa4b5f8a77511

const AppContent = () => {
  const [isSettingRadius, setIsSettingRadius] = useState(false);
<<<<<<< HEAD
  const { destination } = useNavigation();
=======
  const [routePrefs, setRoutePrefs] = useState({ tolls: false, highways: false, unpaved: false, ferries: false });
  const [showRouteSettings, setShowRouteSettings] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load Prefs
  useEffect(() => {
    const savedPrefs = localStorage.getItem('routePrefs');
    if (savedPrefs) {
      try { setRoutePrefs(JSON.parse(savedPrefs)); } catch (e) { }
    }
  }, []);

  // Save Prefs
  useEffect(() => {
    localStorage.setItem('routePrefs', JSON.stringify(routePrefs));
  }, [routePrefs]);

  // Android Auto detection
  const { isAndroidAuto } = useAndroidAuto();

  // Load Settings
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark';
    const savedRadius = localStorage.getItem('radius');
    const savedMapType = localStorage.getItem('mapType');
    const savedFilters = localStorage.getItem('activeFilters');

    if (savedTheme) setTheme(savedTheme);
    if (savedRadius) setRadius(parseInt(savedRadius));
    if (savedMapType) setMapType(savedMapType);
    if (savedFilters) setActiveFilters(JSON.parse(savedFilters));
  }, []);

  // Save Settings
  useEffect(() => {
    localStorage.setItem('theme', theme);
    localStorage.setItem('radius', radius.toString());
    localStorage.setItem('mapType', mapType);
    localStorage.setItem('activeFilters', JSON.stringify(activeFilters));
  }, [theme, radius, mapType, activeFilters]);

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
    setTheme(prev => {
      const newTheme = prev === 'light' ? 'dark' : 'light';
      // Auto-switch map type only if it matches standard themes
      setMapType(current => (current === 'light' || current === 'dark') ? newTheme : current);
      return newTheme;
    });
  }, []);

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
    setShowSidebar(false);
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

  // Suggestions Logic
  useEffect(() => {
    if (!destSearch || destSearch.length < 3) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const resp = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(destSearch)}&limit=5&lang=es`);
        const data = await resp.json();
        setSuggestions(data.features || []);
        setShowSuggestions(true);
      } catch (e) {
        console.error('Suggestions error:', e);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [destSearch]);

  const handleSelectSuggestion = (s: any) => {
    const [lon, lat] = s.geometry.coordinates;
    const name = s.properties.name + (s.properties.city ? `, ${s.properties.city}` : '');
    setDestination([lat, lon]);
    setDestSearch(name);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const handleSearchDest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destSearch) return;
    if (suggestions.length > 0) {
      handleSelectSuggestion(suggestions[0]);
      return;
    }
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destSearch)}&limit=1`);
      const data = await resp.json();
      if (data && data.length > 0) {
        setDestination([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
      }
    } catch (err) {
      console.error('Geocoding error:', err);
    }
    setShowSuggestions(false);
  };
>>>>>>> b33c3bfb0ad1badc4ae277cbe12aa4b5f8a77511

  const SuggestionsUI = () => (
    (showSuggestions && suggestions.length > 0) ? (
      <div className={`absolute left-0 right-0 z-[5000] mt-2 glass rounded-2xl border border-white/10 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 pointer-events-auto`}
        style={{ background: theme === 'dark' ? 'rgba(20, 20, 20, 0.94)' : 'rgba(255, 255, 255, 0.94)' }}>
        {suggestions.map((s, i) => (
          <button
            key={i}
            onClick={() => handleSelectSuggestion(s)}
            className={`w-full text-left ${isAndroidAuto ? 'px-6 py-5' : 'px-4 py-3'} hover:bg-white/10 transition-colors border-b border-white/5 last:border-0 flex flex-col`}
          >
            <span className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font-bold`} style={{ color: theme === 'dark' ? '#fff' : '#000' }}>
              {s.properties.name}
            </span>
            <span className={`${isAndroidAuto ? 'text-sm' : 'text-[10px]'} opacity-50 truncate`}>
              {[s.properties.city, s.properties.state, s.properties.country].filter(Boolean).join(', ')}
            </span>
          </button>
        ))}
      </div>
    ) : null
  );

  return (
<<<<<<< HEAD
    <MainLayout onStartSetRadius={() => setIsSettingRadius(true)}>
      <MapContainer
        destination={destination}
        isSettingRadius={isSettingRadius}
        onCloseRadius={() => setIsSettingRadius(false)}
=======
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col md:flex-row font-outfit transition-colors duration-500" style={{ backgroundColor: 'var(--bg-primary)' }}>

      {/* Sidebar */}
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        user={user}
        onLogin={() => { setShowLogin(true); setShowSidebar(false); }}
        onLogout={handleLogout}
        radius={radius}
        onStartSetRadius={() => { setIsSettingRadius(true); setShowSidebar(false); }}
        isAndroidAuto={isAndroidAuto}
>>>>>>> b33c3bfb0ad1badc4ae277cbe12aa4b5f8a77511
      />
    </MainLayout>
  );
};

<<<<<<< HEAD
function App() {
  return (
    <AppDataProvider>
      <AuthProvider>
        <PreferencesProvider>
          <AndroidAutoProvider>
            <NavigationProvider>
              <AppContent />
            </NavigationProvider>
          </AndroidAutoProvider>
        </PreferencesProvider>
      </AuthProvider>
    </AppDataProvider>
=======
      {/* Hamburger Menu Button - Fixed Position Top Left */}
      <button
        onClick={() => setShowSidebar(true)}
        className={`fixed ${isAndroidAuto ? 'top-10 left-8 w-20 h-20 rounded-2xl' : 'top-12 left-6 p-3 rounded-full'} z-[3000] glass flex items-center justify-center border border-white/10 active:scale-90 transition-all shadow-2xl pointer-events-auto`}
        style={{ background: theme === 'dark' ? 'rgba(30, 30, 30, 0.4)' : 'rgba(255, 255, 255, 0.4)' }}
      >
        <Menu size={isAndroidAuto ? 32 : 20} className={theme === 'dark' ? 'text-white' : 'text-black'} />
      </button>

      {/* PC Sidebar - Hidden in Android Auto mode */}
      {!isAndroidAuto && (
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

          {/* Navigator Search - Enhanced with better UX */}
          <div className="flex flex-col gap-3">
            <div className="text-[10px] font-black uppercase tracking-widest text-blue-500 pl-1">Establecer Destino</div>
            <form onSubmit={handleSearchDest} className="relative group">
              <input
                type="text"
                placeholder="¿A dónde quieres ir?"
                value={destSearch}
                onChange={(e) => setDestSearch(e.target.value)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                onFocus={() => destSearch.length >= 3 && setShowSuggestions(true)}
                className="w-full bg-blue-500/5 border border-blue-500/20 group-hover:border-blue-500/40 focus:border-blue-500 rounded-2xl py-3.5 pl-4 pr-10 text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-blue-500/40"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                type="submit"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500 hover:bg-blue-500/10 p-1 rounded-lg transition-all"
                title="Buscar destino"
              >
                <NavIcon size={18} />
              </button>
              <SuggestionsUI />
            </form>
            {destination && (
              <div className="flex items-center gap-2 p-2 bg-green-500/10 border border-green-500/20 rounded-lg">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] text-green-400 font-medium">Destino establecido</span>
                <button
                  onClick={() => setDestination(null)}
                  className="ml-auto text-red-400 hover:text-red-300 transition-colors"
                  title="Cancelar destino"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="w-full h-px bg-white/10"></div>

          {/* Enhanced Beacon Search with better visual feedback */}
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
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-400 transition-colors"
                  title="Limpiar búsqueda"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            {search && (
              <div className="text-[9px] text-blue-400 font-medium px-2">
                {filteredBeacons.length} balizas encontradas
              </div>
            )}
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
      )}

      {/* Mobile Nav Search - Moved to Top next to Toggle */}
      <div className={`absolute ${isAndroidAuto ? 'top-10 left-32 h-20' : 'top-12 left-24'} right-6 md:hidden pointer-events-auto z-[2000] flex gap-3`}>
        {/* Search Input */}
        <div className={`relative flex-1 ${isAndroidAuto ? 'h-full' : ''}`}>
          <form onSubmit={handleSearchDest} className={isAndroidAuto ? 'h-full' : ''}>
            <input
              type="text"
              placeholder="¿A dónde quieres ir?"
              value={destSearch}
              onChange={(e) => setDestSearch(e.target.value)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              onFocus={() => destSearch.length >= 3 && setShowSuggestions(true)}
              className={`w-full ${isAndroidAuto ? 'h-full text-lg pl-6 pr-12 rounded-[2rem]' : 'h-11 text-sm pl-4 pr-10 rounded-full'} bg-black/20 border border-white/10 shadow-xl focus:outline-none focus:bg-black/40 backdrop-blur-xl transition-all placeholder:text-white/50 text-white`}
            />
            <button type="submit" className={`absolute ${isAndroidAuto ? 'right-5' : 'right-3'} top-1/2 -translate-y-1/2 text-white/70`}>
              <NavIcon size={isAndroidAuto ? 24 : 16} />
            </button>
            <div className="absolute top-full left-0 right-0">
              <SuggestionsUI />
            </div>
          </form>
        </div>

        {/* Mini Status Pill (Active Incidents) */}
        <div className={`${isAndroidAuto ? 'h-20 px-6 rounded-[2rem] gap-4' : 'h-11 px-3 rounded-full gap-2'} bg-black/20 border border-white/10 flex items-center justify-center backdrop-blur-xl shadow-xl`}>
          <div className={`${isAndroidAuto ? 'w-4 h-4' : 'w-2 h-2'} rounded-full ${activeCount > 0 ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`}></div>
          <span className={`${isAndroidAuto ? 'text-xl' : 'text-xs'} font-bold text-white tabular-nums`}>{activeCount}</span>
          <button onClick={loadData} className="ml-1 text-white/70 active:rotate-180 transition-all">
            <RefreshCw size={isAndroidAuto ? 22 : 14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Main Map Area */}
      <div className="flex-1 w-full h-full relative">

        <Map
          beacons={filteredBeacons}
          dgtIncidents={dgtIncidents}
          destination={destination}
          theme={theme}
          radius={radius}
          mapType={mapType}
          setMapType={setMapType}
          activeFilters={activeFilters}
          setActiveFilters={setActiveFilters}
          isSettingRadius={isSettingRadius}
          routePrefs={routePrefs}
          onOpenSettings={() => setShowRouteSettings(true)}
          isAndroidAuto={isAndroidAuto}
        />

        {isSettingRadius && (
          <div className={`fixed ${isAndroidAuto ? 'bottom-10 left-10 right-10' : 'bottom-6 left-6 right-6'} z-[3000]`}>
            <div className={`glass ${isAndroidAuto ? 'p-8 rounded-[3rem] gap-6' : 'p-5 rounded-[2rem] gap-4'} border border-white/10 backdrop-blur-2xl animate-in slide-in-from-bottom-20 flex flex-col shadow-2xl relative overflow-hidden`} style={{ background: theme === 'dark' ? 'rgba(15, 15, 15, 0.8)' : 'rgba(255, 255, 255, 0.8)' }}>
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500/0 via-blue-500/50 to-blue-500/0"></div>

              <div className="flex items-center justify-between px-2 pt-2">
                <div className="flex items-center gap-2">
                  <div className={`${isAndroidAuto ? 'p-3' : 'p-1.5'} bg-blue-500/10 rounded-lg`}><Activity size={isAndroidAuto ? 24 : 16} className="text-blue-500" /></div>
                  <span className={`${isAndroidAuto ? 'text-lg' : 'text-xs'} font-black uppercase tracking-widest text-blue-500/80`}>Radio de Alerta</span>
                </div>
                <span className={`${isAndroidAuto ? 'text-4xl' : 'text-2xl'} font-black tabular-nums tracking-tighter`} style={{ color: theme === 'dark' ? '#fff' : '#000' }}>{radius}<span className={`${isAndroidAuto ? 'text-xl' : 'text-sm'} font-bold text-gray-400 ml-1`}>km</span></span>
              </div>

              <div className="flex items-center gap-4 py-1">
                <button onClick={() => setRadius(r => Math.max(10, r - 10))} className={`${isAndroidAuto ? 'w-16 h-16' : 'w-10 h-10'} rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/5 active:scale-90 transition-all text-gray-400 hover:text-white`}><Minus size={isAndroidAuto ? 28 : 20} /></button>
                <input type="range" min="10" max="500" step="10" value={radius} onChange={e => setRadius(parseInt(e.target.value))} className="flex-1 h-2 bg-gray-700/30 rounded-full appearance-none cursor-pointer accent-blue-500" />
                <button onClick={() => setRadius(r => Math.min(500, r + 10))} className={`${isAndroidAuto ? 'w-16 h-16' : 'w-10 h-10'} rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/5 active:scale-90 transition-all text-gray-400 hover:text-white`}><Plus size={isAndroidAuto ? 28 : 20} /></button>
              </div>

              <button onClick={() => setIsSettingRadius(false)} className={`w-full ${isAndroidAuto ? 'py-6 text-lg' : 'py-4 text-xs'} bg-blue-600 hover:bg-blue-500 rounded-xl font-black text-white uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 active:scale-[0.98]`}>
                <Check size={isAndroidAuto ? 24 : 18} /> Confirmar Ámbito
              </button>
            </div>
          </div>
        )}

        {showRouteSettings && (
          <div className="fixed inset-0 z-[4000] flex items-end sm:items-center justify-center pointer-events-none">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto" onClick={() => setShowRouteSettings(false)} />
            <div className={`w-full ${isAndroidAuto ? 'sm:w-[500px] p-8 rounded-[3rem]' : 'sm:w-[400px] p-6 rounded-[2rem]'} m-4 glass border border-white/10 shadow-2xl animate-in slide-in-from-bottom-20 pointer-events-auto relative`} style={{ background: theme === 'dark' ? '#121212' : '#ffffff' }}>
              <div className={`flex items-center justify-between ${isAndroidAuto ? 'mb-8' : 'mb-6'}`}>
                <div className="flex items-center gap-3">
                  <div className={`${isAndroidAuto ? 'p-3' : 'p-2'} bg-blue-500/10 rounded-xl`}><SlidersHorizontal size={isAndroidAuto ? 28 : 20} className="text-blue-500" /></div>
                  <span className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font-black uppercase tracking-widest`} style={{ color: theme === 'dark' ? '#fff' : '#000' }}>Preferencias</span>
                </div>
                <button onClick={() => setShowRouteSettings(false)} className={`${isAndroidAuto ? 'p-4' : 'p-2'} rounded-full hover:bg-gray-500/10`}><X size={isAndroidAuto ? 28 : 20} className="text-gray-400" /></button>
              </div>

              <div className={`flex flex-col ${isAndroidAuto ? 'gap-4' : 'gap-2'}`}>
                {[
                  { id: 'tolls', label: 'Evitar Peajes' },
                  { id: 'highways', label: 'Evitar Autopistas' },
                  { id: 'ferries', label: 'Evitar Ferries' },
                  { id: 'unpaved', label: 'Evitar Sin Pavimentar' }
                ].map(pref => (
                  <button
                    key={pref.id}
                    onClick={() => setRoutePrefs(prev => ({ ...prev, [pref.id]: !prev[pref.id as keyof typeof routePrefs] }))}
                    className={`flex items-center justify-between ${isAndroidAuto ? 'p-6' : 'p-4'} rounded-2xl transition-all border ${routePrefs[pref.id as keyof typeof routePrefs] ? 'bg-blue-500/20 border-blue-500/30' : 'bg-gray-500/5 border-transparent hover:bg-gray-500/10'}`}
                  >
                    <span className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font-bold`} style={{ color: theme === 'dark' ? '#e5e7eb' : '#374151' }}>{pref.label}</span>
                    <div className={`${isAndroidAuto ? 'w-14 h-8' : 'w-10 h-5'} rounded-full transition-all relative ${routePrefs[pref.id as keyof typeof routePrefs] ? 'bg-blue-500' : 'bg-gray-600'}`}>
                      <div className={`absolute top-1 ${isAndroidAuto ? 'w-6 h-6' : 'w-3 h-3'} bg-white rounded-full transition-all ${routePrefs[pref.id as keyof typeof routePrefs] ? (isAndroidAuto ? 'left-7' : 'left-6') : 'left-1'}`} />
                    </div>
                  </button>
                ))}
                <div className={`mt-8 pt-6 border-t border-white/10 ${isAndroidAuto ? 'text-sm' : 'text-[10px]'} text-gray-500 font-bold uppercase tracking-widest text-center`}>
                  Configuración de Ruta
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {
        showLogin && (
          <Login onClose={() => setShowLogin(false)} onSuccess={() => setShowLogin(false)} />
        )
      }

      {/* Global Background UI Elements */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full"></div>
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-red-600/5 blur-[120px] rounded-full"></div>
      </div>
    </div >
>>>>>>> b33c3bfb0ad1badc4ae277cbe12aa4b5f8a77511
  );
}

export default App;
