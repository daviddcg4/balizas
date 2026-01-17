import React, { useMemo } from 'react';
import Map from './Map';
import { useAppData } from '../../contexts/AppDataContext';
import { usePreferences } from '../../contexts/PreferencesContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { useAndroidAuto } from '../../contexts/AndroidAutoContext';
import { Minus, Plus, Check, Activity, SlidersHorizontal, X } from 'lucide-react';

interface MapContainerProps {
    destination: [number, number] | null;
    isSettingRadius: boolean;
    onCloseRadius: () => void;
}

const MapContainer: React.FC<MapContainerProps> = ({ destination, isSettingRadius, onCloseRadius }) => {
    const { beacons, dgtIncidents } = useAppData();
    const {
        theme, radius, setRadius, mapType, setMapType,
        activeFilters, setActiveFilters,
        routePrefs, setRoutePrefs,
        showRouteSettings, setShowRouteSettings
    } = usePreferences();
    const { search } = useNavigation();
    const { isAndroidAuto } = useAndroidAuto();

    const filteredBeacons = useMemo(() => {
        return beacons.filter(b =>
            b.imei.toLowerCase().includes(search.toLowerCase()) ||
            b.road.toLowerCase().includes(search.toLowerCase()) ||
            b.city.toLowerCase().includes(search.toLowerCase())
        );
    }, [beacons, search]);

    return (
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
                isAndroidAuto={isAndroidAuto}
                onOpenSettings={() => setShowRouteSettings(true)}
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

                        <button onClick={onCloseRadius} className={`w-full ${isAndroidAuto ? 'py-6 text-lg' : 'py-4 text-xs'} bg-blue-600 hover:bg-blue-500 rounded-xl font-black text-white uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 active:scale-[0.98]`}>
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
    );
};

export default MapContainer;
