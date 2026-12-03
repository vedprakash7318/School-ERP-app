import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  MapPin,
  Sun,
  Sparkles,
  RotateCcw,
} from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getMonthLabel = (monthStr) => {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
};

const shiftMonth = (monthStr, delta) => {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const MonthlyAttendanceCalendar = ({
  staffId = null,
  personKey = null,
  canManage = false,
  isExpired = false,
  refreshTrigger = 0,
}) => {
  const { toast } = useToast();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);
  const [holidayTitle, setHolidayTitle] = useState('');
  const [savingOverride, setSavingOverride] = useState(false);

  const fetchCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const params = { month };
      if (personKey) params.personKey = personKey;
      else if (staffId) params.staffId = staffId;
      const res = await api.get('/school-admin/attendance/calendar', { params });
      if (res.data.success) {
        setCalendarData(res.data.data);
        setSelectedDay((prev) => {
          if (!prev) return null;
          return res.data.data.days.find((d) => d.date === prev.date) || null;
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [month, staffId, personKey]);

  useEffect(() => {
    fetchCalendar();
  }, [fetchCalendar, refreshTrigger]);

  const handleOverride = async (dayType) => {
    if (!selectedDay) return;
    if (isExpired) {
      toast.lock('Subscription expired. Calendar updates are locked.');
      return;
    }
    setSavingOverride(true);
    try {
      const res = await api.post('/school-admin/attendance/calendar-override', {
        date: selectedDay.date,
        dayType,
        title: holidayTitle.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setHolidayTitle('');
        await fetchCalendar();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update day schedule');
    } finally {
      setSavingOverride(false);
    }
  };

  const getCellStyle = (day) => {
    switch (day.effectiveStatus) {
      case 'PRESENT':
        return 'bg-emerald-500 text-white border-emerald-600 shadow-xs';
      case 'HALF_DAY':
        return 'bg-teal-500 text-white border-teal-600 shadow-xs';
      case 'LEAVE':
        return 'bg-blue-500 text-white border-blue-600 shadow-xs';
      case 'ABSENT':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'HOLIDAY':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'SUNDAY_OFF':
        return 'bg-slate-100 text-slate-400 border-slate-200';
      case 'NOT_JOINED':
        return 'bg-slate-50/70 text-slate-300 border-slate-100';
      case 'UPCOMING':
      default:
        return day.isWorkingSunday
          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
          : 'bg-white text-slate-700 border-slate-200';
    }
  };

  const days = calendarData?.days || [];
  const leadingEmpty = days.length > 0 ? days[0].dayOfWeek : 0;
  const summary = calendarData?.summary || {};

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-3.5 space-y-3">
      {/* Header & Month Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-black text-slate-900">Monthly Attendance</h3>
            <p className="text-[10px] text-slate-500 font-medium">
              {calendarData?.staff?.name || 'Staff Calendar'}
              {calendarData?.staff?.joinedDate
                ? ` • Since ${new Date(`${calendarData.staff.joinedDate}T00:00:00`).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            className="w-7 h-7 rounded-lg bg-white text-slate-700 flex items-center justify-center shadow-2xs active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-extrabold text-slate-800 px-2 min-w-[105px] text-center">
            {getMonthLabel(month)}
          </span>
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            className="w-7 h-7 rounded-lg bg-white text-slate-700 flex items-center justify-center shadow-2xs active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-4 gap-1.5 text-center">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl py-1.5 px-1">
          <span className="text-sm font-black text-emerald-700 block leading-none">
            {summary.present ?? 0}
          </span>
          <span className="text-[9px] font-bold text-emerald-600 uppercase mt-1 block">Present</span>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-xl py-1.5 px-1">
          <span className="text-sm font-black text-rose-700 block leading-none">
            {summary.absent ?? 0}
          </span>
          <span className="text-[9px] font-bold text-rose-600 uppercase mt-1 block">Absent</span>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl py-1.5 px-1">
          <span className="text-sm font-black text-amber-700 block leading-none">
            {summary.holidays ?? 0}
          </span>
          <span className="text-[9px] font-bold text-amber-600 uppercase mt-1 block">Holiday</span>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-1">
          <span className="text-sm font-black text-slate-700 block leading-none">
            {summary.workingDays ?? 0}
          </span>
          <span className="text-[9px] font-bold text-slate-500 uppercase mt-1 block">Working</span>
        </div>
      </div>

      {/* Calendar Grid */}
      {loading ? (
        <div className="grid grid-cols-7 gap-1.5 py-2 animate-pulse">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="h-9 rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w, idx) => (
              <span
                key={w}
                className={`text-[10px] font-extrabold uppercase ${
                  idx === 0 ? 'text-rose-500' : 'text-slate-400'
                }`}
              >
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: leadingEmpty }).map((_, i) => (
              <div key={`empty-${i}`} className="h-9" />
            ))}
            {days.map((day) => {
              const isSelected = selectedDay?.date === day.date;
              const isToday = day.date === calendarData?.today;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => {
                    setSelectedDay(day);
                    setHolidayTitle(day.holidayTitle || '');
                  }}
                  className={`h-9 rounded-xl border text-xs font-extrabold flex flex-col items-center justify-center relative transition-all active:scale-95 ${getCellStyle(
                    day
                  )} ${isSelected ? 'ring-2 ring-slate-900 ring-offset-1' : ''} ${
                    isToday ? 'underline decoration-2' : ''
                  }`}
                >
                  <span className="leading-none">{day.day}</span>
                  {day.isWorkingSunday && (
                    <span className="text-[7px] font-black uppercase leading-none mt-0.5">
                      SUN ON
                    </span>
                  )}
                  {day.isHoliday && (
                    <span className="text-[7px] font-black uppercase leading-none mt-0.5">
                      HOL
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[10px] text-slate-500 font-semibold">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Present
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Absent
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Holiday
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Sunday Off
        </span>
      </div>

      {/* Selected Day Details & Admin Override */}
      {selectedDay && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-black text-slate-900 block">
                {new Date(`${selectedDay.date}T00:00:00`).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <span className="text-[11px] font-bold text-slate-600">
                Status:{' '}
                <span className="text-slate-900">
                  {selectedDay.effectiveStatus.replace('_', ' ')}
                </span>
                {selectedDay.holidayTitle ? ` • ${selectedDay.holidayTitle}` : ''}
              </span>
            </div>
            {selectedDay.record?.distanceMeters != null && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                <MapPin className="w-3 h-3" />
                {selectedDay.record.distanceMeters}m
              </span>
            )}
          </div>

          {selectedDay.record?.checkInTime && (
            <p className="text-[11px] text-slate-500 font-medium">
              Marked at{' '}
              {new Date(selectedDay.record.checkInTime).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              ({selectedDay.record.markType === 'SELF_GEO' ? 'Self GPS' : 'Admin'})
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default MonthlyAttendanceCalendar;
