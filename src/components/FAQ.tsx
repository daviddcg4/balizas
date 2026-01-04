import { X, HelpCircle, Shield, Info, Database, Navigation2, AlertOctagon, ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface FAQProps {
    onClose: () => void;
}

const FAQ = ({ onClose }: FAQProps) => {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    const questions = [
        {
            q: "¿Qué es una baliza V16 conectada?",
            a: "Una baliza V16 conectada es un dispositivo luminoso de señalización de emergencia que se coloca sobre el vehículo en caso de incidencia. Estas balizas transmiten automáticamente su ubicación, mejorando la visibilidad y la seguridad vial.",
            icon: <AlertOctagon size={18} className="text-orange-500" />
        },
        {
            q: "¿Qué información muestra este mapa?",
            a: "Este mapa muestra la ubicación exacta de las balizas V16 conectadas que se encuentran activas en tiempo real, así como aquellas que han sido activadas recientemente en las carreteras españolas.",
            icon: <Info size={18} className="text-blue-500" />
        },
        {
            q: "¿De dónde proceden los datos?",
            a: "La información proviene de datos públicos y fuentes oficiales de la DGT (Dirección General de Tráfico), lo que permite ofrecer una visualización actualizada del estado de las balizas V16.",
            icon: <Database size={18} className="text-emerald-500" />
        },
        {
            q: "¿Qué opciones ofrece el mapa?",
            a: "Permite consultar ubicaciones exactas, evitar riesgos en tiempo real mediante rutas inteligentes, exportar a Google/Waze y navegar directamente dentro de la app.",
            icon: <Navigation2 size={18} className="text-indigo-500" />
        },
        {
            q: "¿Este mapa sustituye a los avisos oficiales?",
            a: "No. Este mapa es un recurso informativo que complementa, pero no sustituye, a los sistemas oficiales de información de tráfico de la DGT.",
            icon: <Shield size={18} className="text-red-500" />
        }
    ];

    return (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-500">
            <div
                className="glass-deep w-full max-w-2xl rounded-[40px] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden animate-in slide-in-from-bottom-12 duration-500"
                style={{ background: 'var(--bg-secondary)' }}
            >
                {/* Decorative Header */}
                <div className="relative h-40 flex items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-orange-500/10 to-transparent"></div>
                    <div className="absolute -top-24 -left-24 w-64 h-64 bg-blue-500/20 blur-[80px] rounded-full animate-pulse"></div>
                    <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-orange-500/20 blur-[80px] rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>

                    <div className="relative z-10 text-center space-y-2">
                        <div className="w-16 h-16 bg-white/5 backdrop-blur-2xl rounded-3xl border border-white/10 mx-auto flex items-center justify-center shadow-2xl mb-4 group hover:scale-110 transition-transform">
                            <HelpCircle size={32} className="text-white animate-pulse" />
                        </div>
                        <h2 className="text-2xl font-black uppercase tracking-tighter text-white">
                            Centro de <span className="text-blue-500">Información</span>
                        </h2>
                        <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.3em] opacity-60">V16 Live Tracker Pro</p>
                    </div>

                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 p-3 bg-white/5 hover:bg-red-500/20 rounded-2xl border border-white/10 text-white/40 hover:text-red-400 transition-all z-20 group"
                    >
                        <X size={20} className="group-hover:rotate-90 transition-transform" />
                    </button>
                </div>

                {/* Accordion Content */}
                <div className="p-4 md:p-8 space-y-3 max-h-[50vh] overflow-y-auto no-scrollbar">
                    {questions.map((item, i) => (
                        <div
                            key={i}
                            className={`group rounded-3xl border transition-all duration-300 ${openIndex === i
                                    ? 'bg-white/5 border-white/20 shadow-xl scale-[1.02]'
                                    : 'bg-transparent border-white/5 hover:border-white/10 hover:bg-white/[0.02]'
                                }`}
                        >
                            <button
                                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                                className="w-full p-5 flex items-center justify-between gap-4 text-left"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`p-2.5 rounded-xl transition-colors ${openIndex === i ? 'bg-white/10' : 'bg-white/5'}`}>
                                        {item.icon}
                                    </div>
                                    <span className={`text-sm font-black uppercase tracking-tight transition-colors ${openIndex === i ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}>
                                        {item.q}
                                    </span>
                                </div>
                                <ChevronDown
                                    size={18}
                                    className={`text-gray-500 transition-transform duration-300 ${openIndex === i ? 'rotate-180 text-blue-500' : ''}`}
                                />
                            </button>

                            <div className={`overflow-hidden transition-all duration-300 ${openIndex === i ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
                                <div className="px-5 pb-6 ml-[52px]">
                                    <p className="text-sm leading-relaxed text-gray-400 font-medium">
                                        {item.a}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Premium Footer */}
                <div className="p-8 bg-black/40 border-t border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex -space-x-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-8 h-8 rounded-full border-2 border-[#1a1a1a] bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-[10px] font-bold text-white">
                                    {i}
                                </div>
                            ))}
                        </div>
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">+5k Usuarios Seguros</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl shadow-lg shadow-blue-600/20 active:scale-95 transition-all"
                    >
                        Entendido
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FAQ;
