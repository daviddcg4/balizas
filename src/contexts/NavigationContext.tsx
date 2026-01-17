import { createContext, useContext, useState, useEffect, type ReactNode, type FormEvent } from 'react';

interface NavigationContextType {
    search: string;
    setSearch: (s: string) => void;
    destSearch: string;
    setDestSearch: (s: string) => void;
    destination: [number, number] | null;
    setDestination: (coords: [number, number] | null) => void;
    handleSearchDest: (e?: FormEvent) => Promise<void>;
    suggestions: any[];
    showSuggestions: boolean;
    setShowSuggestions: (show: boolean) => void;
    handleSelectSuggestion: (s: any) => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider = ({ children }: { children: ReactNode }) => {
    const [search, setSearch] = useState('');
    const [destSearch, setDestSearch] = useState('');
    const [destination, setDestination] = useState<[number, number] | null>(null);
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);

    // Suggestions Logic (Photon API)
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

    const handleSearchDest = async (e?: FormEvent) => {
        if (e) e.preventDefault();
        if (!destSearch) return;

        // If we have suggestions, select the first one if searching directly
        if (suggestions.length > 0) {
            handleSelectSuggestion(suggestions[0]);
            return;
        }

        try {
            const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destSearch)}&limit=1`, {
                headers: {
                    'User-Agent': 'V16Tracker/3.5'
                }
            });
            const data = await resp.json();
            if (data && data.length > 0) {
                setDestination([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
            }
        } catch (err) {
            console.error('Geocoding error:', err);
        }
        setShowSuggestions(false);
    };

    return (
        <NavigationContext.Provider value={{
            search,
            setSearch,
            destSearch,
            setDestSearch,
            destination,
            setDestination,
            handleSearchDest,
            suggestions,
            showSuggestions,
            setShowSuggestions,
            handleSelectSuggestion
        }}>
            {children}
        </NavigationContext.Provider>
    );
};

export const useNavigation = () => {
    const context = useContext(NavigationContext);
    if (context === undefined) {
        throw new Error('useNavigation must be used within a NavigationProvider');
    }
    return context;
};
