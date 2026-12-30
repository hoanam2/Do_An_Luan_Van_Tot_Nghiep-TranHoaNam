import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export const SUPPORTED_CITIES = [
  { name: 'TP. Hồ Chí Minh', shortLabel: 'TP.HCM', lat: 10.7769, lng: 106.7009 },
  { name: 'Hà Nội', shortLabel: 'Hà Nội', lat: 21.0285, lng: 105.8542 },
  { name: 'Đà Nẵng', shortLabel: 'Đà Nẵng', lat: 16.0544, lng: 108.2022 },
  { name: 'Lâm Đồng', shortLabel: 'Đà Lạt', lat: 11.9404, lng: 108.4583 },
  { name: 'Khánh Hòa', shortLabel: 'Nha Trang', lat: 12.2388, lng: 109.1967 },
  { name: 'Kiên Giang', shortLabel: 'Phú Quốc', lat: 10.2899, lng: 103.984 },
];

const STORAGE_KEY = 'staywithus_user_location';

const toRad = (deg) => (deg * Math.PI) / 180;

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const findNearestCity = (lat, lng) => {
  let best = SUPPORTED_CITIES[0];
  let minDist = Infinity;
  for (const city of SUPPORTED_CITIES) {
    const dist = haversineKm(lat, lng, city.lat, city.lng);
    if (dist < minDist) {
      minDist = dist;
      best = city;
    }
  }
  return { city: best, distanceKm: Math.round(minDist) };
};

const getDefaultState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && saved.city) return saved;
  } catch {
    // ignore storage errors
  }
  return {
    city: 'TP. Hồ Chí Minh',
    lat: 10.7769,
    lng: 106.7009,
    isGps: false,
  };
};

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [locState, setLocState] = useState(getDefaultState);
  const [detecting, setDetecting] = useState(false);
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(locState));
    } catch {
      // ignore
    }
  }, [locState]);

  const selectCity = useCallback((cityName) => {
    setGpsError('');
    if (cityName === 'ALL') {
      setLocState({ city: 'ALL', lat: null, lng: null, isGps: false });
      return;
    }
    const found = SUPPORTED_CITIES.find((c) => c.name === cityName) || SUPPORTED_CITIES[0];
    setLocState({
      city: found.name,
      lat: found.lat,
      lng: found.lng,
      isGps: false,
    });
  }, []);

  const detectGpsLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    setDetecting(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const { city } = findNearestCity(latitude, longitude);
        setLocState({
          city: city.name,
          lat: Number(latitude.toFixed(4)),
          lng: Number(longitude.toFixed(4)),
          isGps: true,
        });
        setDetecting(false);
      },
      () => {
        setGpsError('Không lấy được GPS (vui lòng cấp quyền vị trí hoặc chọn khu vực thủ công).');
        setDetecting(false);
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 60000 }
    );
  }, []);

  const coordsText =
    locState.lat !== null && locState.lng !== null
      ? `${Number(locState.lat).toFixed(2)}°N, ${Number(locState.lng).toFixed(2)}°E`
      : 'Toàn quốc';

  return (
    <LocationContext.Provider
      value={{
        selectedCity: locState.city,
        lat: locState.lat,
        lng: locState.lng,
        isGps: locState.isGps,
        coordsText,
        detecting,
        gpsError,
        selectCity,
        detectGpsLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export const useUserLocation = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useUserLocation phải được dùng bên trong LocationProvider');
  }
  return ctx;
};
