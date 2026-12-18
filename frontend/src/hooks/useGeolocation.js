import { useCallback, useState } from 'react';
import { GEOCODING_URL } from '../config/apiConfig';

export function useGeolocation() {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const detectLocation = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const msg = 'Geolocation is not supported by your browser. Please pick on the map or enter coordinates manually.';
        setGeoError(msg);
        reject(new Error(msg));
        return;
      }

      setLocating(true);
      setGeoError('');

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = Number(position.coords.latitude.toFixed(6));
          const lng = Number(position.coords.longitude.toFixed(6));
          let address = '';

          if (GEOCODING_URL) {
            try {
              const res = await fetch(
                `${GEOCODING_URL}?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
              );
              if (res.ok) {
                const data = await res.json();
                address = data.display_name || '';
              }
            } catch {
              // Reverse geocoding is optional; manual address entry remains available
            }
          }

          setLocating(false);
          resolve({ lat, lng, address });
        },
        (error) => {
          setLocating(false);
          let msg = 'Unable to detect your current location.';
          if (error.code === error.PERMISSION_DENIED) {
            msg = 'Location permission was denied. You can click the map or enter an address manually.';
          } else if (error.code === error.TIMEOUT) {
            msg = 'Location request timed out. Please select the spot on the map.';
          }
          setGeoError(msg);
          reject(new Error(msg));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  }, []);

  return { detectLocation, locating, geoError, setGeoError };
}
