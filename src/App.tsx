import { useEffect, useState } from 'react';
import { fetchBeacons } from './services/api';
import type { Beacon } from './services/api';
import Map from './components/Map';
import { Info, Activity, ShieldCheck, Map as MapIcon, RefreshCw } from 'lucide-react';

function App() {
  const [beacons, setBeacons] = useState<Beacon[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const loadData = async () => {
    setLoading(true);
    const data = await fetchBeacons();
    setBeacons(data);
    setLoading(false);
    setLastUpdate(new Date());
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 60000 * 5); // Refresh every 5 mins
    return () => clearInterval(interval);
  }, []);

  const activeCount = beacons.filter(b => b.active).length;

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col md:flex-row">
      {/* Sidebar / Info Panel */}
      <div className="z-[1000] w-full md:w-80 glass m-4 rounded-2xl p-6 shadow-2xl flex flex-col gap-6 absolute md:relative pointer-events-auto max-h-[40vh] md:max-h-[calc(100vh-2rem)] overflow-y-auto">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <ShieldCheck className="text-white" size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">V16 Tracker <span className="text-blue-500">Pro</span></h1>
        </div>

        <div className="flex flex-col gap-4">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3 text-gray-400">
              <Activity size={18} />
              <span className="text-sm font-medium">Balizas Activas</span>
            </div>
            <span className="text-2xl font-bold text-red-500">{activeCount}</span>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3 text-gray-400">
              <MapIcon size={18} />
              <span className="text-sm font-medium">Total Registros</span>
            </div>
            <span className="text-2xl font-bold text-white">{beacons.length}</span>
          </div>
        </div>

        <div className="mt-auto pt-6 border-t border-white/10 flex flex-col gap-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 transition-colors rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            {loading ? 'Sincronizando...' : 'Actualizar Señal'}
          </button>

          <div className="text-[10px] text-gray-500 flex flex-col gap-1">
            <p className="flex items-center gap-1">
              <Info size={10} /> Datos en tiempo real de DGT 3.0
            </p>
            <p>Última sincronización: {lastUpdate.toLocaleTimeString()}</p>
          </div>
        </div>
      </div>

      {/* Map Area */}
      <div className="flex-1 w-full h-full relative">
        {loading && beacons.length === 0 ? (
          <div className="absolute inset-0 z-[2000] bg-black/50 backdrop-blur-sm flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-blue-400 font-medium animate-pulse">Cargando balizas en tiempo real...</p>
            </div>
          </div>
        ) : null}
        <Map beacons={beacons} />
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-6 right-6 z-[1000] pointer-events-none hidden md:flex items-center gap-4">
        <div className="glass px-4 py-2 rounded-full flex items-center gap-2 text-xs text-gray-400">
          Built for Future Mobility
        </div>
      </div>
    </div>
  );
}

export default App;
