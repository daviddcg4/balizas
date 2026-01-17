import { useState } from 'react';
import { AppDataProvider } from './contexts/AppDataContext';
import { AuthProvider } from './contexts/AuthContext';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { AndroidAutoProvider } from './contexts/AndroidAutoContext';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import MainLayout from './layouts/MainLayout';
import MapContainer from './features/map/MapContainer';

const AppContent = () => {
  const [isSettingRadius, setIsSettingRadius] = useState(false);
  const { destination } = useNavigation();

  return (
    <MainLayout onStartSetRadius={() => setIsSettingRadius(true)}>
      <MapContainer
        destination={destination}
        isSettingRadius={isSettingRadius}
        onCloseRadius={() => setIsSettingRadius(false)}
      />
    </MainLayout>
  );
};

function App() {
  return (
    <AppDataProvider>
      <AuthProvider>
        <PreferencesProvider>
          <AndroidAutoProvider>
            <NavigationProvider>
              <AppContent />
            </NavigationProvider>
          </AndroidAutoProvider>
        </PreferencesProvider>
      </AuthProvider>
    </AppDataProvider>
  );
}

export default App;
