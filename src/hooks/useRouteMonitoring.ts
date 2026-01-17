import { useEffect, useState, useCallback, useRef } from 'react';
import type { DgtIncident } from '../services/dgtService';
import type L from 'leaflet';

interface UseRouteMonitoringProps {
    isNavigating: boolean;
    currentRoute: { coordinates: L.LatLng[] } | null;
    allIncidents: DgtIncident[];
    onNewIncidentDetected: (incident: DgtIncident) => void;
}

/**
 * Hook personalizado para monitorear nuevas incidencias en la ruta activa
 * Verifica cada 30 segundos si hay nuevas incidencias cerca de la ruta
 */
export const useRouteMonitoring = ({
    isNavigating,
    currentRoute,
    allIncidents,
    onNewIncidentDetected
}: UseRouteMonitoringProps) => {
    const [knownIncidentIds, setKnownIncidentIds] = useState<Set<string>>(new Set());
    const checkIntervalRef = useRef<number | null>(null);

    const checkForNewIncidents = useCallback(() => {
        if (!currentRoute || !isNavigating) return;

        const PROXIMITY_THRESHOLD = 800; // metros

        allIncidents.forEach(incident => {
            // Si ya conocemos esta incidencia, ignorar
            if (knownIncidentIds.has(incident.id)) return;

            // Verificar si la incidencia está cerca de algún punto de la ruta
            const isOnRoute = currentRoute.coordinates.some(coord => {
                const distance = Math.sqrt(
                    Math.pow((coord.lat - incident.lat) * 111000, 2) +
                    Math.pow((coord.lng - incident.lon) * 111000 * Math.cos(coord.lat * Math.PI / 180), 2)
                );
                return distance < PROXIMITY_THRESHOLD;
            });

            if (isOnRoute) {
                onNewIncidentDetected(incident);
                setKnownIncidentIds(prev => new Set(prev).add(incident.id));
            }
        });
    }, [currentRoute, isNavigating, allIncidents, knownIncidentIds, onNewIncidentDetected]);

    // Inicializar incidencias conocidas cuando comienza la navegación
    useEffect(() => {
        if (isNavigating && currentRoute) {
            const initialIncidents = allIncidents
                .filter(incident => {
                    return currentRoute.coordinates.some(coord => {
                        const distance = Math.sqrt(
                            Math.pow((coord.lat - incident.lat) * 111000, 2) +
                            Math.pow((coord.lng - incident.lon) * 111000 * Math.cos(coord.lat * Math.PI / 180), 2)
                        );
                        return distance < 800;
                    });
                })
                .map(inc => inc.id);

            setKnownIncidentIds(new Set(initialIncidents));
        } else {
            setKnownIncidentIds(new Set());
        }
    }, [isNavigating, currentRoute]); // Solo cuando cambia el estado de navegación

    // Configurar intervalo de verificación
    useEffect(() => {
        if (isNavigating && currentRoute) {
            // Verificar cada 30 segundos
            checkIntervalRef.current = setInterval(checkForNewIncidents, 30000);
            return () => {
                if (checkIntervalRef.current) {
                    clearInterval(checkIntervalRef.current);
                }
            };
        }
    }, [isNavigating, currentRoute, checkForNewIncidents]);

    const markIncidentAsKnown = useCallback((incidentId: string) => {
        setKnownIncidentIds(prev => new Set(prev).add(incidentId));
    }, []);

    return { markIncidentAsKnown };
};
