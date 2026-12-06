const STORAGE_KEY = 'school_erp_device_id_v1';

export const getDeviceId = () => {
  try {
    let existing = localStorage.getItem(STORAGE_KEY);
    if (!existing) {
      const randomPart =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      existing = `dev_${randomPart}`;
      localStorage.setItem(STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return `dev_fallback_${navigator.userAgent?.length || 1}`;
  }
};

export const getDeviceLabel = () => {
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android Phone';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone / iOS';
  if (/Windows/i.test(ua)) return 'Windows Browser';
  if (/Mac/i.test(ua)) return 'Mac Browser';
  return 'Mobile Device';
};

export const getCurrentGPS = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('GPS / Geolocation is not supported on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
        });
      },
      (err) => {
        if (err.code === 1) {
          reject(new Error('Location permission denied. Please allow GPS access in your browser.'));
        } else if (err.code === 2) {
          reject(new Error('Unable to detect GPS location. Turn on device Location/GPS.'));
        } else {
          reject(new Error('GPS request timed out. Please try again.'));
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
};

export const checkLocationPermission = async () => {
  if (!navigator.geolocation) return 'unsupported';
  try {
    if (navigator.permissions && navigator.permissions.query) {
      const status = await navigator.permissions.query({ name: 'geolocation' });
      return status.state; // 'granted' | 'prompt' | 'denied'
    }
  } catch {
    // Safari / older WebViews don't support permissions.query for geolocation
  }
  return 'prompt';
};

export const calculateDistanceMeters = (lat1, lon1, lat2, lon2) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

export const reverseGeocodeLocation = async (latitude, longitude) => {
  if (latitude == null || longitude == null) return '';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return '';
    const data = await res.json();
    const addr = data?.address || {};
    const parts = [
      addr.neighbourhood || addr.suburb || addr.road || addr.village || addr.hamlet,
      addr.city || addr.town || addr.city_district || addr.county || addr.state_district,
      addr.state,
    ].filter(Boolean);
    const uniqueParts = Array.from(new Set(parts));
    return uniqueParts.length > 0 ? uniqueParts.join(', ') : data?.display_name || '';
  } catch {
    return '';
  }
};
