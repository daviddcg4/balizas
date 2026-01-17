import { useState, type ReactNode, useMemo } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Login from '../components/Login';
import { Menu, ShieldCheck, Search, Activity, RefreshCw, Navigation as NavIcon } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/AppDataContext';
import { useAndroidAuto } from '../contexts/AndroidAutoContext';
import { useNavigation } from '../contexts/NavigationContext';

interface MainLayoutProps {
    children: ReactNode;
    onStartSetRadius: () => void;
}

const MainLayout = ({ children, onStartSetRadius }: MainLayoutProps) => {
    const [showSidebar, setShowSidebar] = useState(false);
    const { theme, toggleTheme, radius } = usePreferences();
    const { user, showLogin, setShowLogin, handleLogout } = useAuth();
    const { loading, lastUpdate, refreshData, beacons, dgtIncidents } = useAppData();
    const { isAndroidAuto } = useAndroidAuto();
    const { search, setSearch, destSearch, setDestSearch, handleSearchDest } = useNavigation();

    // Active count logic moved from App.tsx
    const activeCount = useMemo(() => {
        const activeBeacons = beacons.filter(b => b.active).length;
        const detainedVehicles = dgtIncidents.filter(inc => {
            const c = inc.cause.toLowerCase();
            return c.includes('detenido') || c.includes('avería') || c.includes('breakdown') || c.includes('vehicle');
        }).length;
        return activeBeacons + detainedVehicles;
    }, [beacons, dgtIncidents]);

    return (
        <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col md:flex-row font-outfit transition-colors duration-500" style={{ backgroundColor: 'var(--bg-primary)' }}>

            {/* Sidebar */}
            <Sidebar
                isOpen={showSidebar}
                onClose={() => setShowSidebar(false)}
                theme={theme}
                onToggleTheme={toggleTheme}
                user={user}
                onLogin={() => { setShowLogin(true); setShowSidebar(false); }}
                onLogout={async () => { await handleLogout(); setShowSidebar(false); }}
                radius={radius}
                onStartSetRadius={() => { onStartSetRadius(); setShowSidebar(false); }}
            />

            {/* Hamburger Menu Button */}
            <button
                onClick={() => setShowSidebar(true)}
                className="fixed top-12 left-6 z-[2000] p-3 rounded-full border border-white/10 shadow-lg hover:scale-105 transition-all backdrop-blur-xl bg-black/20 text-white"
            >
                <Menu size={20} />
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
                            onClick={refreshData}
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

            {/* Mobile Nav Search */}
            <div className="absolute top-12 left-24 right-6 md:hidden pointer-events-auto z-[2000] flex gap-2">
                <div className="relative flex-1">
                    <form onSubmit={handleSearchDest}>
                        <input
                            type="text"
                            placeholder="¿A dónde quieres ir?"
                            value={destSearch}
                            onChange={(e) => setDestSearch(e.target.value)}
                            className="w-full h-11 bg-black/20 border border-white/10 rounded-full pl-4 pr-10 text-sm shadow-xl focus:outline-none focus:bg-black/40 backdrop-blur-xl transition-all placeholder:text-white/50 text-white"
                        />
                        <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70">
                            <NavIcon size={16} />
                        </button>
                    </form>
                </div>

                <div className="h-11 px-3 bg-black/20 border border-white/10 rounded-full flex items-center justify-center gap-2 backdrop-blur-xl shadow-xl">
                    <div className={`w-2 h-2 rounded-full ${activeCount > 0 ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`}></div>
                    <span className="text-xs font-bold text-white tabular-nums">{activeCount}</span>
                    <button onClick={refreshData} className="ml-1 text-white/70 active:rotate-180 transition-all">
                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            {children}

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
};

export default MainLayout;
