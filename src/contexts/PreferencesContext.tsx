import { createContext, useContext, useState, useEffect, type ReactNode, type Dispatch, type SetStateAction } from 'react';

type Theme = 'light' | 'dark';

interface PreferencesContextType {
    theme: Theme;
    toggleTheme: () => void;
    radius: number;
    setRadius: Dispatch<SetStateAction<number>>;
    mapType: string;
    setMapType: Dispatch<SetStateAction<string>>;
    activeFilters: string[];
    setActiveFilters: Dispatch<SetStateAction<string[]>>;
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export const PreferencesProvider = ({ children }: { children: ReactNode }) => {
    const [theme, setTheme] = useState<Theme>('dark');
    const [radius, setRadius] = useState(100);
    const [mapType, setMapType] = useState<string>('dark');
    const [activeFilters, setActiveFilters] = useState<string[]>(['detenido']);

    // Load Settings
    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') as Theme;
        const savedRadius = localStorage.getItem('radius');
        const savedMapType = localStorage.getItem('mapType');
        const savedFilters = localStorage.getItem('activeFilters');

        if (savedTheme) setTheme(savedTheme);
        if (savedRadius) setRadius(parseInt(savedRadius));
        if (savedMapType) setMapType(savedMapType);
        if (savedFilters) setActiveFilters(JSON.parse(savedFilters));
    }, []);

    // Save Settings & Apply Theme
    useEffect(() => {
        localStorage.setItem('theme', theme);
        localStorage.setItem('radius', radius.toString());
        localStorage.setItem('mapType', mapType);
        localStorage.setItem('activeFilters', JSON.stringify(activeFilters));

        document.documentElement.setAttribute('data-theme', theme);
    }, [theme, radius, mapType, activeFilters]);

    const toggleTheme = () => {
        setTheme(prev => {
            const newTheme = prev === 'light' ? 'dark' : 'light';
            // Auto-switch map type only if it matches standard themes
            setMapType(current => (current === 'light' || current === 'dark') ? newTheme : current);
            return newTheme;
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
            setActiveFilters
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
