
"use client";

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import type { LatLngExpression } from 'leaflet';
import { useEffect } from 'react';

// Fix for default icon issue with webpack
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

if (typeof window !== 'undefined') {
    // This is a bit of a hack to fix the default icon issue with Webpack
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
        iconRetinaUrl: iconRetinaUrl.src,
        iconUrl: iconUrl.src,
        shadowUrl: shadowUrl.src,
    });
}

interface ProfileMapProps {
  position: LatLngExpression;
}

// Component to fly to new position
function ChangeView({ center }: { center: LatLngExpression }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, map.getZoom());
  }, [center, map]);
  return null;
}

const ProfileMap = ({ position }: ProfileMapProps) => {
  // Using the position as a key forces React to re-create the MapContainer
  // component when the position changes, which avoids the "Map container is
  // already initialized" error.
  const mapKey = Array.isArray(position) ? position.join(',') : 'default-map-key';

  return (
    <MapContainer key={mapKey} center={position} zoom={15} scrollWheelZoom={false} style={{ height: '250px', width: '100%', borderRadius: 'var(--radius)' }}>
        <ChangeView center={position} />
        <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={position}></Marker>
    </MapContainer>
  );
};

export default ProfileMap;
