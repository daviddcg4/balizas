import { useEffect, useState, useRef, useMemo, memo, useCallback, type Dispatch, type SetStateAction } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import L from 'leaflet';
import 'leaflet-routing-machine';
import 'leaflet.markercluster';
import type { Beacon } from '../../services/api';
import {
    MapPin, Compass, Navigation as NavIcon, Smartphone, Layers, Filter, ArrowUp, ArrowUpRight, ArrowUpLeft, AlertTriangle, Shield,
    Construction, Car, X, SlidersHorizontal
} from 'lucide-react';
import { type DgtIncident } from '../../services/dgtService';
import { getBeaconIcon, getIncidentIcon, getUserIcon, getDestIcon, getUserNavigationIcon } from '../../utils/iconCache';
import { useVisibleMarkers } from '../../hooks/useVisibleMarkers';
import { useRouteMonitoring } from '../../hooks/useRouteMonitoring';
import ConflictZonePreview from '../../components/map/ConflictZonePreview';
import RouteIncidentAlert from '../../components/map/RouteIncidentAlert';
import { useAppData } from '../../contexts/AppDataContext';

// Fix for default marker icons in Leaflet + Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
});

// Removed duplicate MapProps interface from here

interface RouteInfo {
    index: number;
    summary: { totalDistance: number; totalTime: number };
    beaconsCount: number;
    incidentsCount: number;
    nearBeacons: Beacon[];
    nearIncidents: DgtIncident[];
    coordinates: L.LatLng[];
    instructions: any[];
    safetyScore: number;
}

const TILE_LAYERS = {
    dark: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    light: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    satellite: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    terrain: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
};

const calculateWaypoints = (start: L.LatLng, end: L.LatLng, avoids: L.LatLng[]) => {
    const waypoints = [start];
    if (avoids.length > 0) {
        const clusters: L.LatLng[][] = [];
        const sortedAvoids = [...avoids].sort((a, b) => start.distanceTo(a) - start.distanceTo(b));

        // Clustering con distancia reducida para mejor agrupación
        sortedAvoids.forEach(point => {
            let found = false;
            for (const cluster of clusters) {
                if (cluster.some(p => p.distanceTo(point) < 2000)) {
                    cluster.push(point);
                    found = true;
                    break;
                }
            }
            if (!found) clusters.push([point]);
        });

        // Ordenar clusters por tamaño (priorizar los más grandes)
        clusters.sort((a, b) => b.length - a.length);

        // Procesar clusters con límite máximo de waypoints
        const MAX_WAYPOINTS = 5;
        let waypointsAdded = 0;

        for (const cluster of clusters) {
            if (waypointsAdded >= MAX_WAYPOINTS) break;

            const lat = cluster.reduce((sum, p) => sum + p.lat, 0) / cluster.length;
            const lng = cluster.reduce((sum, p) => sum + p.lng, 0) / cluster.length;
            const centroid = L.latLng(lat, lng);

            const distToStart = start.distanceTo(centroid);
            const distToEnd = end.distanceTo(centroid);

            // Ignorar obstáculos muy cerca del inicio o destino (inevitables)
            if (distToStart > 1000 && distToEnd > 1000) {
                const angle = Math.atan2(end.lat - start.lat, end.lng - start.lng);
                // Offset reducido para desvíos más sutiles
                const offsetDistance = 0.008 + (cluster.length * 0.003);

                waypoints.push(L.latLng(
                    centroid.lat + Math.cos(angle + Math.PI / 2) * offsetDistance,
                    centroid.lng + Math.sin(angle + Math.PI / 2) * offsetDistance
                ));
                waypointsAdded++;
            }
        }
    }
    waypoints.push(end);
    return waypoints;
};

const UserLocationMarker = memo(({ setStartPos, follow, isNavigating }: { setStartPos: (pos: L.LatLng) => void, follow: boolean, isNavigating: boolean }) => {
    const map = useMap();
    const [position, setPosition] = useState<L.LatLng | null>(null);
    const [bearing, setBearing] = useState<number | null>(null);

    useEffect(() => {
        const onLocationFound = (e: L.LocationEvent) => {
            setPosition(e.latlng);
            setStartPos(e.latlng);
            // If location event has heading, use it (works on some mobile browsers/plugins)
            if ((e as any).heading !== undefined && (e as any).heading !== null) {
                setBearing((e as any).heading);
            }
            if (follow) {
                // If navigating, tilt the map slightly if possible or just center
                map.flyTo(e.latlng, map.getZoom(), { animate: true });
            }
        };

        const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
            if (event.alpha !== null) {
                // Alpha is usually 0-360 degrees.
                // Standard compass heading needs iOS specific adjustment sometimes (webkitCompassHeading)
                let heading = event.alpha;
                if ((event as any).webkitCompassHeading) {
                    heading = (event as any).webkitCompassHeading;
                }
                // Simple dampening or setting could happen here, but React state update might be too frequent.
                // For now, let's update.
                setBearing(heading);
            }
        };

        map.locate({ watch: true, enableHighAccuracy: true });
        map.on("locationfound", onLocationFound);

        // Listen for device orientation for bearing
        if (window.DeviceOrientationEvent) {
            window.addEventListener('deviceorientation', handleDeviceOrientation);
        }

        return () => {
            map.stopLocate();
            map.off("locationfound", onLocationFound);
            window.removeEventListener('deviceorientation', handleDeviceOrientation);
        };
    }, [map, follow, setStartPos]);

    const icon = useMemo(() => {
        if (isNavigating && bearing !== null) {
            return getUserNavigationIcon(bearing);
        }
        return getUserIcon();
    }, [isNavigating, bearing]);

    return position ? <Marker position={position} icon={icon} zIndexOffset={1000}><Popup className="custom-popup">Tu ubicación</Popup></Marker> : null;
});

const RoutingControl = memo(({ start, end, avoids, beacons, dgtIncidents, onRoutesFound, selectedRouteIndex, onRouteSelected, routePrefs }: any) => {
    const map = useMap();
    const routingControlRef = useRef<any>(null);
    const dataRef = useRef({ beacons, dgtIncidents });

    // Update data ref to avoid recreating control on every beacon update
    useEffect(() => {
        dataRef.current = { beacons, dgtIncidents };
    }, [beacons, dgtIncidents]);

    useEffect(() => {
        if (!map || !start || !end) return;
        if (routingControlRef.current) map.removeControl(routingControlRef.current);

        const waypoints = calculateWaypoints(start, end, avoids);

        // Initial setup remains same, but we ensure alternatives is ON
        const control = (L as any).Routing.control({
            waypoints,
            plan: (L as any).Routing.plan(waypoints, {
                createMarker: () => null,
                addWaypoints: false,
                draggableWaypoints: false
            }),
            lineOptions: {
                styles: [{ color: avoids.length > 0 ? '#10b981' : '#3b82f6', weight: 6, opacity: 0.9 }],
                addWaypoints: false,
                extendToWaypoints: true,
                missingRouteTolerance: 100
            },
            showAlternatives: true,
            altLineOptions: {
                styles: [{ color: '#a855f7', weight: 6, opacity: 0.6 }],
                addWaypoints: false,
                extendToWaypoints: true
            },
            createMarker: () => null,
            addWaypoints: false,
            fitSelectedRoutes: false, // Don't zoom automatically to fit all routes every time
            routeWhileDragging: false,
            containerClassName: 'hidden',
            router: (L as any).Routing.osrmv1({
                serviceUrl: 'https://router.project-osrm.org/route/v1',
                useHints: false,
                profile: 'driving',
                routingOptions: {
                    exclude: [
                        !routePrefs.tolls ? 'toll' : '',
                        !routePrefs.highways ? 'motorway' : '',
                        !routePrefs.ferries ? 'ferry' : ''
                    ].filter(Boolean).join(',')
                }
            })
        }).addTo(map);

        control.on('routesfound', (e: any) => {
            // Keep existing logic to calculate safety scores
            const { beacons: currentBeacons, dgtIncidents: currentIncidents } = dataRef.current;
            const activeBeacons = currentBeacons.filter((b: any) => b.active);

            const routesData = e.routes.map((route: any, index: number) => {
                const nearBeacons = activeBeacons.filter((b: any) =>
                    route.coordinates.some((coord: any) => map.distance([coord.lat, coord.lng], [b.lat, b.lon]) < 800)
                );
                const nearIncidents = currentIncidents.filter((inc: DgtIncident) =>
                    route.coordinates.some((coord: any) => map.distance([coord.lat, coord.lng], [inc.lat, inc.lon]) < 800)
                );

                const riskWeight = (nearBeacons.length * 50) +
                    nearIncidents.reduce((sum: number, inc: DgtIncident) => sum + (inc.severity === 'high' ? 50 : 20), 0);

                const safetyScore = (route.summary.totalDistance / 1000) + (riskWeight);

                return {
                    index,
                    summary: route.summary,
                    beaconsCount: nearBeacons.length,
                    incidentsCount: nearIncidents.length,
                    nearBeacons: nearBeacons,
                    nearIncidents: nearIncidents,
                    coordinates: route.coordinates,
                    instructions: route.instructions,
                    safetyScore
                };
            });

            onRoutesFound(routesData);
        });

        control.on('routeselected', (e: any) => {
            // This event fires when leafet-routing-machine selects a route internally
            if (e.route) {
                const routesArray = control._routes || [];
                const idx = routesArray.findIndex((r: any) => r === e.route);
                if (idx !== -1) {
                    onRouteSelected(idx);
                }
            }
        });

        routingControlRef.current = control;
        return () => { if (routingControlRef.current) map.removeControl(routingControlRef.current); };
    }, [map, start, end, avoids.length, routePrefs]); // re-route on pref change

    useEffect(() => {
        if (routingControlRef.current) {
            try {
                const currentIdx = routingControlRef.current._selectedRouteIndex;
                // Only act if valid index and different
                if (typeof currentIdx !== 'undefined' && currentIdx !== selectedRouteIndex) {
                    // LRM doesn't always expose selectRoute easily for alternatives, 
                    // but simpler method is to just rely on user click or internal logic if LRM handles it.
                    // However, forcing selection programmatically:
                    const routes = routingControlRef.current.getRoutes();
                    if (routes && routes[selectedRouteIndex]) {
                        // This might be internal API, be careful. 
                        // LRM usually handles selection by click. 
                        // If we want to force it mainly for UI sync:
                        // routingControlRef.current.route(); // recalculates
                    }
                }
            } catch (e) { }
        }
    }, [selectedRouteIndex]);

    return null;
});

const MapEvents = memo(({ setMap }: { setMap: (map: L.Map) => void }) => {
    const map = useMap();
    useEffect(() => {
        setMap(map);
    }, [map, setMap]);
    return null;
});

interface MapProps {
    beacons: Beacon[];
    dgtIncidents: DgtIncident[];
    destination: [number, number] | null;
    theme: 'light' | 'dark';
    radius: number;
    mapType: string;
    setMapType: Dispatch<SetStateAction<string>>;
    activeFilters: string[];
    setActiveFilters: Dispatch<SetStateAction<string[]>>;
    isSettingRadius: boolean;
    routePrefs: { tolls: boolean; highways: boolean; unpaved: boolean; ferries: boolean };
    onOpenSettings: () => void;
    isAndroidAuto: boolean;
}

const Map = memo(({ beacons, dgtIncidents, destination, theme, radius, mapType, setMapType, activeFilters, setActiveFilters, isSettingRadius, routePrefs, onOpenSettings, isAndroidAuto }: MapProps) => {
    const [routeStartPos, setRouteStartPos] = useState<L.LatLng | null>(null);
    const [startPos, setStartPos] = useState<L.LatLng | null>(null);
    const [endPos, setEndPos] = useState<L.LatLng | null>(null);
    const [avoidPoints, setAvoidPoints] = useState<L.LatLng[]>([]);
    const [availableRoutes, setAvailableRoutes] = useState<RouteInfo[]>([]);
    const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
    const [showMapSelector, setShowMapSelector] = useState(false);
    const [showFilters, setShowFilters] = useState(false);

    // Conflict zone preview states
    const [showConflictPreview, setShowConflictPreview] = useState(false);
    const [selectedObstacles, setSelectedObstacles] = useState<Set<string>>(new Set());

    // Route incident alert states
    const [newIncidentAlert, setNewIncidentAlert] = useState<DgtIncident | null>(null);

    const [isNavigating, setIsNavigating] = useState(false);
    const mapRef = useRef<L.Map | null>(null);

    // Get AppData context for dynamic update interval
    const { setUpdateInterval } = useAppData();

    // Filter by Radius + Virtualization
    const nearbyBeacons = useMemo(() => {
        if (!startPos) return beacons;
        return beacons.filter(b => startPos.distanceTo(L.latLng(b.lat, b.lon)) <= radius * 1000);
    }, [beacons, startPos, radius]);

    const nearbyIncidents = useMemo(() => {
        if (!startPos) return dgtIncidents;
        return dgtIncidents.filter(inc => startPos.distanceTo(L.latLng(inc.lat, inc.lon)) <= radius * 1000);
    }, [dgtIncidents, startPos, radius]);

    // Apply virtualization on the RADIUS-FILTERED list
    const visibleBeacons = useVisibleMarkers(nearbyBeacons, mapRef.current, nearbyBeacons.length > 50);
    const visibleIncidents = useVisibleMarkers(nearbyIncidents, mapRef.current, nearbyIncidents.length > 50);

    /* const focusOnPoint = useCallback((lat: number, lon: number) => {
        if (mapRef.current) {
            mapRef.current.flyTo([lat, lon], 14, { animate: true, duration: 1.5 });
        }
    }, []); */

    const getIncidentCategory = (cause: string): string => {
        const c = cause.toLowerCase();
        if (c.includes('detenido') || c.includes('avería') || c.includes('breakdown') || c.includes('vehicle')) return 'detenido';
        if (c.includes('accident') || c.includes('collision')) return 'accident';
        if (c.includes('work') || c.includes('maintenance')) return 'work';
        return 'general';
    };

    const filteredIncidents = useMemo(() => {
        return dgtIncidents.filter(inc =>
            activeFilters.includes(getIncidentCategory(inc.cause))
        );
    }, [dgtIncidents, activeFilters]);

    useEffect(() => { setMapType(theme === 'dark' ? 'dark' : 'light'); }, [theme]);
    // Reset route when destination changes
    useEffect(() => {
        if (destination) {
            setEndPos(L.latLng(destination[0], destination[1]));
            setRouteStartPos(null); // Reset origin to trigger new route calc
            setIsNavigating(false);
        } else {
            setEndPos(null);
            setRouteStartPos(null);
            setAvoidPoints([]); setSelectedRouteIndex(0); setAvailableRoutes([]); setIsNavigating(false);
        }
    }, [destination]);

    // Lock route origin when location is available and we have a destination
    useEffect(() => {
        if (destination && startPos && !routeStartPos) {
            // Show conflict preview before calculating route
            setShowConflictPreview(true);
        }
    }, [destination, startPos, routeStartPos]);

    // Dynamic update interval based on navigation state
    useEffect(() => {
        if (isNavigating) {
            setUpdateInterval(1); // 1 minute during navigation
        } else {
            setUpdateInterval(10); // 10 minutes when not navigating
        }
    }, [isNavigating, setUpdateInterval]);

    // Route monitoring hook for real-time incident detection
    const { markIncidentAsKnown } = useRouteMonitoring({
        isNavigating,
        currentRoute: availableRoutes[selectedRouteIndex] || null,
        allIncidents: dgtIncidents,
        onNewIncidentDetected: (incident) => {
            setNewIncidentAlert(incident);
        }
    });

    // Conflict zone preview handlers
    const handleToggleObstacle = useCallback((id: string) => {
        setSelectedObstacles(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    }, []);

    const handleSelectAllObstacles = useCallback(() => {
        // Auto-select only high priority obstacles
        const highPriority = new Set<string>();

        beacons.filter(b => b.active).forEach(b => {
            highPriority.add(`beacon-${b.id}`);
        });

        dgtIncidents.forEach(inc => {
            const isV16 = getIncidentCategory(inc.cause) === 'detenido';
            const isHighSeverity = inc.severity === 'high' || inc.severity === 'blocking';
            if (isV16 || isHighSeverity) {
                highPriority.add(`incident-${inc.id}`);
            }
        });

        setSelectedObstacles(highPriority);
    }, [beacons, dgtIncidents]);

    const handleSelectNoneObstacles = useCallback(() => {
        setSelectedObstacles(new Set());
    }, []);

    const handleCalculateRouteFromPreview = useCallback(() => {
        // Convert selected obstacles to avoid points
        const avoidLatlngs: L.LatLng[] = [];

        selectedObstacles.forEach(id => {
            if (id.startsWith('beacon-')) {
                const beaconId = id.replace('beacon-', '');
                const beacon = beacons.find(b => b.id === beaconId);
                if (beacon) avoidLatlngs.push(L.latLng(beacon.lat, beacon.lon));
            } else if (id.startsWith('incident-')) {
                const incidentId = id.replace('incident-', '');
                const incident = dgtIncidents.find(inc => inc.id === incidentId);
                if (incident) avoidLatlngs.push(L.latLng(incident.lat, incident.lon));
            }
        });

        setAvoidPoints(avoidLatlngs);
        setShowConflictPreview(false);

        // Set route start position to trigger route calculation
        if (startPos) {
            setRouteStartPos(startPos);
        }
    }, [selectedObstacles, beacons, dgtIncidents, startPos]);

    // Incident alert handlers
    const handleContinueRoute = useCallback(() => {
        if (newIncidentAlert) {
            markIncidentAsKnown(newIncidentAlert.id);
            setNewIncidentAlert(null);
        }
    }, [newIncidentAlert, markIncidentAsKnown]);

    const handleRecalculateRoute = useCallback(() => {
        if (newIncidentAlert) {
            markIncidentAsKnown(newIncidentAlert.id);
            setAvoidPoints(prev => [...prev, L.latLng(newIncidentAlert.lat, newIncidentAlert.lon)]);
            setNewIncidentAlert(null);
        }
    }, [newIncidentAlert, markIncidentAsKnown]);

    const handleToggleAvoid = useCallback((beacon: Beacon) => {
        const latlng = L.latLng(beacon.lat, beacon.lon);
        setAvoidPoints(prev => {
            const exists = prev.find(p => p.lat === latlng.lat && p.lng === latlng.lng);
            if (exists) return prev.filter(p => p.lat !== latlng.lat || p.lng !== latlng.lng);
            return [...prev, latlng];
        });
    }, []);

    const handleAutoAvoid = () => {
        if (!currentRoute) return;

        // Priorizar: V16 (detenidos) > Alta severidad > Balizas activas
        const v16Incidents = currentRoute.nearIncidents.filter(inc => getIncidentCategory(inc.cause) === 'detenido');
        const highSeverityIncidents = currentRoute.nearIncidents.filter(inc => inc.severity === 'high' || inc.severity === 'blocking');
        const activeBeacons = currentRoute.nearBeacons.filter(b => b.active);

        const prioritizedRisks = [
            ...v16Incidents.map(inc => ({ lat: inc.lat, lon: inc.lon, priority: 3 })),
            ...highSeverityIncidents.map(inc => ({ lat: inc.lat, lon: inc.lon, priority: 2 })),
            ...activeBeacons.map(b => ({ lat: b.lat, lon: b.lon, priority: 1 }))
        ]
            .sort((a, b) => b.priority - a.priority)
            .slice(0, 3); // Máximo 3 puntos de evitación

        if (prioritizedRisks.length > 0) {
            setAvoidPoints(prioritizedRisks.map(r => L.latLng(r.lat, r.lon)));
        }
    };

    const currentRoute = availableRoutes[selectedRouteIndex];
    const firstInstruction = currentRoute?.instructions?.[0];

    return (
        <div className="w-full h-full relative text-black dark:text-white">
            <MapContainer center={[40.41, -3.70]} zoom={6} className="w-full h-full" zoomControl={false}>
                <MapEvents setMap={(map) => { mapRef.current = map; }} />
                <TileLayer
                    url={(TILE_LAYERS as any)[mapType]}
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                /><UserLocationMarker setStartPos={setStartPos} follow={isNavigating} isNavigating={isNavigating} />
                {endPos && <Marker position={endPos} icon={getDestIcon()}><Popup className="custom-popup">Destino</Popup></Marker>}

                {avoidPoints.map((pos, idx) => (
                    <Circle
                        key={`avoid-${idx}`}
                        center={pos}
                        radius={800}
                        pathOptions={{
                            color: '#3b82f6',
                            fillColor: '#3b82f6',
                            fillOpacity: 0.05,
                            weight: 1,
                            dashArray: '4, 4'
                        }}
                    />
                ))}

                {routeStartPos && endPos && (
                    <RoutingControl
                        start={routeStartPos}
                        end={endPos}
                        avoids={avoidPoints}
                        beacons={beacons}
                        dgtIncidents={filteredIncidents}
                        onRoutesFound={setAvailableRoutes}
                        selectedRouteIndex={selectedRouteIndex}
                        onRouteSelected={(idx: number) => setSelectedRouteIndex(idx)}
                        routePrefs={routePrefs}
                    />
                )}

                {visibleIncidents.filter(inc =>
                    activeFilters.includes(getIncidentCategory(inc.cause))
                ).map((incident: DgtIncident) => {
                    const isAvoiding = avoidPoints.some(p => p.lat === incident.lat && p.lng === incident.lon);
                    const isStoppedVehicle = getIncidentCategory(incident.cause) === 'detenido';

                    return (
                        <Marker key={incident.id} position={[incident.lat, incident.lon]} icon={getIncidentIcon(incident.cause, incident.severity)}>
                            <Popup className="custom-popup">
                                <div className="p-3 min-w-[220px]" style={{ color: 'var(--text-primary)' }}>
                                    <div className="flex justify-between mb-2">
                                        <h3 className="font-black text-sm uppercase flex items-center gap-1">
                                            {isStoppedVehicle ? <Shield size={14} className="text-red-500" /> : <AlertTriangle size={14} className="text-orange-500" />} {incident.road}
                                        </h3>
                                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase border ${incident.severity === 'high' || isStoppedVehicle ? 'bg-red-500/20 text-red-500 border-red-500/30' : 'bg-orange-500/20 text-orange-400 border-orange-500/30'}`}>
                                            {isStoppedVehicle ? 'BALIZA V16' : incident.severity}
                                        </span>
                                    </div>
                                    <p className="text-[11px] mb-3 opacity-80 leading-relaxed font-bold">{isStoppedVehicle ? `VEHÍCULO DETENIDO: ${incident.description}` : incident.description}</p>
                                    <div className="flex flex-col gap-1 mb-4 text-[10px] opacity-60">
                                        <span>Loc/Prov: {incident.municipality} ({incident.province})</span>
                                        <span>Vía: PK {incident.pk}</span>
                                    </div>
                                    <button onClick={() => {
                                        const latlng = L.latLng(incident.lat, incident.lon);
                                        setAvoidPoints(prev => {
                                            const exists = prev.find(p => p.lat === latlng.lat && p.lng === latlng.lng);
                                            if (exists) return prev.filter(p => p.lat !== latlng.lat || p.lng !== latlng.lng);
                                            return [...prev, latlng];
                                        });
                                    }} className={`w-full py-2.5 rounded-xl font-black text-[10px] uppercase text-white shadow-lg ${isAvoiding ? 'bg-red-600' : 'bg-orange-600'}`}>
                                        {isAvoiding ? 'Quitar Evitar' : 'Evitar Incidencia'}
                                    </button>
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}

                {visibleBeacons.map(beacon => {
                    const isAvoiding = avoidPoints.some(p => p.lat === beacon.lat && p.lng === beacon.lon);
                    return (
                        <Marker key={beacon.id} position={[beacon.lat, beacon.lon]} icon={getBeaconIcon(beacon.active)}>
                            <Popup className="custom-popup">
                                <div className="p-3 min-w-[200px]" style={{ color: 'var(--text-primary)' }}>
                                    <div className="flex justify-between mb-3"><h3 className="font-black text-sm uppercase"><MapPin size={14} className="inline mr-1" />{beacon.road}</h3>{beacon.active && <span className="bg-red-500/20 text-red-400 text-[9px] px-2 py-0.5 rounded-full animate-pulse border border-red-500/30">VIVO</span>}</div>
                                    <button onClick={() => handleToggleAvoid(beacon)} className={`w-full py-2.5 rounded-xl font-black text-[10px] uppercase text-white shadow-lg ${isAvoiding ? 'bg-red-600' : 'bg-emerald-600'}`}>
                                        {isAvoiding ? 'Quitar Evitar' : 'Evitar Riesgo'}
                                    </button>
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}
            </MapContainer>

            {isNavigating && currentRoute && (
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-[3000]">
                    {/* Top Instruction Panel */}
                    <div className={`absolute ${isAndroidAuto ? 'top-10 left-6 right-6' : 'top-28 left-4 right-4'} pointer-events-auto animate-in slide-in-from-top-12 duration-500`}>
                        <div className={`glass-deep ${isAndroidAuto ? 'p-8 rounded-[3rem]' : 'p-5 rounded-[2rem]'} border-2 border-green-500/30 shadow-2xl flex items-center gap-5 bg-[#0a200a]/60 backdrop-blur-3xl`}>
                            <div className={`${isAndroidAuto ? 'p-6' : 'p-4'} bg-green-500 rounded-2xl shadow-[0_0_20px_rgba(34,197,94,0.4)] flex-shrink-0`}>
                                {firstInstruction?.text.includes('izquierda') ? <ArrowUpLeft size={32} className="text-black" /> :
                                    firstInstruction?.text.includes('derecha') ? <ArrowUpRight size={32} className="text-black" /> :
                                        <ArrowUp size={32} className="text-black" />}
                            </div>
                            <div className="flex-1 overflow-hidden">
                                <p className={`${isAndroidAuto ? 'text-sm' : 'text-[10px]'} font-black uppercase text-green-400 mb-0.5 tracking-widest`}>Próxima Maniobra</p>
                                <h2 className={`${isAndroidAuto ? 'text-3xl' : 'text-xl'} font-black text-white leading-tight line-clamp-2`}>{firstInstruction?.text || 'Siga la ruta'}</h2>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Stats Panel */}
                    <div className="absolute bottom-6 left-4 right-4 pointer-events-auto animate-in slide-in-from-bottom-12 duration-500">
                        <div className={`glass ${isAndroidAuto ? 'p-8 rounded-[3rem]' : 'p-4 rounded-[2.5rem]'} border border-white/10 flex items-center justify-between shadow-3xl bg-black/80 backdrop-blur-xl`}>
                            <div className={`text-center ${isAndroidAuto ? 'pl-8' : 'pl-4'} flex flex-col items-center`}>
                                <p className={`${isAndroidAuto ? 'text-4xl' : 'text-lg'} font-black text-green-400 leading-none`}>{new Date(Date.now() + currentRoute.summary.totalTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                <p className={`${isAndroidAuto ? 'text-[12px]' : 'text-[8px]'} font-bold text-gray-400 uppercase mt-2`}>Llegada</p>
                            </div>

                            <button onClick={() => setIsNavigating(false)} className={`${isAndroidAuto ? 'w-24 h-24' : 'w-16 h-16'} bg-red-600 rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-all border-4 border-black/50 mx-4`}>
                                <X size={isAndroidAuto ? 48 : 32} className="text-white" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Route Selection Interface (Bottom) */}
            {!isNavigating && availableRoutes.length > 0 && (
                <div className="absolute bottom-4 left-0 w-full z-[2000] flex flex-col justify-end pointer-events-none">

                    {/* Action Buttons Row */}
                    <div className="pointer-events-auto flex items-center justify-end px-4 mb-4 gap-2">
                        <div className="flex-1"></div>
                        <button onClick={handleAutoAvoid} className="p-3 rounded-full bg-orange-500 text-white shadow-xl hover:scale-110 transition-transform" title="Auto-Evitar riesgos"><Filter size={20} /></button>
                        <button onClick={() => { setEndPos(null); setAvailableRoutes([]); }} className="p-3 rounded-full bg-red-500 text-white shadow-xl hover:scale-110 transition-transform" title="Cancelar"><X size={20} /></button>
                    </div>

                    {/* Cards Carousel */}
                    <div className="pointer-events-auto overflow-x-auto no-scrollbar snap-x snap-center px-4 pb-6 flex gap-3 w-full">
                        {availableRoutes.sort((a, b) => a.safetyScore - b.safetyScore).map((route, i) => {
                            const isBest = i === 0;
                            const hasRisks = route.beaconsCount + route.incidentsCount > 0;
                            const isSelected = selectedRouteIndex === route.index;
                            const arrivalTime = new Date(Date.now() + route.summary.totalTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                            return (
                                <div key={route.index} className="flex-none w-[85%] max-w-[320px] snap-center">
                                    <button
                                        onClick={() => setSelectedRouteIndex(route.index)}
                                        className={`w-full p-4 rounded-3xl border-2 transition-all flex flex-col gap-2 text-left relative overflow-hidden shadow-xl ${isSelected ? 'bg-[#1e40af] border-blue-400 text-white scale-[1.02]' : 'bg-[#18181b]/90 border-white/10 text-gray-300'}`}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <span className={`text-2xl font-black ${isSelected ? 'text-white' : 'text-gray-100'}`}>{Math.round(route.summary.totalTime / 60)} min</span>
                                                <p className="text-xs opacity-70">{(route.summary.totalDistance / 1000).toFixed(1)} km • {arrivalTime}</p>
                                            </div>
                                            {isBest && !hasRisks && <span className="bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase">Mejor Opción</span>}
                                        </div>

                                        {hasRisks ? (
                                            <div className="flex items-center gap-2 text-red-300 bg-red-500/20 px-3 py-1.5 rounded-lg mt-1 w-fit">
                                                <AlertTriangle size={14} />
                                                <span className="text-[10px] font-bold uppercase">{route.beaconsCount + route.incidentsCount} Riesgos</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-emerald-300 bg-emerald-500/20 px-3 py-1.5 rounded-lg mt-1 w-fit">
                                                <Shield size={14} />
                                                <span className="text-[10px] font-bold uppercase">Vía Limpia</span>
                                            </div>
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    <div className="pointer-events-auto px-4 pb-4">
                        <button
                            onClick={() => setIsNavigating(true)}
                            className={`w-full ${isAndroidAuto ? 'py-6 rounded-[2.5rem] text-2xl' : 'py-4 rounded-2xl text-lg'} bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-widest shadow-2xl flex items-center justify-center gap-2`}
                        >
                            <NavIcon size={isAndroidAuto ? 32 : 24} /> Iniciar Navegación
                        </button>
                    </div>

                </div>
            )}

            {/* Mobile Glass Dock - Action Bar HIDDEN when displaying routes or setting radius */}
            {!isNavigating && availableRoutes.length === 0 && !isSettingRadius && (
                <div className="absolute bottom-6 left-4 right-4 z-[2000] flex flex-col gap-4 pointer-events-none md:hidden">

                    {/* Filters Panel - Available in both mobile and Android Auto */}
                    {showFilters && (
                        <div className={`glass ${isAndroidAuto ? 'p-8 rounded-[3rem] gap-4' : 'p-4 rounded-3xl gap-2'} flex flex-col border border-white/5 animate-in slide-in-from-bottom-10 fade-in duration-300 shadow-2xl pointer-events-auto mx-2 mb-2`} style={{ background: theme === 'dark' ? 'rgba(10, 10, 10, 0.7)' : 'rgba(255, 255, 255, 0.7)' }}>
                            <div className="flex items-center justify-between mb-2 px-1">
                                <p className={`${isAndroidAuto ? 'text-[14px]' : 'text-[10px]'} font-black uppercase tracking-widest text-blue-500`}>Capas de Incidencias</p>
                                <button onClick={() => setShowFilters(false)} className="p-1 rounded-full hover:bg-white/10"><ArrowUp size={isAndroidAuto ? 20 : 14} className="rotate-180 text-gray-400" /></button>
                            </div>
                            <div className={`grid grid-cols-2 ${isAndroidAuto ? 'gap-4' : 'gap-2'}`}>
                                {[
                                    { id: 'detenido', label: 'Balizas V16', icon: Smartphone, color: 'text-red-500', bg: 'bg-red-500/10' },
                                    { id: 'accident', label: 'Accidentes', icon: Car, color: 'text-orange-500', bg: 'bg-orange-500/10' },
                                    { id: 'work', label: 'Obras', icon: Construction, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                                    { id: 'general', label: 'Otros', icon: AlertTriangle, color: 'text-blue-500', bg: 'bg-blue-500/10' }
                                ].map(filter => (
                                    <button
                                        key={filter.id}
                                        onClick={() => setActiveFilters(prev => prev.includes(filter.id) ? prev.filter(f => f !== filter.id) : [...prev, filter.id])}
                                        className={`flex items-center gap-3 ${isAndroidAuto ? 'px-5 py-5' : 'px-3 py-3'} rounded-xl transition-all border ${activeFilters.includes(filter.id) ? `border-blue-500/30 ${filter.bg}` : 'border-transparent hover:bg-white/5 opacity-60 grayscale'}`}
                                    >
                                        <filter.icon size={isAndroidAuto ? 24 : 16} className={filter.color} />
                                        <span className={`${isAndroidAuto ? 'text-sm' : 'text-[11px]'} font-bold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>{filter.label}</span>
                                        {activeFilters.includes(filter.id) && <div className={`${isAndroidAuto ? 'w-3 h-3' : 'w-1.5 h-1.5'} ml-auto rounded-full bg-blue-500 shadow-[0_0_6px_#3b82f6]`}></div>}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Map Layers Selector */}
                    {showMapSelector && (
                        <div className={`glass ${isAndroidAuto ? 'p-8 rounded-[3rem] gap-4' : 'p-4 rounded-3xl gap-2'} flex flex-col border border-white/5 animate-in slide-in-from-bottom-10 fade-in duration-300 shadow-2xl pointer-events-auto mx-2 mb-2`} style={{ background: theme === 'dark' ? 'rgba(10, 10, 10, 0.7)' : 'rgba(255, 255, 255, 0.7)' }}>
                            <div className="flex items-center justify-between mb-2 px-1">
                                <p className={`${isAndroidAuto ? 'text-[14px]' : 'text-[10px]'} font-black uppercase tracking-widest text-blue-500`}>Tipo de Mapa</p>
                                <button onClick={() => setShowMapSelector(false)} className="p-1 rounded-full hover:bg-white/10"><ArrowUp size={isAndroidAuto ? 20 : 14} className="rotate-180 text-gray-400" /></button>
                            </div>
                            <div className={`grid grid-cols-2 ${isAndroidAuto ? 'gap-4' : 'gap-2'}`}>
                                {Object.keys(TILE_LAYERS).map(type => (
                                    <button
                                        key={type}
                                        onClick={() => { setMapType(type as any); setShowMapSelector(false); }}
                                        className={`${isAndroidAuto ? 'px-6 py-5 text-[14px]' : 'px-4 py-3 text-[10px]'} rounded-xl font-black uppercase tracking-wide transition-all border ${mapType === type ? 'bg-blue-500/20 text-blue-500 border-blue-500/30' : 'text-gray-400 border-transparent hover:bg-white/5 hover:text-gray-300'}`}
                                    >
                                        {type}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* The DOCK - Enhanced for Android Auto with better accessibility */}
                    <div className={`glass ${isAndroidAuto ? 'h-24 rounded-[3rem]' : 'h-16 rounded-[2.5rem]'} px-4 flex items-center justify-between pointer-events-auto shadow-2xl border border-white/5 backdrop-blur-2xl`} style={{ background: theme === 'dark' ? 'rgba(15, 15, 15, 0.75)' : 'rgba(255, 255, 255, 0.75)' }}>
                        <button
                            onClick={() => { if (startPos && mapRef.current) mapRef.current.flyTo(startPos, 16, { animate: true, duration: 1.5 }); }}
                            className={`${isAndroidAuto ? 'w-16 h-16' : 'w-12 h-12'} rounded-full flex items-center justify-center transition-all ${startPos ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'bg-gray-500/10 text-gray-400'}`}
                            title={isAndroidAuto ? "Centrar ubicación" : "Centrar ubicación"}
                        >
                            <Compass size={isAndroidAuto ? 28 : 22} className={startPos ? 'animate-pulse-slow' : ''} />
                        </button>

                        <div className="w-[1px] h-8 bg-gray-500/20 mx-1"></div>

                        <button
                            onClick={() => { setShowFilters(!showFilters); setShowMapSelector(false); }}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 h-full rounded-2xl transition-all ${showFilters ? 'bg-white/5' : 'hover:bg-white/5'}`}
                            title={isAndroidAuto ? "Filtrar incidencias" : "Filtrar incidencias"}
                        >
                            <Filter size={isAndroidAuto ? 28 : 20} className={activeFilters.length > 0 ? 'text-blue-500' : 'text-gray-400'} />
                            {isAndroidAuto && activeFilters.length > 0 && (
                                <span className="text-[8px] font-bold text-blue-500 bg-blue-500/20 px-1.5 py-0.5 rounded-full">
                                    {activeFilters.length}
                                </span>
                            )}
                            {!isAndroidAuto && <span className="text-[9px] font-bold uppercase text-gray-500 tracking-wide">Filtros</span>}
                        </button>

                        <button
                            onClick={() => { setShowMapSelector(!showMapSelector); setShowFilters(false); }}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 h-full rounded-2xl transition-all ${showMapSelector ? 'bg-white/5' : 'hover:bg-white/5'}`}
                            title={isAndroidAuto ? "Cambiar mapa" : "Cambiar mapa"}
                        >
                            <Layers size={isAndroidAuto ? 28 : 21} className={showMapSelector ? 'text-blue-500' : 'text-gray-400'} />
                            {!isAndroidAuto && <span className="text-[9px] font-bold uppercase text-gray-500 tracking-wide">Capas</span>}
                        </button>

                        <div className="w-[1px] h-8 bg-gray-500/20 mx-1"></div>

                        <button
                            onClick={onOpenSettings}
                            className={`${isAndroidAuto ? 'w-16 h-16' : 'w-12 h-12'} rounded-full flex items-center justify-center hover:bg-white/10 transition-all text-gray-400 hover:text-blue-500 hover:scale-110`}
                            title={isAndroidAuto ? "Configuración de ruta" : "Configuración de ruta"}
                        >
                            <SlidersHorizontal size={isAndroidAuto ? 28 : 20} />
                        </button>
                    </div>
                </div>
            )}

            {/* Desktop Controls (Legacy/Side) - Mantener visible en PC sin cambios drásticos */}
            <div className="hidden md:block absolute bottom-6 right-6 z-[2000] flex flex-col items-end gap-3">
                {
                    showMapSelector && (
                        <div className="glass p-3 rounded-2xl flex flex-col gap-1.5 border border-white/5 animate-in slide-in-from-right-4 duration-300 shadow-xl" style={{ background: 'rgba(10, 10, 10, 0.85)' }}>
                            {Object.keys(TILE_LAYERS).map(type => <button key={type} onClick={() => { setMapType(type as any); setShowMapSelector(false); }} className={`px-4 py-2 rounded-xl text-[9px] font-medium uppercase tracking-wide transition-all ${mapType === type ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'text-gray-400 hover:bg-white/5 hover:text-gray-300'}`}>{type}</button>)}
                        </div>
                    )
                }
                <button
                    onClick={() => { setShowMapSelector(!showMapSelector); setShowFilters(false); }}
                    className="glass p-3.5 rounded-2xl border border-white/5 shadow-lg hover:scale-105 transition-all backdrop-blur-xl"
                    style={{ background: 'rgba(10, 10, 10, 0.7)' }}
                >
                    <Layers size={20} className={showMapSelector ? 'text-blue-400' : 'text-gray-400'} />
                </button>
                <button
                    onClick={() => { if (startPos && mapRef.current) mapRef.current.flyTo(startPos, 16, { animate: true }); }}
                    className="glass p-3.5 rounded-2xl border border-white/5 shadow-lg hover:scale-105 transition-all backdrop-blur-xl"
                    style={{ background: 'rgba(10, 10, 10, 0.7)' }}
                >
                    <Compass size={20} className={startPos ? 'text-blue-400' : 'text-gray-500'} />
                </button>
            </div>

            <style>{`
                .leaflet-popup-content-wrapper { background: var(--bg-secondary) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color); backdrop-filter: blur(24px); border-radius: 20px !important; padding: 0 !important; }
                .leaflet-popup-tip { background: var(--bg-secondary) !important; border: 1px solid var(--border-color); }
                .leaflet-control-zoom { border: 0 !important; margin-right: 24px !important; margin-bottom: 100px !important; }
                .leaflet-bar a { background-color: rgba(15, 15, 15, 0.8) !important; color: #fff !important; border-bottom: 1px solid rgba(255,255,255,0.1) !important; backdrop-filter: blur(12px); }
                .leaflet-bar a:hover { background-color: #2563eb !important; }
                
                /* CRITICAL: Force route visibility */
                .leaflet-routing-container { display: none !important; } 
                path.leaflet-interactive { stroke-linecap: round; stroke-linejoin: round; }
                /* OSRM Route Lines specific fix */
                .leaflet-overlay-pane svg path { pointer-events: auto; }
                
                /* Ocultar botones desktop en móvil */
                @media (max-width: 768px) {
                    .leaflet-control-zoom { display: none !important; }
                }
                .glass-dock {
                    background: rgba(15, 15, 15, 0.8);
                    backdrop-filter: blur(20px);
                    -webkit-backdrop-filter: blur(20px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
                .animate-pulse-slow { animation: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
            `}</style>

            {/* Conflict Zone Preview */}
            {showConflictPreview && startPos && endPos && (
                <ConflictZonePreview
                    startPos={startPos}
                    endPos={endPos}
                    allBeacons={beacons}
                    allIncidents={dgtIncidents}
                    selectedObstacles={selectedObstacles}
                    onToggleObstacle={handleToggleObstacle}
                    onSelectAll={handleSelectAllObstacles}
                    onSelectNone={handleSelectNoneObstacles}
                    onCalculateRoute={handleCalculateRouteFromPreview}
                    isAndroidAuto={isAndroidAuto}
                    theme={theme}
                />
            )}

            {/* Route Incident Alert */}
            {newIncidentAlert && startPos && (
                <RouteIncidentAlert
                    incident={newIncidentAlert}
                    distanceToIncident={startPos.distanceTo(L.latLng(newIncidentAlert.lat, newIncidentAlert.lon))}
                    onContinue={handleContinueRoute}
                    onRecalculate={handleRecalculateRoute}
                    isAndroidAuto={isAndroidAuto}
                    theme={theme}
                />
            )}
        </div>
    );
}, (prev, next) => {
    // Custom comparison for performance if needed, but standard deep check usually fine for these props
    return prev.beacons === next.beacons &&
        prev.dgtIncidents === next.dgtIncidents &&
        prev.destination === next.destination &&
        prev.theme === next.theme &&
        prev.radius === next.radius &&
        prev.mapType === next.mapType &&
        prev.activeFilters === next.activeFilters &&
        prev.isSettingRadius === next.isSettingRadius &&
        prev.routePrefs === next.routePrefs &&
        prev.onOpenSettings === next.onOpenSettings &&
        prev.isAndroidAuto === next.isAndroidAuto;
});

export default Map;
