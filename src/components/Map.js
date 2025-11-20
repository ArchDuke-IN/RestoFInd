import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';

const RecenterAutomatically = ({ lat, lng }) => {
    const map = useMap();
    useEffect(() => {
        map.setView([lat, lng]);
    }, [lat, lng, map]);
    return null;
};

const Map = ({ location, places }) => {
    useEffect(() => {
        // Fix Leaflet icon issue in Next.js
        const L = require('leaflet');
        delete L.Icon.Default.prototype._getIconUrl;
        L.Icon.Default.mergeOptions({
            iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
            iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        });
    }, []);

    const defaultPosition = [51.505, -0.09]; // London default
    const position = location.loaded && !location.error ? [location.coordinates.lat, location.coordinates.lng] : defaultPosition;

    return (
        <MapContainer center={position} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {location.loaded && !location.error && (
                <Marker position={position}>
                    <Popup>You are here</Popup>
                </Marker>
            )}
            {location.loaded && !location.error && <RecenterAutomatically lat={position[0]} lng={position[1]} />}

            {places && places.map((place, index) => (
                <Marker
                    key={index}
                    position={[place.properties.lat, place.properties.lon]}
                >
                    <Popup>
                        <strong>{place.properties.name}</strong><br />
                        {place.properties.address_line2}
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
    );
};

export default Map;
