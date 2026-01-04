import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import L from 'leaflet';
import 'leaflet-routing-machine';
import type { Beacon } from '../services/api';
import { MapPin, Shield, Navigation as NavIcon, Compass, AlertTriangle, ChevronRight, Zap, ExternalLink, Smartphone, Layers, Save } from 'lucide-react';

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

// Custom Icon for Active Beacons
const activeIcon = new L.DivIcon({
    className: 'custom-div-icon',
    html: `<div class="relative w-4 h-4">
            <div class="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-75"></div>
            <div class="relative bg-red-500 w-4 h-4 rounded-full border-2 border-white shadow-[0_0_10px_#ef4444]"></div>
           </div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
});

const recentIcon = new L.DivIcon({
    className: 'custom-div-icon',
    html: `<div class="relative w-3 h-3">
            <div class="bg-blue-500 w-3 h-3 rounded-full border-2 border-white shadow-lg"></div>
           </div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
});

const userIcon = new L.DivIcon({
    className: 'user-location-icon',
    html: `<div class="relative w-4 h-4">
            <div class="absolute inset-0 bg-blue-500 rounded-full animate-pulse blur-sm"></div>
            <div class="relative bg-blue-600 w-4 h-4 rounded-full border-2 border-white shadow-xl"></div>
           </div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
});

const destIcon = new L.DivIcon({
    className: 'destination-icon',
    html: `<div class="relative w-5 h-5">
            <div class="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-40"></div>
            <div class="relative bg-emerald-600 w-5 h-5 rounded-full border-2 border-white shadow-2xl flex items-center justify-center">
                <div class="w-1.5 h-1.5 bg-white rounded-full"></div>
            </div>
           </div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
});

interface MapProps {
    beacons: Beacon[];
    destination: [number, number] | null;
    theme: 'light' | 'dark';
    isLoggedIn: boolean;
    onRequestLogin: () => void;
}

interface RouteInfo {
    index: number;
    summary: { totalDistance: number; totalTime: number };
    beaconsCount: number;
    coordinates: L.LatLng[];
}

const TILE_LAYERS = {
    dark: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    light: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    satellite: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    terrain: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
};

// Sub-component to handle User Location
const UserLocationMarker = ({ setStartPos }: { setStartPos: (pos: L.LatLng) => void }) => {
    const map = useMap();
    const [position, setPosition] = useState<L.LatLng | null>(null);

    useEffect(() => {
        map.locate().on("locationfound", function (e) {
            setPosition(e.latlng);
            setStartPos(e.latlng);
            map.flyTo(e.latlng, 12);
        });
    }, [map]);

    return position === null ? null : (
        <Marker position={position} icon={userIcon}>
            <Popup className="custom-popup">Tu ubicación actual</Popup>
        </Marker>
    );
};

// Sub-component to handle Routing
const RoutingControl = ({ start, end, avoid, beacons, onRoutesFound, selectedRouteIndex }: {
    start: L.LatLng | null,
    end: L.LatLng | null,
    avoid: L.LatLng | null,
    beacons: Beacon[],
    onRoutesFound: (routes: RouteInfo[]) => void,
    selectedRouteIndex: number
}) => {
    const map = useMap();
    const routingControlRef = useRef<any>(null);

    useEffect(() => {
        if (!map || !start || !end) return;

        if (routingControlRef.current) {
            map.removeControl(routingControlRef.current);
        }

        const waypoints = [start];
        if (avoid) {
            const latDiff = end.lat - start.lat;
            const lngDiff = end.lng - start.lng;
            const length = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
            const perpLat = -lngDiff / length;
            const perpLng = latDiff / length;
            const detourPoint = L.latLng(avoid.lat + perpLat * 0.05, avoid.lng + perpLng * 0.05);
            waypoints.push(detourPoint);
        }
        waypoints.push(end);

        const control = (L as any).Routing.control({
            waypoints: waypoints,
            lineOptions: {
                styles: [{ color: avoid ? '#10b981' : '#3b82f6', weight: 6, opacity: 0.8 }]
            },
            showAlternatives: true,
            altLineOptions: {
                styles: [{ color: '#6366f1', weight: 4, opacity: 0.4 }]
            },
            routeWhileDragging: false,
            createMarker: () => null
        }).addTo(map);

        control.on('routesfound', (e: any) => {
            const routes = e.routes;
            const activeBeacons = beacons.filter(b => b.active);

            const detectedRoutes: RouteInfo[] = routes.map((route: any, index: number) => {
                let beaconCount = 0;
                activeBeacons.forEach(beacon => {
                    const isNear = route.coordinates.some((coord: any) =>
                        map.distance([coord.lat, coord.lng], [beacon.lat, beacon.lon]) < 1000
                    );
                    if (isNear) beaconCount++;
                });

                return {
                    index,
                    summary: route.summary,
                    beaconsCount: beaconCount,
                    coordinates: route.coordinates
                };
            });

            onRoutesFound(detectedRoutes);
        });

        routingControlRef.current = control;

        return () => {
            if (routingControlRef.current) {
                map.removeControl(routingControlRef.current);
            }
        };
    }, [map, start, end, avoid, beacons]);

    useEffect(() => {
        if (routingControlRef.current) {
            try {
                routingControlRef.current.selectRoute(routingControlRef.current.getPlan().getWaypoints(), selectedRouteIndex);
            } catch (e) { }
        }
    }, [selectedRouteIndex]);

    return null;
};

const Map = ({ beacons, destination, theme, isLoggedIn, onRequestLogin }: MapProps) => {
    const [startPos, setStartPos] = useState<L.LatLng | null>(null);
    const [endPos, setEndPos] = useState<L.LatLng | null>(null);
    const [avoidPos, setAvoidPos] = useState<L.LatLng | null>(null);
    const [availableRoutes, setAvailableRoutes] = useState<RouteInfo[]>([]);
    const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
    const [showExtNavOptions, setShowExtNavOptions] = useState(false);
    const [mapType, setMapType] = useState<keyof typeof TILE_LAYERS>('dark');
    const [showMapSelector, setShowMapSelector] = useState(false);

    useEffect(() => {
        setMapType(theme === 'dark' ? 'dark' : 'light');
    }, [theme]);

    useEffect(() => {
        if (destination) {
            setEndPos(L.latLng(destination[0], destination[1]));
            setAvoidPos(null);
            setSelectedRouteIndex(0);
            setAvailableRoutes([]);
        }
    }, [destination]);

    const handleAvoid = (beacon: Beacon) => {
        setAvoidPos(L.latLng(beacon.lat, beacon.lon));
    };

    const handleExport = () => {
        if (!isLoggedIn) {
            onRequestLogin();
            return;
        }
        // Mock export logic
        const selectedRoute = availableRoutes[selectedRouteIndex];
        console.log('Exportando ruta segura...', selectedRoute);
        alert('Ruta optimizada exportada correctamente a tu cuenta.');
    };

    const openExternalNav = (app: 'google' | 'apple' | 'waze') => {
        if (!endPos) return;
        const lat = endPos.lat;
        const lon = endPos.lng;
        let url = '';
        if (app === 'google') url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=driving`;
        else if (app === 'apple') url = `http://maps.apple.com/?daddr=${lat},${lon}&dirflg=d`;
        else if (app === 'waze') url = `https://www.waze.com/ul?ll=${lat},${lon}&navigate=yes`;
        window.open(url, '_blank');
        setShowExtNavOptions(false);
    };

    return (
        <div className="w-full h-full relative text-black dark:text-white">
            <MapContainer
                center={[40.416775, -3.703790]}
                zoom={6}
                className="w-full h-full"
                zoomControl={false}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url={TILE_LAYERS[mapType]}
                />

                <UserLocationMarker setStartPos={setStartPos} />

                {endPos && (
                    <Marker position={endPos} icon={destIcon}>
                        <Popup className="custom-popup">Tu destino</Popup>
                    </Marker>
                )}

                <RoutingControl
                    start={startPos}
                    end={endPos}
                    avoid={avoidPos}
                    beacons={beacons}
                    onRoutesFound={setAvailableRoutes}
                    selectedRouteIndex={selectedRouteIndex}
                />

                {beacons.map((beacon) => (
                    <Marker
                        key={beacon.id}
                        position={[beacon.lat, beacon.lon]}
                        icon={beacon.active ? activeIcon : recentIcon}
                    >
                        <Popup className="custom-popup">
                            <div className="p-3 text-sm min-w-[200px]" style={{ color: 'var(--text-primary)' }}>
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="font-black flex items-center gap-2 text-base tracking-tight uppercase">
                                        <MapPin size={16} className="text-blue-500" /> {beacon.road}
                                    </h3>
                                    {beacon.active && (
                                        <span className="bg-red-500/20 text-red-500 text-[10px] px-2 py-0.5 rounded-full font-black border border-red-500/30 animate-pulse">
                                            LIVE
                                        </span>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    <div className="space-y-0.5">
                                        <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest leading-none">Punto KM</p>
                                        <p className="text-xs font-black">PK {beacon.pk}</p>
                                    </div>
                                    <div className="space-y-0.5 text-right">
                                        <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest leading-none">Sentido</p>
                                        <p className="text-xs font-black">{beacon.direction || 'N/A'}</p>
                                    </div>
                                </div>

                                <button
                                    onClick={() => handleAvoid(beacon)}
                                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] transition-all rounded-xl font-black text-[10px] tracking-widest text-white flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 uppercase"
                                >
                                    <NavIcon size={14} />
                                    Evitar Incidente
                                </button>
                            </div>
                        </Popup>
                    </Marker>
                ))}

                <style>{`
                    .leaflet-popup-content-wrapper {
                        background: var(--bg-secondary) !important;
                        color: var(--text-primary) !important;
                        border: 1px solid var(--border-color);
                        backdrop-filter: blur(24px) saturate(180%);
                        border-radius: 20px !important;
                        padding: 0 !important;
                    }
                    .leaflet-popup-content { margin: 0 !important; }
                    .leaflet-popup-tip { background: var(--bg-secondary) !important; }
                    .leaflet-routing-container { display: none !important; }
                `}</style>
            </MapContainer>

            {/* Map Type Selector - Bottom Right */}
            <div className="absolute bottom-6 right-6 z-[2000] flex flex-col items-end gap-3 pointer-events-auto">
                {showMapSelector && (
                    <div className="glass p-2 rounded-2xl flex flex-col gap-1 animate-in slide-in-from-right-4 duration-300 border border-white/10">
                        {Object.keys(TILE_LAYERS).map((type) => (
                            <button
                                key={type}
                                onClick={() => { setMapType(type as any); setShowMapSelector(false); }}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${mapType === type ? 'bg-blue-600 text-white shadow-lg' : 'hover:bg-white/10 text-gray-400'}`}
                                style={{ color: mapType === type ? 'white' : 'var(--text-secondary)' }}
                            >
                                {type}
                            </button>
                        ))}
                    </div>
                )}
                <button
                    onClick={() => setShowMapSelector(!showMapSelector)}
                    className="glass p-4 rounded-3xl border border-white/10 shadow-2xl hover:scale-105 active:scale-95 transition-all group"
                    style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                >
                    <Layers size={24} className={showMapSelector ? 'text-blue-500' : 'group-hover:text-blue-400 transition-colors'} />
                </button>
            </div>

            {/* Floating Navigation Options Overlay */}
            {availableRoutes.length > 0 && endPos && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[2000] w-[95%] max-w-lg animate-in slide-in-from-bottom-6 duration-500">
                    <div className="glass p-5 rounded-[32px] shadow-3xl flex flex-col gap-4 border border-white/5 relative">
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-500 rounded-lg">
                                    <NavIcon size={18} className="text-white" />
                                </div>
                                <div className="flex flex-col">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 leading-none mb-1">Rutas Disponibles</p>
                                    <p className="text-sm font-black leading-none" style={{ color: 'var(--text-primary)' }}>Trayecto Inteligente</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleExport}
                                    className="p-2.5 rounded-xl bg-white/5 text-emerald-500 hover:bg-emerald-500/10 transition-all border border-emerald-500/10 flex items-center gap-2"
                                >
                                    <Save size={18} />
                                    <span className="text-[10px] font-black uppercase hidden sm:inline">Guardar</span>
                                </button>
                                <button
                                    onClick={() => setShowExtNavOptions(!showExtNavOptions)}
                                    className={`p-2.5 rounded-xl transition-all flex items-center gap-2 ${showExtNavOptions ? 'bg-blue-600 text-white' : 'bg-white/10 text-gray-500 hover:text-white'}`}
                                >
                                    <ExternalLink size={18} />
                                </button>
                                <button onClick={() => { setEndPos(null); setAvailableRoutes([]); }} className="p-2 text-gray-400 hover:text-red-400">
                                    <Zap size={18} />
                                </button>
                            </div>
                        </div>

                        {showExtNavOptions && (
                            <div className="bg-white/5 dark:bg-black/40 backdrop-blur-md rounded-2xl p-3 grid grid-cols-3 gap-3 border border-blue-500/20 animate-in zoom-in-95 duration-300">
                                <button onClick={() => openExternalNav('google')} className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/10 transition-all border border-white/5">
                                    <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center p-1.5 shadow-lg">
                                        <img src="https://www.google.com/s2/favicons?domain=maps.google.com&sz=64" alt="Google" className="w-full h-full object-contain" />
                                    </div>
                                    <span className="text-[9px] font-black uppercase tracking-tighter" style={{ color: 'var(--text-secondary)' }}>Google</span>
                                </button>
                                <button onClick={() => openExternalNav('waze')} className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/10 transition-all border border-white/5">
                                    <div className="w-8 h-8 rounded-full bg-[#33CCFF] flex items-center justify-center p-1.5 shadow-lg">
                                        <img src="https://www.google.com/s2/favicons?domain=waze.com&sz=64" alt="Waze" className="w-full h-full object-contain" />
                                    </div>
                                    <span className="text-[9px] font-black uppercase tracking-tighter" style={{ color: 'var(--text-secondary)' }}>Waze</span>
                                </button>
                                <button onClick={() => openExternalNav('apple')} className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/10 transition-all border border-white/5">
                                    <div className="w-8 h-8 rounded-full bg-white dark:bg-black flex items-center justify-center p-1 shadow-lg">
                                        <Smartphone size={20} className="text-black dark:text-white" />
                                    </div>
                                    <span className="text-[9px] font-black uppercase tracking-tighter" style={{ color: 'var(--text-secondary)' }}>Apple</span>
                                </button>
                            </div>
                        )}

                        <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1 no-scrollbar">
                            {availableRoutes.map((route, i) => (
                                <button
                                    key={i}
                                    onClick={() => setSelectedRouteIndex(i)}
                                    className={`group p-4 rounded-2xl border transition-all flex items-center justify-between ${selectedRouteIndex === i
                                        ? (route.beaconsCount > 0 ? 'bg-red-500/10 border-red-500/50 scale-[1.01]' : 'bg-emerald-500/10 border-emerald-500/50 scale-[1.01]')
                                        : (route.beaconsCount > 0 ? 'bg-red-500/5 border-red-500/10 opacity-70' : 'bg-white/5 border-white/10 opacity-60')
                                        }`}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`p-2 rounded-xl bg-white/5`}>
                                            <Compass size={20} className={route.beaconsCount > 0 ? 'text-red-500' : 'text-emerald-500'} />
                                        </div>
                                        <div className="text-left">
                                            <p className="text-sm font-black" style={{ color: 'var(--text-primary)' }}>Ruta {i + 1} {selectedRouteIndex === i && <span className="text-[10px] text-blue-500 ml-2">●</span>}</p>
                                            <div className="flex items-center gap-3 mt-0.5 opacity-60">
                                                <span className="text-[11px] font-bold">{(route.summary.totalDistance / 1000).toFixed(1)} km</span>
                                                <span className="text-[11px] font-bold">{Math.round(route.summary.totalTime / 60)} min</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        {route.beaconsCount > 0 ? (
                                            <div className="flex items-center gap-1.5 bg-red-500/10 px-3 py-1.5 rounded-full border border-red-500/30">
                                                <AlertTriangle size={12} className="text-red-500" />
                                                <span className="text-[10px] font-black text-red-500 uppercase">{route.beaconsCount} Riesgos</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-1.5 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/30">
                                                <Shield size={12} className="text-emerald-500" />
                                                <span className="text-[10px] font-black text-emerald-500 uppercase tracking-tighter">Segura</span>
                                            </div>
                                        )}
                                        <ChevronRight size={18} className={selectedRouteIndex === i ? 'text-blue-500' : 'text-gray-400'} />
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Map;
