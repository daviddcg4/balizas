import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { fetchBeacons, type Beacon } from '../services/api';
import { fetchDgtIncidents, type DgtIncident } from '../services/dgtService';

interface AppDataContextType {
    beacons: Beacon[];
    dgtIncidents: DgtIncident[];
    loading: boolean;
    lastUpdate: Date;
    refreshData: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
    const [beacons, setBeacons] = useState<Beacon[]>([]);
    const [dgtIncidents, setDgtIncidents] = useState<DgtIncident[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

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
        // Refresh every 10 minutes
        const interval = setInterval(loadData, 60000 * 10);
        return () => clearInterval(interval);
    }, [loadData]);

    return (
        <AppDataContext.Provider value={{ beacons, dgtIncidents, loading, lastUpdate, refreshData: loadData }}>
            {children}
        </AppDataContext.Provider>
    );
};

export const useAppData = () => {
    const context = useContext(AppDataContext);
    if (context === undefined) {
        throw new Error('useAppData must be used within an AppDataProvider');
    }
    return context;
};
