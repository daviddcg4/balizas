import { useEffect, useState, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import L from 'leaflet';
import 'leaflet-routing-machine';
import type { Beacon } from '../services/api';
import {
    MapPin, Compass, Navigation as NavIcon, Smartphone, Layers, Save, Zap, Filter, Play, StopCircle, ArrowUp, ArrowUpRight, ArrowUpLeft, AlertTriangle, Shield,
    Construction, Car, Info
} from 'lucide-react';
import { type DgtIncident } from '../services/dgtService';
import { renderToString } from 'react-dom/server';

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

const createBeaconIcon = (isActive: boolean) => {
    const iconHtml = renderToString(
        isActive
            ? <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-20 scale-[1.8]"></div>
                <div className="absolute inset-0 bg-red-600/30 rounded-full blur-md opacity-30"></div>
                <div className="relative bg-red-600 p-2.5 rounded-full border-2 border-white/80 shadow-[0_0_15px_rgba(220,38,38,0.5)] flex items-center justify-center transform hover:scale-110 transition-transform">
                    <AlertTriangle size={18} className="text-white fill-white/10" />
                </div>
            </div>
            : <div className="relative flex items-center justify-center">
                <div className="relative bg-slate-700 p-2 rounded-full border-2 border-white/40 shadow-xl flex items-center justify-center opacity-80 grayscale-[0.5] hover:grayscale-0 hover:scale-110 transition-all">
                    <Zap size={14} className="text-white/60" />
                </div>
            </div>
    );

    return new L.DivIcon({
        className: 'custom-beacon-icon',
        html: iconHtml,
        iconSize: isActive ? [40, 40] : [30, 30],
        iconAnchor: isActive ? [20, 20] : [15, 15],
    });
};

const userIcon = new L.DivIcon({
    className: 'user-location-icon',
    html: `<div class="relative w-6 h-6"><div class="absolute inset-0 bg-blue-500 rounded-full animate-pulse blur-sm opacity-60"></div><div class="relative bg-blue-600 w-6 h-6 rounded-full border-2 border-white shadow-2xl flex items-center justify-center"><div class="w-2 h-2 bg-white rounded-full"></div></div></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
});

const destIcon = new L.DivIcon({
    className: 'destination-icon',
    html: `<div class="relative w-8 h-8"><div class="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-40"></div><div class="relative bg-emerald-600 w-8 h-8 rounded-full border-2 border-white shadow-[0_0_20px_rgba(16,185,129,0.5)] flex items-center justify-center"><div class="w-2.5 h-2.5 bg-white rounded-full"></div></div></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
});

const createIncidentIcon = (cause: string, severity: string) => {
    const isHigh = severity.toLowerCase() === 'high' || severity.toLowerCase() === 'blocking';
    const isStoppedVehicle = cause.toLowerCase().includes('detenido') ||
        cause.toLowerCase().includes('avería') ||
        cause.toLowerCase().includes('breakdown') ||
        cause.toLowerCase().includes('vehicle');

    if (isStoppedVehicle) {
        return createBeaconIcon(true);
    }

    let IconComponent = AlertTriangle;
    let color = 'bg-orange-500';

    const causeLower = cause.toLowerCase();
    if (causeLower.includes('work') || causeLower.includes('maintenance')) {
        IconComponent = Construction;
        color = 'bg-amber-600';
    } else if (causeLower.includes('accident') || causeLower.includes('collision')) {
        IconComponent = Car;
        color = 'bg-red-600';
    } else if (causeLower.includes('info')) {
        IconComponent = Info;
        color = 'bg-blue-400';
    }

    const iconHtml = renderToString(
        <div className="relative flex items-center justify-center">
            {isHigh && <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-20 scale-[1.6]"></div>}
            <div className={`relative ${color} p-2 rounded-xl border-2 border-white/80 shadow-lg flex items-center justify-center transform hover:scale-110 transition-transform`}>
                <IconComponent size={16} className="text-white" />
            </div>
        </div>
    );

    return new L.DivIcon({
        className: 'custom-incident-icon',
        html: iconHtml,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });
};

interface MapProps {
    beacons: Beacon[];
    dgtIncidents: DgtIncident[];
    destination: [number, number] | null;
    theme: 'light' | 'dark';
    isLoggedIn: boolean;
    onRequestLogin: () => void;
}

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

        sortedAvoids.forEach(point => {
            let found = false;
            for (const cluster of clusters) {
                if (cluster.some(p => p.distanceTo(point) < 3000)) {
                    cluster.push(point);
                    found = true;
                    break;
                }
            }
            if (!found) clusters.push([point]);
        });

        clusters.forEach(cluster => {
            const lat = cluster.reduce((sum, p) => sum + p.lat, 0) / cluster.length;
            const lng = cluster.reduce((sum, p) => sum + p.lng, 0) / cluster.length;
            const centroid = L.latLng(lat, lng);

            const distToStart = start.distanceTo(centroid);
            const distToEnd = end.distanceTo(centroid);

            if (distToStart > 3000 && distToEnd > 3000) {
                const angle = Math.atan2(end.lat - start.lat, end.lng - start.lng);
                const offsetDistance = 0.015 + (cluster.length * 0.005);

                waypoints.push(L.latLng(
                    centroid.lat + Math.cos(angle + Math.PI / 2) * offsetDistance,
                    centroid.lng + Math.sin(angle + Math.PI / 2) * offsetDistance
                ));
            }
        });
    }
    waypoints.push(end);
    return waypoints;
};

const UserLocationMarker = ({ setStartPos, follow }: { setStartPos: (pos: L.LatLng) => void, follow: boolean }) => {
    const map = useMap();
    const [position, setPosition] = useState<L.LatLng | null>(null);

    useEffect(() => {
        const onLocationFound = (e: L.LocationEvent) => {
            setPosition(e.latlng);
            setStartPos(e.latlng);
            if (follow) map.flyTo(e.latlng, map.getZoom(), { animate: true });
        };
        map.locate({ watch: true, enableHighAccuracy: true });
        map.on("locationfound", onLocationFound);
        return () => { map.stopLocate(); map.off("locationfound", onLocationFound); };
    }, [map, follow]);

    return position ? <Marker position={position} icon={userIcon}><Popup className="custom-popup">Tu ubicación</Popup></Marker> : null;
};

const RoutingControl = ({ start, end, avoids, beacons, dgtIncidents, onRoutesFound, selectedRouteIndex, onRouteSelected }: any) => {
    const map = useMap();
    const routingControlRef = useRef<any>(null);

    useEffect(() => {
        if (!map || !start || !end) return;
        if (routingControlRef.current) map.removeControl(routingControlRef.current);

        const waypoints = calculateWaypoints(start, end, avoids);

        const control = (L as any).Routing.control({
            waypoints,
            lineOptions: {
                styles: [{ color: avoids.length > 0 ? '#10b981' : '#3b82f6', weight: 8, opacity: 0.8 }],
                addWaypoints: false,
                extendToWaypoints: true,
                missingRouteTolerance: 100
            },
            showAlternatives: true,
            altLineOptions: {
                styles: [{ color: '#6366f1', weight: 6, opacity: 0.3 }],
                addWaypoints: false
            },
            createMarker: () => null,
            addWaypoints: false,
            fitSelectedRoutes: false,
            router: (L as any).Routing.osrmv1({
                serviceUrl: 'https://router.project-osrm.org/route/v1',
                useHints: false
            })
        }).addTo(map);

        control.on('routesfound', (e: any) => {
            const activeBeacons = beacons.filter((b: any) => b.active);
            const routesData = e.routes.map((route: any, index: number) => {
                const nearBeacons = activeBeacons.filter((b: any) =>
                    route.coordinates.some((coord: any) => map.distance([coord.lat, coord.lng], [b.lat, b.lon]) < 800)
                );
                const nearIncidents = dgtIncidents.filter((inc: DgtIncident) =>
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

            // Sort by index but we will identify the best one in the UI
            onRoutesFound(routesData);
        });

        control.on('routeselected', (e: any) => {
            if (e.route) {
                const routesArray = control._routes || [];
                const idx = routesArray.findIndex((r: any) => r === e.route);
                if (idx !== -1) onRouteSelected(idx);
            }
        });

        routingControlRef.current = control;
        return () => { if (routingControlRef.current) map.removeControl(routingControlRef.current); };
    }, [map, start, end, avoids.length, beacons, dgtIncidents]);

    useEffect(() => {
        if (routingControlRef.current) {
            try {
                const currentIdx = routingControlRef.current._selectedRouteIndex;
                if (currentIdx !== selectedRouteIndex) {
                    routingControlRef.current.selectRoute(routingControlRef.current.getPlan().getWaypoints(), selectedRouteIndex);
                }
            } catch (e) { }
        }
    }, [selectedRouteIndex]);

    return null;
};

const MapEvents = ({ setMap }: { setMap: (map: L.Map) => void }) => {
    const map = useMap();
    useEffect(() => {
        setMap(map);
    }, [map, setMap]);
    return null;
};

const Map = ({ beacons, dgtIncidents, destination, theme, isLoggedIn, onRequestLogin }: MapProps) => {
    console.log("Map rendering with:", { beaconsCount: beacons.length, incidentsCount: dgtIncidents.length });
    const [startPos, setStartPos] = useState<L.LatLng | null>(null);
    const [endPos, setEndPos] = useState<L.LatLng | null>(null);
    const [avoidPoints, setAvoidPoints] = useState<L.LatLng[]>([]);
    const [availableRoutes, setAvailableRoutes] = useState<RouteInfo[]>([]);
    const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
    const [showNavSelector, setShowNavSelector] = useState(false);
    const [mapType, setMapType] = useState<keyof typeof TILE_LAYERS>('dark');
    const [showMapSelector, setShowMapSelector] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [activeFilters, setActiveFilters] = useState<string[]>(['accident', 'work', 'general']);
    const [isNavigating, setIsNavigating] = useState(false);
    const [showRisksForRoute, setShowRisksForRoute] = useState<number | null>(null);
    const mapRef = useRef<L.Map | null>(null);

    const focusOnPoint = (lat: number, lon: number) => {
        if (mapRef.current) {
            mapRef.current.flyTo([lat, lon], 14, { animate: true, duration: 1.5 });
        }
    };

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
    useEffect(() => {
        if (destination) {
            setEndPos(L.latLng(destination[0], destination[1]));
            setAvoidPoints([]); setSelectedRouteIndex(0); setAvailableRoutes([]); setIsNavigating(false);
            setShowRisksForRoute(null);
        }
    }, [destination]);

    const handleToggleAvoid = (beacon: Beacon) => {
        const latlng = L.latLng(beacon.lat, beacon.lon);
        setAvoidPoints(prev => {
            const exists = prev.find(p => p.lat === latlng.lat && p.lng === latlng.lng);
            if (exists) return prev.filter(p => p.lat !== latlng.lat || p.lng !== latlng.lng);
            return [...prev, latlng];
        });
    };

    const handleAutoAvoid = () => {
        if (!currentRoute) return;

        const highPriorityRisks = [
            ...currentRoute.nearBeacons,
            ...currentRoute.nearIncidents.filter(inc => inc.severity === 'high' || inc.severity === 'blocking' || getIncidentCategory(inc.cause) === 'detenido')
        ].slice(0, 4);

        if (highPriorityRisks.length > 0) {
            setAvoidPoints(highPriorityRisks.map(r => L.latLng(r.lat, r.lon)));
        } else if (endPos) {
            const riskyBeacons = beacons.filter(b => b.active && L.latLng(b.lat, b.lon).distanceTo(endPos) < 10000).slice(0, 2);
            setAvoidPoints(riskyBeacons.map(b => L.latLng(b.lat, b.lon)));
        }
    };

    const openExternalNav = (app: 'google' | 'apple' | 'waze') => {
        if (!endPos || !startPos) return;
        const wps = calculateWaypoints(startPos, endPos, avoidPoints);
        const destination = wps[wps.length - 1];
        const intermediates = wps.slice(1, -1);

        let url = '';
        if (app === 'google') {
            const wpString = intermediates.map(p => `${p.lat},${p.lng}`).join('|');
            url = `https://www.google.com/maps/dir/?api=1&origin=${startPos.lat},${startPos.lng}&destination=${destination.lat},${destination.lng}&waypoints=${wpString}&travelmode=driving`;
        } else if (app === 'apple') {
            url = `http://maps.apple.com/?saddr=${startPos.lat},${startPos.lng}&daddr=${destination.lat},${destination.lng}&dirflg=d`;
        } else if (app === 'waze') {
            url = `https://www.waze.com/ul?ll=${destination.lat},${destination.lng}&navigate=yes`;
        }

        window.open(url, '_blank');
        setShowNavSelector(false);
    };

    const currentRoute = availableRoutes[selectedRouteIndex];
    const firstInstruction = currentRoute?.instructions?.[0];

    return (
        <div className="w-full h-full relative text-black dark:text-white">
            <MapContainer center={[40.41, -3.70]} zoom={6} className="w-full h-full" zoomControl={false}>
                <MapEvents setMap={(map) => { mapRef.current = map; }} />
                <TileLayer url={TILE_LAYERS[mapType]} attribution="&copy; OpenStreetMap" />
                <UserLocationMarker setStartPos={setStartPos} follow={isNavigating} />
                {endPos && <Marker position={endPos} icon={destIcon}><Popup className="custom-popup">Destino</Popup></Marker>}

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

                <RoutingControl
                    start={startPos}
                    end={endPos}
                    avoids={avoidPoints}
                    beacons={beacons}
                    dgtIncidents={filteredIncidents}
                    onRoutesFound={setAvailableRoutes}
                    selectedRouteIndex={selectedRouteIndex}
                    onRouteSelected={(idx: number) => setSelectedRouteIndex(idx)}
                />

                {filteredIncidents.map((incident: DgtIncident) => {
                    const isAvoiding = avoidPoints.some(p => p.lat === incident.lat && p.lng === incident.lon);
                    const isStoppedVehicle = getIncidentCategory(incident.cause) === 'detenido';

                    return (
                        <Marker key={incident.id} position={[incident.lat, incident.lon]} icon={createIncidentIcon(incident.cause, incident.severity)}>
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

                {beacons.map(beacon => {
                    const isAvoiding = avoidPoints.some(p => p.lat === beacon.lat && p.lng === beacon.lon);
                    return (
                        <Marker key={beacon.id} position={[beacon.lat, beacon.lon]} icon={createBeaconIcon(beacon.active)}>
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
                <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[3000] w-[90%] max-w-md animate-in slide-in-from-top-12 duration-500">
                    <div className="glass-deep p-6 rounded-[32px] border-2 border-blue-500/30 shadow-2xl flex items-center gap-6">
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/10">{firstInstruction?.text.includes('izquierda') ? <ArrowUpLeft size={36} className="text-blue-400" /> : firstInstruction?.text.includes('derecha') ? <ArrowUpRight size={36} className="text-blue-400" /> : <ArrowUp size={36} className="text-white" />}</div>
                        <div className="flex-1">
                            <p className="text-[10px] font-black uppercase text-blue-400 mb-1">Maniobra</p>
                            <h2 className="text-xl font-black text-white leading-tight">{firstInstruction?.text || 'Siga la ruta'}</h2>
                        </div>
                    </div>
                    <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-sm px-4">
                        <div className="glass p-5 rounded-[28px] border border-white/10 flex items-center justify-between shadow-3xl">
                            <div className="text-center"><p className="text-[9px] uppercase font-bold text-gray-500">Tiempo</p><p className="text-lg font-black text-white">{Math.round(currentRoute.summary.totalTime / 60)} min</p></div>
                            <button onClick={() => setIsNavigating(false)} className="w-14 h-14 bg-red-500 rounded-full flex items-center justify-center shadow-xl active:scale-90 transition-all"><StopCircle size={28} className="text-white" /></button>
                            <div className="text-center"><p className="text-[9px] uppercase font-bold text-gray-500">Distancia</p><p className="text-lg font-black text-white">{(currentRoute.summary.totalDistance / 1000).toFixed(1)} km</p></div>
                        </div>
                    </div>
                </div>
            )}

            {!isNavigating && availableRoutes.length > 0 && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[2000] w-[95%] max-w-md animate-in slide-in-from-bottom-6 duration-500">
                    <div className="glass p-5 rounded-[36px] shadow-3xl border border-white/10 flex flex-col gap-4">
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-500 rounded-xl"><NavIcon size={18} className="text-white" /></div>
                                <h4 className="text-sm font-black" style={{ color: 'var(--text-primary)' }}>Ruta Inteligente</h4>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={handleAutoAvoid} className="p-2.5 rounded-xl bg-orange-500/10 text-orange-500 border border-orange-500/20" title="Auto-Evitar riesgos cercanos"><Filter size={18} /></button>
                                <button onClick={() => { if (!isLoggedIn) onRequestLogin(); else alert('Ruta guardada'); }} className="p-2.5 rounded-xl bg-white/5 text-emerald-500 border border-emerald-500/10"><Save size={18} /></button>
                                <button onClick={() => setShowNavSelector(!showNavSelector)} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-black text-[10px] uppercase shadow-xl flex items-center gap-2">
                                    <Play size={16} fill="white" /> Navegar
                                </button>
                                <button onClick={() => { setEndPos(null); setAvailableRoutes([]); }} className="p-2 text-gray-400 hover:text-red-400"><Zap size={18} /></button>
                            </div>
                        </div>

                        {showNavSelector && (
                            <div className="bg-black/20 dark:bg-white/5 rounded-3xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 border border-white/10 animate-in zoom-in-95 duration-300">
                                <button onClick={() => { setIsNavigating(true); setShowNavSelector(false); }} className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-white/10 transition-all border border-blue-500/30 group">
                                    <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center p-2 shadow-lg group-hover:scale-110 transition-transform"><NavIcon size={20} className="text-white" /></div>
                                    <span className="text-[9px] font-black uppercase text-gray-400">ESTA APP</span>
                                </button>
                                <button onClick={() => openExternalNav('google')} className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-white/10 transition-all border border-white/5 group">
                                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center p-2 shadow-lg group-hover:scale-110 transition-transform"><img src="https://www.google.com/s2/favicons?domain=maps.google.com&sz=64" alt="G" className="w-full" /></div>
                                    <span className="text-[9px] font-black uppercase text-gray-400">GOOGLE</span>
                                </button>
                                <button onClick={() => openExternalNav('waze')} className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-white/10 transition-all border border-white/5 group">
                                    <div className="w-10 h-10 rounded-full bg-[#33CCFF] flex items-center justify-center p-2 shadow-lg group-hover:scale-110 transition-transform"><img src="https://www.google.com/s2/favicons?domain=waze.com&sz=64" alt="W" className="w-full" /></div>
                                    <span className="text-[9px] font-black uppercase text-gray-400">WAZE</span>
                                </button>
                                <button onClick={() => openExternalNav('apple')} className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-white/10 transition-all border border-white/5 group">
                                    <div className="w-10 h-10 rounded-full bg-black/50 flex items-center justify-center p-2 shadow-lg group-hover:scale-110 transition-transform"><Smartphone size={20} className="text-white" /></div>
                                    <span className="text-[9px] font-black uppercase text-gray-400">APPLE</span>
                                </button>
                            </div>
                        )}

                        <div className="flex flex-col gap-2 max-h-56 overflow-y-auto no-scrollbar">
                            {availableRoutes.sort((a, b) => a.safetyScore - b.safetyScore).map((route, i) => {
                                const isBest = i === 0;
                                const hasRisks = route.beaconsCount + route.incidentsCount > 0;

                                return (
                                    <div key={route.index} className="flex flex-col gap-2">
                                        <button
                                            onClick={() => setSelectedRouteIndex(route.index)}
                                            className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-between ${selectedRouteIndex === route.index ? (hasRisks ? 'bg-red-500/10 border-red-500/30' : 'bg-emerald-500/10 border-emerald-500/30') : 'bg-white/5 border-white/5 opacity-60'}`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <Compass size={20} className={hasRisks ? 'text-red-500' : 'text-emerald-500'} />
                                                <div className="text-left">
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-xs font-black" style={{ color: 'var(--text-primary)' }}>
                                                            Alternativa {route.index + 1}
                                                        </p>
                                                        {isBest && !hasRisks && <span className="text-[8px] bg-emerald-500 text-white px-1.5 py-0.5 rounded-md font-black italic">ÓPTIMA</span>}
                                                    </div>
                                                    <p className="text-[10px] opacity-60">{(route.summary.totalDistance / 1000).toFixed(1)} km · {Math.round(route.summary.totalTime / 60)} min</p>
                                                </div>
                                            </div>
                                            {hasRisks ? (
                                                <div onClick={(e) => { e.stopPropagation(); setShowRisksForRoute(showRisksForRoute === route.index ? null : route.index); }} className="bg-red-500/15 px-3 py-1.5 rounded-xl border border-red-500/30 text-red-500 text-[9px] font-black uppercase flex items-center gap-1.5 hover:bg-red-500/25 transition-colors cursor-pointer">
                                                    <AlertTriangle size={12} /> {route.beaconsCount + route.incidentsCount} Riesgos
                                                </div>
                                            ) : (
                                                <div className="bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/30 text-emerald-500 text-[9px] font-black uppercase flex items-center gap-1.5">
                                                    <Shield size={12} /> Segura
                                                </div>
                                            )}
                                        </button>

                                        {showRisksForRoute === route.index && (route.nearBeacons.length > 0 || route.nearIncidents.length > 0) && (
                                            <div className="bg-white/5 rounded-2xl p-4 border border-white/5 animate-in slide-in-from-top-2 duration-300 ml-4 space-y-3">
                                                <p className="text-[9px] font-black uppercase text-gray-500 px-1 mb-2 tracking-widest">Incidentes detectados en trayectoria</p>

                                                {[...route.nearBeacons, ...route.nearIncidents].map((item: any) => {
                                                    const isBeacon = 'imei' in item;
                                                    const isAvoiding = avoidPoints.some(p => p.lat === item.lat && p.lng === item.lng);
                                                    const category = isBeacon ? 'detenido' : getIncidentCategory(item.cause);

                                                    return (
                                                        <div
                                                            key={item.id}
                                                            onMouseEnter={() => focusOnPoint(item.lat, item.lon)}
                                                            className={`group flex items-center justify-between p-3 rounded-2xl transition-all border ${isAvoiding ? 'bg-red-500/10 border-red-500/20' : 'bg-white/5 border-white/5 hover:border-white/20'}`}
                                                        >
                                                            <div className="flex items-center gap-3 overflow-hidden">
                                                                <div className={`w-2 h-2 rounded-full shrink-0 ${category === 'detenido' || category === 'accident' ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 'bg-orange-500'}`}></div>
                                                                <div className="flex flex-col min-w-0">
                                                                    <span className="text-[11px] font-black text-white/90 truncate">{item.road} - {isBeacon ? 'BALIZA V16' : item.cause}</span>
                                                                    <span className="text-[8px] uppercase font-bold text-gray-500">PK {item.pk || 'N/A'}</span>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    if (isBeacon) handleToggleAvoid(item);
                                                                    else {
                                                                        const latlng = L.latLng(item.lat, item.lon);
                                                                        setAvoidPoints(prev => {
                                                                            const exists = prev.find(p => p.lat === latlng.lat && p.lng === latlng.lng);
                                                                            if (exists) return prev.filter(p => p.lat !== latlng.lat || p.lng !== latlng.lng);
                                                                            return [...prev, latlng];
                                                                        });
                                                                    }
                                                                }}
                                                                className={`px-3 py-1.5 rounded-xl font-black text-[8px] uppercase transition-all ${isAvoiding ? 'bg-red-500 text-white shadow-lg' : 'bg-white/10 text-gray-400 group-hover:text-white group-hover:bg-white/20'}`}
                                                            >
                                                                {isAvoiding ? 'EVITANDO' : 'EVITAR'}
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {!isNavigating && (
                <div className="absolute bottom-6 right-6 z-[2000] flex flex-col items-end gap-3">
                    {showFilters && (
                        <div className="glass p-3 rounded-[28px] flex flex-col gap-2 border border-white/10 animate-in slide-in-from-right-4 duration-300 min-w-[200px]">
                            <p className="text-[10px] font-black uppercase tracking-widest text-blue-500 px-2 mb-1">Filtrar Incidencias</p>
                            {[
                                { id: 'detenido', label: 'Balizas (Detenidos)', icon: Smartphone, color: 'text-red-500' },
                                { id: 'accident', label: 'Accidentes', icon: Car, color: 'text-red-500' },
                                { id: 'work', label: 'Obras', icon: Construction, color: 'text-amber-500' },
                                { id: 'general', label: 'Otros', icon: AlertTriangle, color: 'text-orange-500' }
                            ].map(filter => (
                                <button
                                    key={filter.id}
                                    onClick={() => setActiveFilters(prev => prev.includes(filter.id) ? prev.filter(f => f !== filter.id) : [...prev, filter.id])}
                                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl transition-all ${activeFilters.includes(filter.id) ? 'bg-white/10 border border-white/10' : 'opacity-40 hover:opacity-100'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <filter.icon size={16} className={filter.color} />
                                        <span className="text-[11px] font-black uppercase tracking-tight">{filter.label}</span>
                                    </div>
                                    <div className={`w-1.5 h-1.5 rounded-full ${activeFilters.includes(filter.id) ? 'bg-blue-500 shadow-[0_0_8px_#3b82f6]' : 'bg-gray-600'}`}></div>
                                </button>
                            ))}
                        </div>
                    )}
                    <button onClick={() => { setShowFilters(!showFilters); setShowMapSelector(false); }} className="glass p-4 rounded-3xl border border-white/10 shadow-2xl hover:scale-105 transition-all"><Filter size={22} className={showFilters ? 'text-blue-500' : 'text-gray-400'} /></button>

                    {showMapSelector && (
                        <div className="glass p-2 rounded-2xl flex flex-col gap-1 border border-white/10 animate-in slide-in-from-right-4 duration-300">
                            {Object.keys(TILE_LAYERS).map(type => <button key={type} onClick={() => { setMapType(type as any); setShowMapSelector(false); }} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest ${mapType === type ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-white/10'}`}>{type}</button>)}
                        </div>
                    )}
                    <button onClick={() => { setShowMapSelector(!showMapSelector); setShowFilters(false); }} className="glass p-4 rounded-3xl border border-white/10 shadow-2xl hover:scale-105 transition-all"><Layers size={22} className={showMapSelector ? 'text-blue-500' : 'text-gray-400'} /></button>
                </div>
            )}

            <style>{`
                .leaflet-popup-content-wrapper { background: var(--bg-secondary) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color); backdrop-filter: blur(24px); border-radius: 20px !important; padding: 0 !important; }
                .leaflet-routing-container { display: none !important; }
                .leaflet-popup-tip { background: var(--bg-secondary) !important; }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .custom-beacon-icon, .custom-incident-icon { background: transparent !important; border: none !important; }
            `}</style>
        </div>
    );
};

export default Map;
