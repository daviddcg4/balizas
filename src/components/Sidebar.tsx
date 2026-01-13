import { X, User, LogOut, Sun, Moon, Navigation as NavIcon, Info, Maximize } from 'lucide-react';
import { type ReactNode } from 'react';

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
    theme: 'light' | 'dark';
    onToggleTheme: () => void;
    user: any;
    onLogin: () => void;
    onLogout: () => void;
    radius: number;
    onStartSetRadius: () => void;
    isAndroidAuto: boolean;
    children?: ReactNode;
}

const Sidebar = ({ isOpen, onClose, theme, onToggleTheme, user, onLogin, onLogout, radius, onStartSetRadius, isAndroidAuto, children }: SidebarProps) => {
    return (
        <>
            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[3000] md:hidden"
                    onClick={onClose}
                />
            )}

            {/* Sidebar */}
            <div
                className={`fixed top-0 left-0 h-full ${isAndroidAuto ? 'w-[400px]' : 'w-[280px]'} z-[3001] transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                style={{
                    background: theme === 'dark'
                        ? '#121212'
                        : '#ffffff',
                    borderRight: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)'
                }}
            >
                {/* Header */}
                <div className={`flex items-center justify-between ${isAndroidAuto ? 'p-8' : 'p-6'} border-b`} style={{ borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }}>
                    <div className="flex items-center gap-3">
                        <div className={`${isAndroidAuto ? 'p-3' : 'p-2'} bg-blue-600 rounded-xl`}>
                            <NavIcon className="text-white" size={isAndroidAuto ? 28 : 20} />
                        </div>
                        <div>
                            <h2 className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font-black uppercase`} style={{ color: theme === 'dark' ? '#fff' : '#0f172a' }}>
                                V16 Tracker
                            </h2>
                            <p className={`${isAndroidAuto ? 'text-[11px]' : 'text-[8px]'} text-blue-500 font-bold uppercase tracking-wider`}>Menú</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className={`${isAndroidAuto ? 'p-4' : 'p-2'} rounded-lg hover:bg-white/10 transition-colors`}
                    >
                        <X size={isAndroidAuto ? 28 : 20} style={{ color: theme === 'dark' ? '#9ca3af' : '#6b7280' }} />
                    </button>
                </div>

                {/* Menu Items */}
                <div className="p-4 space-y-2">
                    {/* Theme Toggle */}
                    <button
                        onClick={onToggleTheme}
                        className={`w-full flex items-center gap-3 ${isAndroidAuto ? 'px-6 py-5' : 'px-4 py-3'} rounded-xl hover:bg-white/5 transition-all`}
                    >
                        {theme === 'dark' ? (
                            <Sun size={isAndroidAuto ? 28 : 20} className="text-amber-400" />
                        ) : (
                            <Moon size={isAndroidAuto ? 28 : 20} className="text-blue-500" />
                        )}
                        <span className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font-medium`} style={{ color: theme === 'dark' ? '#e5e7eb' : '#374151' }}>
                            {theme === 'dark' ? 'Tema Claro' : 'Tema Oscuro'}
                        </span>
                    </button>

                    {/* Radius Settings Button */}
                    <button
                        onClick={onStartSetRadius}
                        className={`w-full flex items-center justify-between ${isAndroidAuto ? 'px-6 py-5' : 'px-4 py-3'} rounded-xl hover:bg-white/5 transition-all group`}
                    >
                        <div className="flex items-center gap-3">
                            <Maximize size={isAndroidAuto ? 28 : 20} className="text-blue-500" />
                            <div className="text-left">
                                <span className={`block ${isAndroidAuto ? 'text-lg' : 'text-sm'} font-medium`} style={{ color: theme === 'dark' ? '#e5e7eb' : '#374151' }}>Radio de Alerta</span>
                                <span className={`${isAndroidAuto ? 'text-[12px]' : 'text-[10px]'} text-gray-500 font-mono`}>Actual: {radius} km</span>
                            </div>
                        </div>
                        <div className={`${isAndroidAuto ? 'w-3 h-3' : 'w-1.5 h-1.5'} rounded-full bg-blue-500 group-hover:scale-125 transition-transform`}></div>
                    </button>

                    {/* User Section */}
                    <div className="pt-2 border-t" style={{ borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }}>
                        {user ? (
                            <>
                                <div className={`${isAndroidAuto ? 'px-6 py-4' : 'px-4 py-2'} mb-2`}>
                                    <p className={`${isAndroidAuto ? 'text-[12px]' : 'text-[10px]'} uppercase font-bold tracking-wider`} style={{ color: theme === 'dark' ? '#6b7280' : '#9ca3af' }}>
                                        Usuario
                                    </p>
                                    <p className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font-medium mt-1`} style={{ color: theme === 'dark' ? '#e5e7eb' : '#374151' }}>
                                        {user.email}
                                    </p>
                                </div>
                                <button
                                    onClick={onLogout}
                                    className={`w-full flex items-center gap-3 ${isAndroidAuto ? 'px-6 py-5' : 'px-4 py-3'} rounded-xl hover:bg-red-500/10 transition-all text-red-500`}
                                >
                                    <LogOut size={isAndroidAuto ? 28 : 20} />
                                    <span className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font-medium`}>Cerrar Sesión</span>
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={onLogin}
                                className={`w-full flex items-center gap-3 ${isAndroidAuto ? 'px-6 py-5' : 'px-4 py-3'} rounded-xl hover:bg-blue-500/10 transition-all text-blue-500`}
                            >
                                <User size={isAndroidAuto ? 28 : 20} />
                                <span className={`${isAndroidAuto ? 'text-lg' : 'text-sm'} font-medium`}>Iniciar Sesión</span>
                            </button>
                        )}
                    </div>

                    {/* Additional Content */}
                    {children && (
                        <div className="pt-2 border-t" style={{ borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }}>
                            {children}
                        </div>
                    )}

                    {/* Info */}
                    <div className="pt-4 mt-4 border-t" style={{ borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }}>
                        <div className="px-4 py-2">
                            <div className="flex items-center gap-2 mb-2">
                                <Info size={14} className="text-blue-500" />
                                <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: theme === 'dark' ? '#6b7280' : '#9ca3af' }}>
                                    Información
                                </p>
                            </div>
                            <p className="text-[11px] leading-relaxed" style={{ color: theme === 'dark' ? '#9ca3af' : '#6b7280' }}>
                                Sistema de seguimiento de balizas V16 y incidencias DGT en tiempo real.
                            </p>
                            <p className="text-[9px] mt-2" style={{ color: theme === 'dark' ? '#6b7280' : '#9ca3af' }}>
                                Versión 3.5 • 2026
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Sidebar;
