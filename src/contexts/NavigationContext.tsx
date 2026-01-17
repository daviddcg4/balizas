import { createContext, useContext, useState, type ReactNode, type FormEvent } from 'react';

interface NavigationContextType {
    search: string;
    setSearch: (s: string) => void;
    destSearch: string;
    setDestSearch: (s: string) => void;
    destination: [number, number] | null;
    setDestination: (coords: [number, number] | null) => void;
    handleSearchDest: (e?: FormEvent) => Promise<void>;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider = ({ children }: { children: ReactNode }) => {
    const [search, setSearch] = useState('');
    const [destSearch, setDestSearch] = useState('');
    const [destination, setDestination] = useState<[number, number] | null>(null);

    const handleSearchDest = async (e?: FormEvent) => {
        if (e) e.preventDefault();
        if (!destSearch) return;
        try {
            const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destSearch)}&limit=1`, {
                headers: {
                    'User-Agent': 'V16Tracker/3.5' // It's polite to identify for OSM
                }
            });
            const data = await resp.json();
            if (data && data.length > 0) {
                setDestination([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
            }
        } catch (err) {
            console.error('Geocoding error:', err);
        }
    };

    return (
        <NavigationContext.Provider value={{
            search,
            setSearch,
            destSearch,
            setDestSearch,
            destination,
            setDestination,
            handleSearchDest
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
