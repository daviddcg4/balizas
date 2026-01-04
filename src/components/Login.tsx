import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { ShieldCheck, Mail, Lock, X, LogIn, UserPlus, Loader2, KeyRound, ArrowLeft } from 'lucide-react';

interface LoginProps {
    onClose: () => void;
    onSuccess: () => void;
}

export default function Login({ onClose, onSuccess }: LoginProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);

        try {
            if (mode === 'login') {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                onSuccess();
                onClose();
            } else if (mode === 'signup') {
                const { error } = await supabase.auth.signUp({ email, password });
                if (error) throw error;
                setMessage('¡Registro exitoso! Revisa tu email para confirmar.');
            } else if (mode === 'forgot') {
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/reset-password`,
                });
                if (error) throw error;
                setMessage('Se ha enviado un enlace de recuperación a tu email.');
            }
        } catch (err: any) {
            setError(err.message || 'Error en la operación');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="glass w-full max-w-md rounded-[32px] overflow-hidden border border-white/10 shadow-2xl animate-in zoom-in-95 duration-300">
                <div className="p-8">
                    <div className="flex justify-between items-center mb-8">
                        <div className="flex items-center gap-3">
                            {mode === 'forgot' ? (
                                <button onClick={() => setMode('login')} className="p-2 hover:bg-white/10 rounded-xl transition-all text-gray-400 hover:text-white mr-1">
                                    <ArrowLeft size={20} />
                                </button>
                            ) : (
                                <div className="p-2 bg-blue-600 rounded-xl">
                                    <ShieldCheck className="text-white" size={24} />
                                </div>
                            )}
                            <h2 className="text-xl font-black text-white uppercase italic tracking-tight">
                                {mode === 'forgot' ? 'Recuperar' : 'Acceso Seguro'}
                            </h2>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-all text-gray-500 hover:text-white">
                            <X size={20} />
                        </button>
                    </div>

                    <p className="text-sm text-gray-400 mb-8 font-medium">
                        {mode === 'login' && 'Inicia sesión para usar funciones avanzadas y exportar tus rutas.'}
                        {mode === 'signup' && 'Crea una cuenta gratuita para guardar tus configuraciones.'}
                        {mode === 'forgot' && 'Introduce tu email y te enviaremos instrucciones para restablecer tu contraseña.'}
                    </p>

                    <form onSubmit={handleAuth} className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 pl-1">Email</label>
                            <div className="relative group">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-500 transition-colors">
                                    <Mail size={18} />
                                </div>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all text-white"
                                    placeholder="tu@email.com"
                                />
                            </div>
                        </div>

                        {mode !== 'forgot' && (
                            <div className="space-y-1">
                                <div className="flex justify-between items-center pr-1">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 pl-1">Contraseña</label>
                                    <button
                                        type="button"
                                        onClick={() => setMode('forgot')}
                                        className="text-[10px] font-bold text-blue-500 hover:text-blue-400 uppercase tracking-widest"
                                    >
                                        ¿Olvidaste tu contraseña?
                                    </button>
                                </div>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-500 transition-colors">
                                        <Lock size={18} />
                                    </div>
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all text-white"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-xs font-bold flex items-center gap-2">
                                <AlertTriangle size={14} />
                                {error}
                            </div>
                        )}

                        {message && (
                            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-500 text-xs font-bold flex items-center gap-2">
                                <ShieldCheck size={14} />
                                {message}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all rounded-2xl font-black text-xs tracking-widest text-white flex items-center justify-center gap-2 disabled:opacity-50 shadow-xl shadow-blue-600/20 mt-6"
                        >
                            {loading ? <Loader2 size={18} className="animate-spin" /> : (
                                mode === 'login' ? <LogIn size={18} /> :
                                    mode === 'signup' ? <UserPlus size={18} /> :
                                        <KeyRound size={18} />
                            )}
                            {mode === 'login' ? 'INICIAR SESIÓN' :
                                mode === 'signup' ? 'CREAR CUENTA' :
                                    'ENVIAR ENLACE'}
                        </button>
                    </form>

                    {mode !== 'forgot' && (
                        <div className="mt-8 pt-6 border-t border-white/5 text-center">
                            <button
                                onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                                className="text-xs font-bold text-gray-500 hover:text-blue-400 transition-colors uppercase tracking-widest"
                            >
                                {mode === 'login' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function AlertTriangle(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
        </svg>
    );
}
