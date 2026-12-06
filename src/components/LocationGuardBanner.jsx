import React, { useState, useEffect, useCallback } from 'react';
import {
  checkLocationPermission,
  getCurrentGPS,
  calculateDistanceMeters,
  reverseGeocodeLocation,
} from '../utils/deviceId';
import { MapPin, Navigation, AlertTriangle, RefreshCw, Clock } from 'lucide-react';

const LocationGuardBanner = ({ config, onStatusUpdate }) => {
  const [permState, setPermState] = useState('checking'); // checking | granted | prompt | denied | unsupported
  const [coords, setCoords] = useState(null);
  const [placeName, setPlaceName] = useState('');
  const [distance, setDistance] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const verifyGps = useCallback(
    async (silent = false) => {
      if (!silent) setRequesting(true);
      setGpsError('');
      try {
        const pos = await getCurrentGPS();
        setPermState('granted');
        setCoords(pos);
        let dist = null;
        if (config?.latitude != null && config?.longitude != null) {
          dist = calculateDistanceMeters(
            pos.latitude,
            pos.longitude,
            config.latitude,
            config.longitude
          );
          setDistance(dist);
        }
        const resolvedPlace = await reverseGeocodeLocation(pos.latitude, pos.longitude);
        if (resolvedPlace) setPlaceName(resolvedPlace);
        onStatusUpdate?.({
          permState: 'granted',
          coords: pos,
          distance: dist,
          placeName: resolvedPlace || '',
        });
      } catch (err) {
        const state = await checkLocationPermission();
        setPermState(state === 'granted' ? 'prompt' : state);
        if (!silent) {
          setGpsError(err.message || 'Could not access location.');
        }
        onStatusUpdate?.({ permState: state, coords: null, distance: null, placeName: '' });
      } finally {
        if (!silent) setRequesting(false);
      }
    },
    [config?.latitude, config?.longitude, onStatusUpdate]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      const state = await checkLocationPermission();
      if (!mounted) return;
      setPermState(state);
      if (state === 'granted') {
        await verifyGps(true);
      } else {
        onStatusUpdate?.({ permState: state, coords: null, distance: null });
      }
    })();
    return () => {
      mounted = false;
    };
  }, [verifyGps, onStatusUpdate]);

  const maxRadius = config?.radiusMeters || 50;
  const isInside = distance !== null && distance <= maxRadius;

  const workingHoursStrip = (
    <div className="pt-2 border-t border-white/10 grid grid-cols-3 gap-1.5 text-[10px] text-left">
      <div className="bg-black/20 rounded-lg px-2 py-1">
        <span className="text-slate-400 block">School Time</span>
        <span className="font-mono font-bold text-white">
          {config?.schoolStartTime || '09:00'}–{config?.schoolEndTime || '15:00'}
        </span>
      </div>
      <div className="bg-black/20 rounded-lg px-2 py-1">
        <span className="text-slate-400 block">Check-In</span>
        <span className="font-mono font-bold text-emerald-300">
          By {config?.lateAfterTime || '09:15'}
        </span>
      </div>
      <div className="bg-black/20 rounded-lg px-2 py-1">
        <span className="text-slate-400 block">Check-Out</span>
        <span className="font-mono font-bold text-amber-300">
          At {config?.schoolEndTime || '15:00'}
        </span>
      </div>
    </div>
  );

  if (permState === 'granted') {
    return (
      <button
        type="button"
        onClick={() => verifyGps(false)}
        disabled={requesting}
        className={`w-full text-left p-2.5 rounded-2xl border transition-all active:scale-99 space-y-2 ${
          distance === null
            ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
            : isInside
            ? 'bg-emerald-500/20 hover:bg-emerald-500/25 border-emerald-400/35 text-emerald-100'
            : 'bg-rose-500/20 hover:bg-rose-500/25 border-rose-400/35 text-rose-100'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="block truncate">
                {requesting
                  ? 'Refreshing GPS Location...'
                  : distance === null
                  ? 'GPS Location Ready (Tap to Refresh)'
                  : isInside
                  ? `Inside Campus (${distance}m away)`
                  : `Outside Campus (${distance}m away • Max ${maxRadius}m)`}
              </span>
              {placeName && (
                <span className="text-[11px] font-semibold text-white/95 block leading-snug mt-0.5">
                  Location: {placeName}
                </span>
              )}
              {coords && (
                <span className="text-[10px] font-mono text-slate-300/90 block truncate mt-0.5">
                  GPS: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)} (±{coords.accuracy}m)
                </span>
              )}
              {config?.locationName && (
                <span className="text-[10px] text-emerald-200/80 block truncate">
                  Campus: {config.locationName}
                </span>
              )}
            </div>
          </div>
          <span className="p-1.5 rounded-lg bg-white/10 text-white flex-shrink-0">
            <RefreshCw className={`w-3.5 h-3.5 ${requesting ? 'animate-spin' : ''}`} />
          </span>
        </div>
        {workingHoursStrip}
      </button>
    );
  }

  return (
    <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-xs space-y-2">
      <div className="flex items-start gap-2 text-amber-100">
        <AlertTriangle className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-black block text-white text-[11px]">
            {permState === 'denied'
              ? 'Location Permission Blocked'
              : 'Location Permission Required'}
          </span>
          <p className="text-[11px] text-amber-100/90 leading-snug">
            {permState === 'denied'
              ? 'Open browser site settings (Lock icon in URL bar) -> Permissions -> Location -> Allow, then tap Retry.'
              : 'Allow GPS location access so your campus distance can be verified for attendance.'}
          </p>
          {gpsError && <p className="text-[10px] text-rose-300 font-semibold">{gpsError}</p>}
        </div>
      </div>

      {workingHoursStrip}

      <button
        type="button"
        disabled={requesting}
        onClick={() => verifyGps(false)}
        className="w-full py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-black text-[11px] rounded-xl flex items-center justify-center gap-1.5 transition-colors"
      >
        <Navigation className="w-3.5 h-3.5" />
        <span>
          {requesting
            ? 'Requesting Location...'
            : permState === 'denied'
            ? 'Retry Location Check'
            : 'Allow Location Access'}
        </span>
      </button>
    </div>
  );
};

export default LocationGuardBanner;
