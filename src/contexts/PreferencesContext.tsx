import { createContext, useContext, useState, useEffect, type ReactNode, type Dispatch, type SetStateAction } from 'react';

type Theme = 'light' | 'dark';

interface RoutePrefs {
    tolls: boolean;
    highways: boolean;
    unpaved: boolean;
    ferries: boolean;
}

interface PreferencesContextType {
    theme: Theme;
    toggleTheme: () => void;
    radius: number;
    setRadius: Dispatch<SetStateAction<number>>;
    mapType: string;
    setMapType: Dispatch<SetStateAction<string>>;
    activeFilters: string[];
    setActiveFilters: Dispatch<SetStateAction<string[]>>;
    routePrefs: RoutePrefs;
    setRoutePrefs: Dispatch<SetStateAction<RoutePrefs>>;
    showRouteSettings: boolean;
    setShowRouteSettings: Dispatch<SetStateAction<boolean>>;
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export const PreferencesProvider = ({ children }: { children: ReactNode }) => {
    const [theme, setTheme] = useState<Theme>(() => {
        const saved = localStorage.getItem('theme');
        return (saved === 'light' || saved === 'dark') ? saved : 'dark';
    });

    const [radius, setRadius] = useState<number>(() => {
        const saved = localStorage.getItem('radius');
        return saved ? parseInt(saved) : 100;
    });

    const [mapType, setMapType] = useState<string>(() => {
        const saved = localStorage.getItem('mapType');
        return saved || 'dark';
    });

    const [activeFilters, setActiveFilters] = useState<string[]>(() => {
        const saved = localStorage.getItem('activeFilters');
        return saved ? JSON.parse(saved) : ['detenido', 'accident', 'construction', 'weather', 'other'];
    });

    const [routePrefs, setRoutePrefs] = useState<RoutePrefs>(() => {
        const saved = localStorage.getItem('routePrefs');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { }
        }
        return { tolls: false, highways: false, unpaved: false, ferries: false };
    });

    const [showRouteSettings, setShowRouteSettings] = useState(false);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    useEffect(() => localStorage.setItem('radius', radius.toString()), [radius]);
    useEffect(() => localStorage.setItem('mapType', mapType), [mapType]);
    useEffect(() => localStorage.setItem('activeFilters', JSON.stringify(activeFilters)), [activeFilters]);
    useEffect(() => localStorage.setItem('routePrefs', JSON.stringify(routePrefs)), [routePrefs]);

    const toggleTheme = () => {
        setTheme(prev => {
            const next = prev === 'light' ? 'dark' : 'light';
            setMapType(current => (current === 'light' || current === 'dark') ? next : current);
            return next;
        });
    };

    return (
        <PreferencesContext.Provider value={{
            theme,
            toggleTheme,
            radius,
            setRadius,
            mapType,
            setMapType,
            activeFilters,
            setActiveFilters,
            routePrefs,
            setRoutePrefs,
            showRouteSettings,
            setShowRouteSettings
        }}>
            {children}
        </PreferencesContext.Provider>
    );
};

export const usePreferences = () => {
    const context = useContext(PreferencesContext);
    if (context === undefined) {
        throw new Error('usePreferences must be used within a PreferencesProvider');
    }
    return context;
};
