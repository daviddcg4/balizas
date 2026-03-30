import { memo, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { Beacon } from '../services/api';
import { MapPin } from 'lucide-react';

// Fix for default marker icons in Leaflet + Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

const activeIcon = new L.DivIcon({
  className: 'custom-div-icon',
  html: '<div class="beacon beacon-active"></div>',
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

const recentIcon = new L.DivIcon({
  className: 'custom-div-icon',
  html: '<div class="beacon beacon-recent"></div>',
  iconSize: [10, 10],
  iconAnchor: [5, 5],
});

interface MapProps {
  beacons: Beacon[];
}

const MarkersLayer = memo(({ beacons }: MapProps) => {
  const markers = useMemo(
    () =>
      beacons.map((beacon) => (
        <Marker
          key={beacon.id}
          position={[beacon.lat, beacon.lon]}
          icon={beacon.active ? activeIcon : recentIcon}
        >
          <Popup className="custom-popup">
            <div className="p-2 text-sm">
              <h3 className="font-bold flex items-center gap-2 text-blue-400">
                <MapPin size={16} /> {beacon.road} {beacon.pk && `PK ${beacon.pk}`}
              </h3>
              <p className="mt-1 text-gray-300">{beacon.city}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${beacon.active ? 'bg-red-500 animate-pulse' : 'bg-blue-500'}`}></span>
                <span className="text-xs uppercase font-semibold">
                  {beacon.active ? 'Activa ahora' : 'Reciente'}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-gray-500">{new Date(beacon.timestamp).toLocaleString()}</p>
            </div>
          </Popup>
        </Marker>
      )),
    [beacons],
  );

  return <>{markers}</>;
});

const Map = ({ beacons }: MapProps) => {
  return (
    <MapContainer
      center={[40.416775, -3.70379]}
      zoom={6}
      className="w-full h-full"
      preferCanvas
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        updateWhenIdle
      />
      <MarkersLayer beacons={beacons} />
    </MapContainer>
  );
};

export default memo(Map);
