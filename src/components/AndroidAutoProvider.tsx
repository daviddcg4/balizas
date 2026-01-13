import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface AndroidAutoContextType {
    isAndroidAuto: boolean;
    isDriving: boolean;
}

const AndroidAutoContext = createContext<AndroidAutoContextType>({
    isAndroidAuto: false,
    isDriving: false
});

export const useAndroidAuto = () => useContext(AndroidAutoContext);

interface AndroidAutoProviderProps {
    children: ReactNode;
}

export const AndroidAutoProvider = ({ children }: AndroidAutoProviderProps) => {
    const [isAndroidAuto, setIsAndroidAuto] = useState(false);
    const [isDriving, setIsDriving] = useState(false);

    useEffect(() => {
        // Detect Android Auto
        const checkAndroidAuto = () => {
            const userAgent = navigator.userAgent.toLowerCase();
            const isAuto = userAgent.includes('android') && (
                userAgent.includes('automotive') ||
                userAgent.includes('car') ||
                window.matchMedia('(display-mode: automotive)').matches
            );
            setIsAndroidAuto(isAuto);
        };

        checkAndroidAuto();

        // Listen for driving mode changes
        if ('connection' in navigator) {
            const connection = (navigator as any).connection;
            if (connection) {
                const updateDrivingMode = () => {
                    // Simplified detection - in production you'd use proper Android Auto APIs
                    setIsDriving(isAndroidAuto);
                };
                connection.addEventListener('change', updateDrivingMode);
                return () => connection.removeEventListener('change', updateDrivingMode);
            }
        }
    }, [isAndroidAuto]);

    return (
        <AndroidAutoContext.Provider value={{ isAndroidAuto, isDriving }}>
            {children}
        </AndroidAutoContext.Provider>
    );
};
