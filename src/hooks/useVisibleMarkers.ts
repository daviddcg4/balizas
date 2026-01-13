import { useState, useEffect, useMemo } from 'react';
import type L from 'leaflet';

interface MarkerItem {
    id: string;
    lat: number;
    lon: number;
}

export const useVisibleMarkers = <T extends MarkerItem>(
    markers: T[],
    map: L.Map | null,
    enabled: boolean = true
): T[] => {
    const [bounds, setBounds] = useState<L.LatLngBounds | null>(null);

    useEffect(() => {
        if (!map || !enabled) return;

        const updateBounds = () => {
            setBounds(map.getBounds());
        };

        // Initial bounds
        updateBounds();

        // Update on map move/zoom
        map.on('moveend', updateBounds);
        map.on('zoomend', updateBounds);

        return () => {
            map.off('moveend', updateBounds);
            map.off('zoomend', updateBounds);
        };
    }, [map, enabled]);

    const visibleMarkers = useMemo(() => {
        if (!enabled || !bounds) {
            return markers;
        }

        // Add padding to bounds to render markers slightly outside viewport
        const paddedBounds = bounds.pad(0.2);

        return markers.filter(marker =>
            paddedBounds.contains([marker.lat, marker.lon])
        );
    }, [markers, bounds, enabled]);

    return visibleMarkers;
};
