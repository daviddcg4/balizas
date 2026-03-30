import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchBeacons } from './services/api';
import type { Beacon } from './services/api';
import Map from './components/Map';
import { Info, Activity, ShieldCheck, Map as MapIcon, RefreshCw, WifiOff } from 'lucide-react';

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

function App() {
  const [beacons, setBeacons] = useState<Beacon[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const loadData = useCallback(async () => {
    setLoading(true);
    const data = await fetchBeacons();

    if (data.length > 0) {
      setBeacons(data);
      setError(null);
      setLastUpdate(new Date());
    } else if (navigator.onLine) {
      setError('No se han recibido datos en este ciclo de sincronización.');
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let intervalId: number | undefined;

    const schedulePolling = () => {
      if (document.visibilityState === 'visible' && isOnline) {
        intervalId = window.setInterval(loadData, REFRESH_INTERVAL_MS);
      }
    };

    const clearPolling = () => {
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };

    const initialSyncId = window.setTimeout(() => {
      void loadData();
    }, 0);
    schedulePolling();

    const handleVisibility = () => {
      clearPolling();
      schedulePolling();

      if (document.visibilityState === 'visible' && isOnline) {
        loadData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(initialSyncId);
      clearPolling();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isOnline, loadData]);

  const activeCount = useMemo(() => beacons.filter((b) => b.active).length, [beacons]);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col md:flex-row app-shell">
      <div className="z-[1000] w-full md:w-80 glass m-3 md:m-4 rounded-2xl p-4 md:p-6 shadow-2xl flex flex-col gap-4 md:gap-6 absolute md:relative pointer-events-auto max-h-[42vh] md:max-h-[calc(100vh-2rem)] overflow-y-auto">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <ShieldCheck className="text-white" size={22} />
          </div>
          <h1 className="text-lg md:text-xl font-bold tracking-tight">V16 Tracker <span className="text-blue-500">Pro</span></h1>
        </div>

        {!isOnline ? (
          <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-center gap-2">
            <WifiOff size={16} /> Modo sin conexión: se muestran los últimos datos sincronizados.
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
            {error}
          </div>
        ) : null}

        <div className="flex flex-col gap-3 md:gap-4">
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

        <div className="mt-auto pt-4 md:pt-6 border-t border-white/10 flex flex-col gap-3">
          <button
            onClick={loadData}
            disabled={loading || !isOnline}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 transition-colors rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            {loading ? 'Sincronizando...' : 'Actualizar señal'}
          </button>

          <div className="text-[10px] text-gray-500 flex flex-col gap-1">
            <p className="flex items-center gap-1">
              <Info size={10} /> Datos en tiempo real de DGT 3.0
            </p>
            <p>
              Última sincronización:{' '}
              {lastUpdate ? lastUpdate.toLocaleTimeString() : 'pendiente'}
            </p>
          </div>
        </div>
      </div>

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
    </div>
  );
}

export default App;
