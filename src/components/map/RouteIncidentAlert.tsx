import { AlertTriangle, Navigation, X, Shield } from 'lucide-react';
import type { DgtIncident } from '../../services/dgtService';
import { memo } from 'react';

interface RouteIncidentAlertProps {
    incident: DgtIncident;
    distanceToIncident: number;
    onContinue: () => void;
    onRecalculate: () => void;
    isAndroidAuto: boolean;
    theme: 'light' | 'dark';
}

/**
 * Componente de alerta grande para nuevas incidencias detectadas durante navegación
 * Muestra popup modal con opciones de continuar o recalcular ruta
 */
const RouteIncidentAlert = memo(({ incident, distanceToIncident, onContinue, onRecalculate, isAndroidAuto, theme }: RouteIncidentAlertProps) => {
    const isHighSeverity = incident.severity === 'high' || incident.severity === 'blocking';
    const isV16 = incident.cause.toLowerCase().includes('detenido') || incident.cause.toLowerCase().includes('avería');

    return (
        <div className="fixed inset-0 z-[4000] flex items-center justify-center animate-in fade-in duration-300">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />

            {/* Alert Card */}
            <div
                className={`relative ${isAndroidAuto ? 'w-[90%] max-w-[600px] p-10' : 'w-[85%] max-w-[400px] p-6'} rounded-[2rem] border-2 shadow-2xl animate-in zoom-in-95 duration-300`}
                style={{
                    background: theme === 'dark' ? 'rgba(20, 20, 20, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                    borderColor: isHighSeverity || isV16 ? '#ef4444' : '#f59e0b'
                }}
            >
                {/* Close Button */}
                <button
                    onClick={onContinue}
                    className={`absolute ${isAndroidAuto ? 'top-6 right-6 p-3' : 'top-4 right-4 p-2'} rounded-full hover:bg-white/10 transition-all`}
                >
                    <X size={isAndroidAuto ? 28 : 20} className="text-gray-400" />
                </button>

                {/* Icon */}
                <div className={`${isAndroidAuto ? 'w-24 h-24 mb-6' : 'w-16 h-16 mb-4'} mx-auto rounded-full flex items-center justify-center ${isHighSeverity || isV16 ? 'bg-red-500/20' : 'bg-orange-500/20'}`}>
                    {isV16 ? (
                        <Shield size={isAndroidAuto ? 48 : 32} className={isHighSeverity ? 'text-red-500' : 'text-orange-500'} />
                    ) : (
                        <AlertTriangle size={isAndroidAuto ? 48 : 32} className={isHighSeverity ? 'text-red-500' : 'text-orange-500'} />
                    )}
                </div>

                {/* Title */}
                <h2 className={`${isAndroidAuto ? 'text-3xl mb-3' : 'text-xl mb-2'} font-black text-center uppercase`} style={{ color: theme === 'dark' ? '#fff' : '#0f172a' }}>
                    {isV16 ? '⚠️ Baliza V16 Detectada' : '⚠️ Nueva Incidencia'}
                </h2>

                {/* Distance Badge */}
                <div className={`${isAndroidAuto ? 'text-lg mb-6' : 'text-sm mb-4'} text-center font-bold`}>
                    <span className={`px-4 py-2 rounded-full ${isHighSeverity || isV16 ? 'bg-red-500/20 text-red-500' : 'bg-orange-500/20 text-orange-500'}`}>
                        A {(distanceToIncident / 1000).toFixed(1)} km en tu ruta
                    </span>
                </div>

                {/* Incident Details */}
                <div className={`${isAndroidAuto ? 'mb-8 p-6' : 'mb-6 p-4'} rounded-xl border`} style={{
                    background: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                    borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
                }}>
                    <div className="flex justify-between items-start mb-3">
                        <h3 className={`${isAndroidAuto ? 'text-xl' : 'text-base'} font-black uppercase`} style={{ color: theme === 'dark' ? '#fff' : '#0f172a' }}>
                            {incident.road}
                        </h3>
                        <span className={`${isAndroidAuto ? 'text-xs px-3 py-1.5' : 'text-[10px] px-2 py-1'} rounded-full font-bold uppercase ${isHighSeverity || isV16 ? 'bg-red-500/20 text-red-500' : 'bg-orange-500/20 text-orange-500'}`}>
                            {isV16 ? 'V16' : incident.severity}
                        </span>
                    </div>
                    <p className={`${isAndroidAuto ? 'text-base mb-4' : 'text-sm mb-3'} leading-relaxed`} style={{ color: theme === 'dark' ? '#d1d5db' : '#4b5563' }}>
                        {incident.description}
                    </p>
                    <div className={`${isAndroidAuto ? 'text-sm' : 'text-xs'} opacity-60 space-y-1`} style={{ color: theme === 'dark' ? '#9ca3af' : '#6b7280' }}>
                        <p>📍 {incident.municipality}, {incident.province}</p>
                        <p>🛣️ PK {incident.pk}</p>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className={`grid grid-cols-2 ${isAndroidAuto ? 'gap-4' : 'gap-3'}`}>
                    <button
                        onClick={onContinue}
                        className={`${isAndroidAuto ? 'py-5 text-lg' : 'py-4 text-base'} rounded-xl font-black uppercase tracking-wide transition-all border-2 hover:scale-105 active:scale-95`}
                        style={{
                            background: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
                            borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
                            color: theme === 'dark' ? '#fff' : '#0f172a'
                        }}
                    >
                        Continuar
                    </button>
                    <button
                        onClick={onRecalculate}
                        className={`${isAndroidAuto ? 'py-5 text-lg' : 'py-4 text-base'} rounded-xl font-black uppercase tracking-wide transition-all bg-blue-600 hover:bg-blue-500 text-white shadow-lg hover:scale-105 active:scale-95 flex items-center justify-center gap-2`}
                    >
                        <Navigation size={isAndroidAuto ? 24 : 18} />
                        Recalcular
                    </button>
                </div>
            </div>
        </div>
    );
});

RouteIncidentAlert.displayName = 'RouteIncidentAlert';

export default RouteIncidentAlert;
