import { memo, useMemo } from 'react';
import { AlertTriangle, Shield, Car, Smartphone, CheckCircle2, Filter } from 'lucide-react';
import type { Beacon } from '../../services/api';
import type { DgtIncident } from '../../services/dgtService';
import L from 'leaflet';

interface ConflictZonePreviewProps {
    startPos: L.LatLng;
    endPos: L.LatLng;
    allBeacons: Beacon[];
    allIncidents: DgtIncident[];
    selectedObstacles: Set<string>;
    onToggleObstacle: (id: string) => void;
    onSelectAll: () => void;
    onSelectNone: () => void;
    onCalculateRoute: () => void;
    isAndroidAuto: boolean;
    theme: 'light' | 'dark';
}

type ObstacleItem = {
    id: string;
    type: 'beacon' | 'incident';
    lat: number;
    lon: number;
    title: string;
    description: string;
    category: string;
    severity?: string;
    distance: number;
};

/**
 * Componente de vista previa de zonas de conflicto
 * Muestra obstáculos detectados cerca de la ruta potencial antes de calcular
 */
const ConflictZonePreview = memo(({
    startPos,
    endPos,
    allBeacons,
    allIncidents,
    selectedObstacles,
    onToggleObstacle,
    onSelectAll,
    onSelectNone,
    onCalculateRoute,
    isAndroidAuto,
    theme
}: ConflictZonePreviewProps) => {

    // Detectar obstáculos en línea directa entre origen y destino (radio de 5km)
    const potentialObstacles = useMemo(() => {
        const obstacles: ObstacleItem[] = [];
        const DETECTION_RADIUS = 5000; // 5km

        // Calcular punto medio
        const midLat = (startPos.lat + endPos.lat) / 2;
        const midLng = (startPos.lng + endPos.lng) / 2;

        // Función para verificar si un punto está cerca de la línea directa
        const isNearDirectLine = (lat: number, lon: number) => {
            // Distancia al punto medio
            const distToMid = Math.sqrt(
                Math.pow((midLat - lat) * 111000, 2) +
                Math.pow((midLng - lon) * 111000 * Math.cos(midLat * Math.PI / 180), 2)
            );
            return distToMid < DETECTION_RADIUS;
        };

        // Añadir balizas activas
        allBeacons
            .filter(b => b.active && isNearDirectLine(b.lat, b.lon))
            .forEach(beacon => {
                obstacles.push({
                    id: `beacon - ${beacon.id} `,
                    type: 'beacon',
                    lat: beacon.lat,
                    lon: beacon.lon,
                    title: beacon.road || 'Baliza',
                    description: 'Baliza V16 activa',
                    category: 'beacon',
                    distance: startPos.distanceTo(L.latLng(beacon.lat, beacon.lon))
                });
            });

        // Añadir incidencias
        allIncidents
            .filter(inc => isNearDirectLine(inc.lat, inc.lon))
            .forEach(incident => {
                const isV16 = incident.cause.toLowerCase().includes('detenido');
                obstacles.push({
                    id: `incident - ${incident.id} `,
                    type: 'incident',
                    lat: incident.lat,
                    lon: incident.lon,
                    title: incident.road,
                    description: incident.description,
                    category: isV16 ? 'v16' : incident.severity === 'high' ? 'high' : 'normal',
                    severity: incident.severity,
                    distance: startPos.distanceTo(L.latLng(incident.lat, incident.lon))
                });
            });

        return obstacles.sort((a, b) => a.distance - b.distance);
    }, [startPos, endPos, allBeacons, allIncidents]);

    const stats = useMemo(() => {
        const v16Count = potentialObstacles.filter(o => o.category === 'v16').length;
        const beaconCount = potentialObstacles.filter(o => o.type === 'beacon').length;
        const highSeverityCount = potentialObstacles.filter(o => o.category === 'high').length;
        const normalCount = potentialObstacles.filter(o => o.category === 'normal').length;
        const selectedCount = selectedObstacles.size;

        return { v16Count, beaconCount, highSeverityCount, normalCount, selectedCount, total: potentialObstacles.length };
    }, [potentialObstacles, selectedObstacles]);

    const getIcon = (category: string) => {
        switch (category) {
            case 'v16': return Smartphone;
            case 'beacon': return Shield;
            case 'high': return AlertTriangle;
            default: return Car;
        }
    };

    const getColor = (category: string) => {
        switch (category) {
            case 'v16': return 'text-red-500';
            case 'beacon': return 'text-orange-500';
            case 'high': return 'text-red-400';
            default: return 'text-yellow-500';
        }
    };

    // Handler para toggle de categoría completa
    const handleToggleCategory = (category: string) => {
        const categoryObstacles = potentialObstacles.filter(o => o.category === category);
        const allSelected = categoryObstacles.every(o => selectedObstacles.has(o.id));

        categoryObstacles.forEach(obstacle => {
            if (allSelected) {
                // Si todos están seleccionados, deseleccionar todos
                if (selectedObstacles.has(obstacle.id)) {
                    onToggleObstacle(obstacle.id);
                }
            } else {
                // Si no todos están seleccionados, seleccionar todos
                if (!selectedObstacles.has(obstacle.id)) {
                    onToggleObstacle(obstacle.id);
                }
            }
        });
    };

    const isCategorySelected = (category: string) => {
        const categoryObstacles = potentialObstacles.filter(o => o.category === category);
        if (categoryObstacles.length === 0) return false;
        return categoryObstacles.every(o => selectedObstacles.has(o.id));
    };

    const isCategoryPartiallySelected = (category: string) => {
        const categoryObstacles = potentialObstacles.filter(o => o.category === category);
        if (categoryObstacles.length === 0) return false;
        const selectedInCategory = categoryObstacles.filter(o => selectedObstacles.has(o.id)).length;
        return selectedInCategory > 0 && selectedInCategory < categoryObstacles.length;
    };

    if (potentialObstacles.length === 0) {
        // No hay obstáculos, calcular directamente
        onCalculateRoute();
        return null;
    }

    return (
        <div className="absolute inset-0 z-[3500] flex items-end justify-center pointer-events-none">
            <div
                className={`w - full ${isAndroidAuto ? 'max-h-[75%] p-8' : 'max-h-[70%] p-5'} pointer - events - auto animate -in slide -in -from - bottom - 12 duration - 500`}
                style={{
                    background: theme === 'dark'
                        ? 'linear-gradient(to top, rgba(10, 10, 10, 0.98), rgba(10, 10, 10, 0.95))'
                        : 'linear-gradient(to top, rgba(255, 255, 255, 0.98), rgba(255, 255, 255, 0.95))',
                    backdropFilter: 'blur(20px)'
                }}
            >
                {/* Header */}
                <div className="mb-3">
                    <h2 className={`${isAndroidAuto ? 'text-2xl mb-1' : 'text-lg mb-0.5'} font - black uppercase`} style={{ color: theme === 'dark' ? '#fff' : '#0f172a' }}>
                        ⚠️ Obstáculos en Ruta
                    </h2>
                    <p className={`${isAndroidAuto ? 'text-sm' : 'text-xs'} opacity - 70`} style={{ color: theme === 'dark' ? '#d1d5db' : '#4b5563' }}>
                        {stats.total} detectados • {stats.selectedCount} seleccionados para evitar
                    </p>
                </div>

                {/* Category Filters */}
                <div className={`grid grid - cols - 4 ${isAndroidAuto ? 'gap-2 mb-4' : 'gap-1.5 mb-3'} `}>
                    {[
                        { category: 'v16', label: 'V16', count: stats.v16Count, icon: Smartphone, color: 'red' },
                        { category: 'beacon', label: 'Balizas', count: stats.beaconCount, icon: Shield, color: 'orange' },
                        { category: 'high', label: 'Alta', count: stats.highSeverityCount, icon: AlertTriangle, color: 'yellow' },
                        { category: 'normal', label: 'Otros', count: stats.normalCount, icon: Car, color: 'blue' }
                    ].map(cat => {
                        const Icon = cat.icon;
                        const isSelected = isCategorySelected(cat.category);
                        const isPartial = isCategoryPartiallySelected(cat.category);
                        const isDisabled = cat.count === 0;

                        return (
                            <button
                                key={cat.category}
                                onClick={() => !isDisabled && handleToggleCategory(cat.category)}
                                disabled={isDisabled}
                                className={`${isAndroidAuto ? 'p-3' : 'p-2'} rounded - xl transition - all border - 2 ${isDisabled
                                    ? 'opacity-30 cursor-not-allowed'
                                    : isSelected
                                        ? `bg-${cat.color}-500/20 border-${cat.color}-500/50`
                                        : isPartial
                                            ? `bg-${cat.color}-500/10 border-${cat.color}-500/30`
                                            : 'border-transparent hover:bg-white/5'
                                    } `}
                                style={{
                                    background: !isDisabled && !isSelected && !isPartial ? (theme === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.03)') : undefined
                                }}
                            >
                                <div className="flex items-center justify-center gap-1.5 mb-1">
                                    <Icon size={isAndroidAuto ? 20 : 16} className={`text - ${cat.color} -500`} />
                                    {isSelected && <CheckCircle2 size={isAndroidAuto ? 16 : 12} className={`text - ${cat.color} -500`} />}
                                    {isPartial && <div className={`${isAndroidAuto ? 'w-2 h-2' : 'w-1.5 h-1.5'} rounded - full bg - ${cat.color} -500`} />}
                                </div>
                                <p className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font - black text - ${cat.color} -500`}>{cat.count}</p>
                                <p className={`${isAndroidAuto ? 'text-[10px]' : 'text-[9px]'} uppercase font - bold opacity - 60`} style={{ color: theme === 'dark' ? '#9ca3af' : '#6b7280' }}>
                                    {cat.label}
                                </p>
                            </button>
                        );
                    })}
                </div>

                {/* Obstacle List */}
                <div className={`${isAndroidAuto ? 'max-h-[320px] mb-4' : 'max-h-[240px] mb-3'} overflow - y - auto space - y - 1.5 pr - 1`}>
                    {potentialObstacles.map(obstacle => {
                        const Icon = getIcon(obstacle.category);
                        const isSelected = selectedObstacles.has(obstacle.id);

                        return (
                            <button
                                key={obstacle.id}
                                onClick={() => onToggleObstacle(obstacle.id)}
                                className={`w - full ${isAndroidAuto ? 'p-3' : 'p-2.5'} rounded - lg border transition - all text - left flex items - center gap - 2.5 ${isSelected
                                    ? 'bg-blue-500/15 border-blue-500/40'
                                    : 'border-transparent hover:bg-white/5'
                                    } `}
                                style={{ background: !isSelected ? (theme === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)') : undefined }}
                            >
                                <Icon size={isAndroidAuto ? 20 : 16} className={getColor(obstacle.category)} />
                                <div className="flex-1 min-w-0">
                                    <p className={`${isAndroidAuto ? 'text-sm' : 'text-xs'} font - bold truncate`} style={{ color: theme === 'dark' ? '#fff' : '#0f172a' }}>
                                        {obstacle.title}
                                    </p>
                                    <p className={`${isAndroidAuto ? 'text-[11px]' : 'text-[10px]'} opacity - 60 truncate`} style={{ color: theme === 'dark' ? '#9ca3af' : '#6b7280' }}>
                                        {(obstacle.distance / 1000).toFixed(1)} km • {obstacle.description}
                                    </p>
                                </div>
                                {isSelected ? (
                                    <CheckCircle2 size={isAndroidAuto ? 20 : 16} className="text-blue-500 flex-shrink-0" />
                                ) : (
                                    <div className={`${isAndroidAuto ? 'w-5 h-5' : 'w-4 h-4'} rounded - full border - 2 border - gray - 400 flex - shrink - 0`} />
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Quick Actions */}
                <div className={`grid grid - cols - 2 ${isAndroidAuto ? 'gap-2 mb-3' : 'gap-1.5 mb-2'} `}>
                    <button
                        onClick={onSelectAll}
                        className={`${isAndroidAuto ? 'py-2.5 text-xs' : 'py-2 text-[10px]'} rounded - lg font - bold uppercase bg - orange - 500 / 15 text - orange - 500 hover: bg - orange - 500 / 25 transition - all border border - orange - 500 / 30`}
                    >
                        Seleccionar Todos
                    </button>
                    <button
                        onClick={onSelectNone}
                        className={`${isAndroidAuto ? 'py-2.5 text-xs' : 'py-2 text-[10px]'} rounded - lg font - bold uppercase bg - gray - 500 / 15 text - gray - 400 hover: bg - gray - 500 / 25 transition - all border border - gray - 500 / 30`}
                    >
                        Quitar Todos
                    </button>
                </div>

                {/* Calculate Button */}
                <button
                    onClick={onCalculateRoute}
                    className={`w - full ${isAndroidAuto ? 'py-5 text-xl' : 'py-4 text-base'} rounded - xl font - black uppercase tracking - wide bg - blue - 600 hover: bg - blue - 500 text - white shadow - xl transition - all hover: scale - [1.01] active: scale - [0.99] flex items - center justify - center gap - 2`}
                >
                    <Filter size={isAndroidAuto ? 24 : 20} />
                    Calcular Ruta ({stats.selectedCount} evitados)
                </button>
            </div>
        </div>
    );
});

ConflictZonePreview.displayName = 'ConflictZonePreview';

export default ConflictZonePreview;
