import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

const formatDuration = (totalSeconds, showSeconds = true) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const hh = String(hrs).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return showSeconds ? `${hh}h ${mm}m ${ss}s` : `${hh}h ${mm}m`;
};

const LiveWorkTimer = ({ checkInTime, checkOutTime, workingMinutes = 0, status, compact = false }) => {
  const isRunning = Boolean(
    checkInTime && !checkOutTime && ['PRESENT', 'HALF_DAY'].includes(status)
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isRunning) return undefined;
    setNowMs(Date.now());
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, checkInTime]);

  if (!checkInTime && !workingMinutes) return null;

  if (checkOutTime) {
    const diffSec = checkInTime
      ? Math.max(0, Math.floor((new Date(checkOutTime).getTime() - new Date(checkInTime).getTime()) / 1000))
      : Math.max(0, Number(workingMinutes) || 0) * 60;
    return (
      <span
        className={`inline-flex items-center gap-1 font-mono font-bold ${
          compact
            ? 'text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full'
            : 'text-[11px] text-emerald-200 bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-full'
        }`}
      >
        <Clock className="w-3 h-3" />
        <span>Total: {formatDuration(diffSec, false)}</span>
      </span>
    );
  }

  if (!isRunning) return null;

  const elapsedSec = Math.max(0, Math.floor((nowMs - new Date(checkInTime).getTime()) / 1000));

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono font-extrabold ${
        compact
          ? 'text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full'
          : 'text-[11px] text-white bg-emerald-500/25 border border-emerald-300/40 px-2.5 py-0.5 rounded-full'
      }`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
      <span>{formatDuration(elapsedSec, true)}</span>
    </span>
  );
};

export default LiveWorkTimer;
