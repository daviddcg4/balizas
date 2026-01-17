import React, { useMemo } from 'react';
import Map from './Map';
import { useAppData } from '../../contexts/AppDataContext';
import { usePreferences } from '../../contexts/PreferencesContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { Minus, Plus, Check, Activity } from 'lucide-react';

interface MapContainerProps {
    destination: [number, number] | null;
    // If we want to control setting radius from outside (e.g. sidebar), we can accept props or context
    isSettingRadius: boolean;
    onCloseRadius: () => void;
}

const MapContainer: React.FC<MapContainerProps> = ({ destination, isSettingRadius, onCloseRadius }) => {
    const { beacons, dgtIncidents } = useAppData();
    const { theme, radius, setRadius, mapType, setMapType, activeFilters, setActiveFilters } = usePreferences();
    const { search } = useNavigation(); // Destructured search from useNavigation

    // Filter beacons based on search string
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
                beacons={filteredBeacons} // Changed to filteredBeacons
                dgtIncidents={dgtIncidents}
                destination={destination}
                theme={theme}
                radius={radius}
                mapType={mapType}
                setMapType={setMapType}
                activeFilters={activeFilters}
                setActiveFilters={setActiveFilters}
                isSettingRadius={isSettingRadius}
            />

            {isSettingRadius && (
                <div className="fixed bottom-6 left-6 right-6 z-[3000]">
                    <div className="glass p-5 rounded-[2rem] border border-white/10 backdrop-blur-2xl animate-in slide-in-from-bottom-20 flex flex-col gap-4 shadow-2xl relative overflow-hidden" style={{ background: theme === 'dark' ? 'rgba(15, 15, 15, 0.8)' : 'rgba(255, 255, 255, 0.8)' }}>
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500/0 via-blue-500/50 to-blue-500/0"></div>

                        <div className="flex items-center justify-between px-2 pt-2">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-blue-500/10 rounded-lg"><Activity size={16} className="text-blue-500" /></div>
                                <span className="text-xs font-black uppercase tracking-widest text-blue-500/80">Radio de Alerta</span>
                            </div>
                            <span className="text-2xl font-black tabular-nums tracking-tighter" style={{ color: theme === 'dark' ? '#fff' : '#000' }}>{radius}<span className="text-sm font-bold text-gray-400 ml-1">km</span></span>
                        </div>

                        <div className="flex items-center gap-4 py-1">
                            <button onClick={() => setRadius(r => Math.max(10, r - 10))} className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/5 active:scale-90 transition-all text-gray-400 hover:text-white"><Minus size={20} /></button>
                            <input type="range" min="10" max="500" step="10" value={radius} onChange={e => setRadius(parseInt(e.target.value))} className="flex-1 h-2 bg-gray-700/30 rounded-full appearance-none cursor-pointer accent-blue-500" />
                            <button onClick={() => setRadius(r => Math.min(500, r + 10))} className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/5 active:scale-90 transition-all text-gray-400 hover:text-white"><Plus size={20} /></button>
                        </div>

                        <button onClick={onCloseRadius} className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-black text-xs text-white uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 active:scale-[0.98]">
                            <Check size={18} /> Confirmar Ámbito
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MapContainer;
