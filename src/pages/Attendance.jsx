import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import MonthlyAttendanceCalendar from '../components/MonthlyAttendanceCalendar';
import LocationGuardBanner from '../components/LocationGuardBanner';
import LiveWorkTimer from '../components/LiveWorkTimer';
import {
  getDeviceId,
  getDeviceLabel,
  getCurrentGPS,
  calculateDistanceMeters,
  reverseGeocodeLocation,
} from '../utils/deviceId';
import {
  ArrowLeft,
  CalendarCheck,
  MapPin,
  Smartphone,
  Navigation,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Settings,
  Sun,
  Sparkles,
  RotateCcw,
  Users2,
  Lock,
  Edit2,
  History,
  LogIn,
  LogOut,
  X,
  Save,
  Search,
  MessageSquarePlus,
  Send,
  Check,
  XCircle,
  FileText,
} from 'lucide-react';
import api from '../services/api';
import { InlineLoader } from '../components/SkeletonLoader';
import { useSmartBack } from '../utils/navigation';

const getTodayISTClient = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
};

const statusBadgeStyle = (status) => {
  switch (status) {
    case 'PRESENT':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'HALF_DAY':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'LEAVE':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'ABSENT':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-500 border-slate-200';
  }
};

const formatTime = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const Attendance = () => {
  const goBack = useSmartBack('/');
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();

  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const canManage =
    ['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role) ||
    (user?.role === 'PRINCIPAL' && user?.permissions?.attendance !== 'NONE');

  const canConfigureLocation = ['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role);

  const canUpdateAttendance =
    ['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role) ||
    (user?.role === 'PRINCIPAL' &&
      user?.permissions?.attendance !== 'NONE' &&
      user?.permissions?.attendance !== 'READ');

  const isAdminOwner = ['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.role);
  const hasSelfAttendance = ['STAFF', 'TEACHER'].includes(user?.role);

  const [activeTab, setActiveTab] = useState(
    hasSelfAttendance ? 'self' : canManage ? 'daily' : 'self'
  );
  const [config, setConfig] = useState(null);

  // Self Attendance State
  const [overview, setOverview] = useState(null);
  const [markingSelf, setMarkingSelf] = useState(false);
  const [gpsDistance, setGpsDistance] = useState(null);
  const [fetchedLocationInfo, setFetchedLocationInfo] = useState(null);
  const [showLeaveBox, setShowLeaveBox] = useState(false);
  const [leaveReason, setLeaveReason] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Attendance Request System State (Self Submit + Admin/Principal Queue)
  const [myRequests, setMyRequests] = useState([]);
  const [loadingMyRequests, setLoadingMyRequests] = useState(false);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [reqForm, setReqForm] = useState({
    date: getTodayISTClient(),
    requestedStatus: 'PRESENT',
    note: '',
  });
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const [adminRequests, setAdminRequests] = useState([]);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestStatusFilter, setRequestStatusFilter] = useState('PENDING');
  const [requestSearch, setRequestSearch] = useState('');
  const [reviewSelections, setReviewSelections] = useState({});
  const [reviewNotes, setReviewNotes] = useState({});
  const [reviewingRequestId, setReviewingRequestId] = useState(null);

  // Admin Daily Register State
  const [selectedDate, setSelectedDate] = useState(getTodayISTClient);
  const [dailyData, setDailyData] = useState(null);
  const [loadingDaily, setLoadingDaily] = useState(false);
  const [holidayNote, setHolidayNote] = useState('');
  const [checkingOutAll, setCheckingOutAll] = useState(false);
  const [overridingDay, setOverridingDay] = useState(false);
  const [resettingDeviceKey, setResettingDeviceKey] = useState(null);

  // Edit & History Modal State
  const [editingRow, setEditingRow] = useState(null);
  const [editStatus, setEditStatus] = useState('PRESENT');
  const [editReason, setEditReason] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Admin Monthly Calendar Staff Selector
  const [selectedPersonKey, setSelectedPersonKey] = useState('');
  const [dailySearch, setDailySearch] = useState('');
  const [calendarSearch, setCalendarSearch] = useState('');
  const [showPersonList, setShowPersonList] = useState(false);

  // Admin Geo-Fence & Working Hours Form
  const [geoForm, setGeoForm] = useState({
    latitude: '',
    longitude: '',
    radiusMeters: 50,
    locationName: '',
    enforceSingleDevice: true,
    schoolStartTime: '09:00',
    lateAfterTime: '09:15',
    halfDayAfterTime: '11:30',
    schoolEndTime: '15:00',
  });
  const [detectingGps, setDetectingGps] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [detectedCampusGps, setDetectedCampusGps] = useState(null);

  const loadConfig = useCallback(async () => {
    try {
      const res = await api.get('/school-admin/attendance/config');
      if (res.data.success) {
        const cfg = res.data.data;
        setConfig(cfg);
        setGeoForm({
          latitude: cfg.latitude ?? '',
          longitude: cfg.longitude ?? '',
          radiusMeters: cfg.radiusMeters ?? 50,
          locationName: cfg.locationName || '',
          enforceSingleDevice: cfg.enforceSingleDevice !== false,
          schoolStartTime: cfg.schoolStartTime || '09:00',
          lateAfterTime: cfg.lateAfterTime || '09:15',
          halfDayAfterTime: cfg.halfDayAfterTime || '11:30',
          schoolEndTime: cfg.schoolEndTime || '15:00',
        });
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadSelfOverview = useCallback(async () => {
    if (!hasSelfAttendance) return;
    try {
      const res = await api.get('/school-admin/teacher-portal/overview');
      if (res.data.success) {
        setOverview(res.data.data);
      }
    } catch {
      setOverview(null);
    }
  }, [hasSelfAttendance]);

  const loadDailyRegister = useCallback(async () => {
    if (!canManage) return;
    setLoadingDaily(true);
    try {
      const res = await api.get('/school-admin/attendance/daily', {
        params: { date: selectedDate },
      });
      if (res.data.success) {
        setDailyData(res.data.data);
        setHolidayNote(res.data.data.overrideTitle || '');
        if (!selectedPersonKey && res.data.data.staff?.length > 0) {
          setSelectedPersonKey(res.data.data.staff[0].personKey);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDaily(false);
    }
  }, [canManage, selectedDate, selectedPersonKey]);

  const loadMyRequests = useCallback(async () => {
    if (!hasSelfAttendance) return;
    setLoadingMyRequests(true);
    try {
      const res = await api.get('/school-admin/attendance/requests', {
        params: { scope: 'mine', status: 'ALL' },
      });
      if (res.data.success) {
        setMyRequests(res.data.data || []);
      }
    } catch {
      setMyRequests([]);
    } finally {
      setLoadingMyRequests(false);
    }
  }, [hasSelfAttendance]);

  const loadAdminRequests = useCallback(
    async (statusOverride) => {
      if (!canManage) return;
      setLoadingRequests(true);
      try {
        const res = await api.get('/school-admin/attendance/requests', {
          params: { status: statusOverride || requestStatusFilter },
        });
        if (res.data.success) {
          setAdminRequests(res.data.data || []);
          setPendingRequestsCount(res.data.pendingCount ?? 0);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingRequests(false);
      }
    },
    [canManage, requestStatusFilter]
  );

  useEffect(() => {
    loadConfig();
    if (hasSelfAttendance) {
      loadSelfOverview();
      loadMyRequests();
    }
    if (canManage) {
      loadAdminRequests('PENDING');
    }
  }, [loadConfig, loadSelfOverview, loadMyRequests, hasSelfAttendance, canManage]);

  useEffect(() => {
    if (canManage && (activeTab === 'daily' || activeTab === 'calendar')) {
      loadDailyRegister();
    }
    if (canManage && activeTab === 'requests') {
      loadAdminRequests(requestStatusFilter);
    }
  }, [canManage, activeTab, loadDailyRegister, loadAdminRequests, requestStatusFilter]);

  // Self Check-In (GPS) / Check-Out (Anytime)
  const handleGeoAction = async (action) => {
    if (isExpired) {
      toast.lock('Subscription expired. Marking attendance is locked.');
      return;
    }
    setMarkingSelf(true);
    try {
      const pos =
        action === 'CHECK_OUT'
          ? await getCurrentGPS().catch(() => null)
          : await getCurrentGPS();
      if (pos && config?.latitude != null && config?.longitude != null) {
        setGpsDistance(
          calculateDistanceMeters(pos.latitude, pos.longitude, config.latitude, config.longitude)
        );
      }
      if (pos) {
        reverseGeocodeLocation(pos.latitude, pos.longitude).then((placeName) => {
          setFetchedLocationInfo({
            latitude: pos.latitude,
            longitude: pos.longitude,
            accuracy: pos.accuracy,
            placeName: placeName || '',
          });
        });
      }
      const res = await api.post('/school-admin/attendance/mark-self', {
        action,
        ...(pos ? { latitude: pos.latitude, longitude: pos.longitude } : {}),
        deviceId: getDeviceId(),
        deviceLabel: getDeviceLabel(),
      });
      if (res.data.success) {
        toast.success(res.data.message, action === 'CHECK_OUT' ? 'Checked Out' : 'Checked In');
        setRefreshKey((k) => k + 1);
        await loadSelfOverview();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Attendance action failed');
    } finally {
      setMarkingSelf(false);
    }
  };

  // Self Leave / Absent
  const handleSelfLeaveOrAbsent = async (action) => {
    if (isExpired) {
      toast.lock('Subscription expired. Marking attendance is locked.');
      return;
    }
    setMarkingSelf(true);
    try {
      const res = await api.post('/school-admin/attendance/mark-self', {
        action,
        deviceId: getDeviceId(),
        deviceLabel: getDeviceLabel(),
        remarks: leaveReason.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setShowLeaveBox(false);
        setLeaveReason('');
        setRefreshKey((k) => k + 1);
        await loadSelfOverview();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setMarkingSelf(false);
    }
  };

  const handleUseCurrentGps = async () => {
    setDetectingGps(true);
    try {
      const pos = await getCurrentGPS();
      const placeName = await reverseGeocodeLocation(pos.latitude, pos.longitude);
      setDetectedCampusGps({
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracy: pos.accuracy,
        placeName: placeName || '',
      });
      setGeoForm((prev) => ({
        ...prev,
        latitude: pos.latitude.toFixed(6),
        longitude: pos.longitude.toFixed(6),
        locationName: prev.locationName.trim() ? prev.locationName : placeName || prev.locationName,
      }));
      toast.success(
        placeName
          ? `Location fetched: ${placeName} (±${pos.accuracy}m)`
          : `GPS captured: ${pos.latitude.toFixed(5)}, ${pos.longitude.toFixed(5)} (±${pos.accuracy}m)`
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDetectingGps(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (isExpired) {
      toast.lock('Subscription expired. Updating settings is locked.');
      return;
    }
    setSavingConfig(true);
    try {
      const res = await api.put('/school-admin/attendance/config', {
        latitude: Number(geoForm.latitude),
        longitude: Number(geoForm.longitude),
        radiusMeters: Number(geoForm.radiusMeters) || 50,
        locationName: geoForm.locationName,
        enforceSingleDevice: geoForm.enforceSingleDevice,
        schoolStartTime: geoForm.schoolStartTime,
        lateAfterTime: geoForm.lateAfterTime,
        halfDayAfterTime: geoForm.halfDayAfterTime,
        schoolEndTime: geoForm.schoolEndTime,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        await loadConfig();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance settings');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleDayOverride = async (dayType) => {
    if (isExpired) {
      toast.lock('Subscription expired. Updating calendar is locked.');
      return;
    }
    setOverridingDay(true);
    try {
      const res = await api.post('/school-admin/attendance/calendar-override', {
        date: selectedDate,
        dayType,
        title: holidayNote.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setRefreshKey((k) => k + 1);
        await loadDailyRegister();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update schedule');
    } finally {
      setOverridingDay(false);
    }
  };

  const openEditModal = (row) => {
    setEditingRow(row);
    setEditStatus(row.status === 'NOT_MARKED' ? 'PRESENT' : row.status);
    setEditReason('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingRow) return;
    if (isExpired) {
      toast.lock('Subscription expired. Updating attendance is locked.');
      return;
    }
    setSavingEdit(true);
    try {
      const res = await api.post('/school-admin/attendance/admin-mark', {
        personKey: editingRow.personKey,
        date: selectedDate,
        status: editStatus,
        remarks: editReason.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setEditingRow(null);
        setRefreshKey((k) => k + 1);
        await loadDailyRegister();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update attendance');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResetDevice = async (personKey, staffName) => {
    if (isExpired) {
      toast.lock('Subscription expired. Resetting devices is locked.');
      return;
    }
    if (!window.confirm(`Unbind registered phone for ${staffName}?`)) return;
    setResettingDeviceKey(personKey);
    try {
      const res = await api.post(
        `/school-admin/attendance/reset-device/${encodeURIComponent(personKey)}`
      );
      if (res.data.success) {
        toast.success(res.data.message);
        await loadDailyRegister();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset phone');
    } finally {
      setResettingDeviceKey(null);
    }
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (isExpired) {
      toast.lock('Subscription expired. Submitting attendance requests is locked.');
      return;
    }
    if (!reqForm.note.trim()) {
      toast.error('Please write a note explaining your attendance request.');
      return;
    }
    setSubmittingRequest(true);
    try {
      const res = await api.post('/school-admin/attendance/requests', {
        date: reqForm.date,
        requestedStatus: reqForm.requestedStatus,
        note: reqForm.note.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setReqForm((prev) => ({ ...prev, note: '' }));
        setShowRequestForm(false);
        await loadMyRequests();
        if (canManage) {
          await loadAdminRequests(requestStatusFilter);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send attendance request');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleReviewRequest = async (reqItem, decision) => {
    if (isExpired) {
      toast.lock('Subscription expired. Reviewing requests is locked.');
      return;
    }
    const reqId = reqItem.id || reqItem._id;
    const chosenStatus = reviewSelections[reqId] || reqItem.requestedStatus;
    const chosenNote = reviewNotes[reqId] || '';
    setReviewingRequestId(reqId);
    try {
      const res = await api.post(`/school-admin/attendance/requests/${reqId}/review`, {
        decision,
        markStatus: decision === 'APPROVE' ? chosenStatus : undefined,
        reviewNote: chosenNote,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setRefreshKey((k) => k + 1);
        await Promise.all([
          loadAdminRequests(requestStatusFilter),
          loadDailyRegister(),
          hasSelfAttendance ? loadMyRequests() : Promise.resolve(),
        ]);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to review request');
    } finally {
      setReviewingRequestId(null);
    }
  };

  const handleCheckOutAll = async () => {
    if (isExpired) {
      toast.lock('Subscription expired. Check-Out All is locked.');
      return;
    }
    if (!window.confirm(`Check out all currently checked-in staff for ${selectedDate}?`)) return;
    setCheckingOutAll(true);
    try {
      const res = await api.post('/school-admin/attendance/checkout-all', {
        date: selectedDate,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setRefreshKey((k) => k + 1);
        await loadDailyRegister();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to check out all staff');
    } finally {
      setCheckingOutAll(false);
    }
  };

  const todayAtt = overview?.todayAttendance;
  const radiusLabel = config?.radiusMeters ? `${config.radiusMeters}m` : 'Geo-Fence';

  return (
    <div className="p-4 space-y-4 pb-32 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goBack('/')}
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 shadow-xs active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-black text-slate-900 leading-tight">
              Staff Attendance
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Geo-Fence Check-In & Monthly Calendar
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
            config?.isConfigured
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}
        >
          <MapPin className="w-3 h-3" />
          <span>{config?.isConfigured ? `${radiusLabel} Active` : 'Setup Needed'}</span>
        </span>
      </div>

      {/* Mode Tabs */}
      {canManage && (
        <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-2xl text-[11px] font-extrabold overflow-x-auto no-scrollbar">
          {hasSelfAttendance && (
            <button
              type="button"
              onClick={() => setActiveTab('self')}
              className={`flex-1 py-2 px-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === 'self'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              My Attendance
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('daily')}
            className={`flex-1 py-2 px-2.5 rounded-xl whitespace-nowrap transition-all ${
              activeTab === 'daily'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daily Register
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`flex-1 py-2 px-2.5 rounded-xl whitespace-nowrap transition-all inline-flex items-center justify-center gap-1 ${
              activeTab === 'requests'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Requests</span>
            {pendingRequestsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[9px] font-black">
                {pendingRequestsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`flex-1 py-2 px-2.5 rounded-xl whitespace-nowrap transition-all ${
              activeTab === 'calendar'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Calendar
          </button>
          {canConfigureLocation && (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex-1 py-2 px-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === 'settings'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Location & Hours
            </button>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SELF ATTENDANCE (TEACHERS, STAFF & PRINCIPAL)                         */}
      {/* ===================================================================== */}
      {(activeTab === 'self' || !canManage) && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-4 shadow-md space-y-3 border border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Today • {todayAtt?.date || getTodayISTClient()}
                </span>
                <h2 className="text-base font-black mt-0.5">
                  {todayAtt?.marked
                    ? `Status: ${todayAtt.record?.status?.replace('_', ' ')}`
                    : todayAtt?.dayStatus === 'HOLIDAY'
                    ? `Holiday${todayAtt.overrideTitle ? `: ${todayAtt.overrideTitle}` : ''}`
                    : todayAtt?.dayStatus === 'SUNDAY_OFF'
                    ? 'Sunday (Weekly Off)'
                    : 'Check In for Today'}
                </h2>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-emerald-300">
                <CalendarCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-full">
                <Clock className="w-3 h-3 text-emerald-300" />
                {config?.schoolStartTime || '09:00'} – {config?.schoolEndTime || '15:00'}
              </span>
              {gpsDistance !== null && (
                <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-200 px-2.5 py-1 rounded-full">
                  <Navigation className="w-3 h-3" />
                  Last GPS: {gpsDistance}m
                </span>
              )}
            </div>

            <LocationGuardBanner
              config={config}
              onStatusUpdate={(st) => {
                if (st?.coords) {
                  setFetchedLocationInfo((prev) => ({
                    latitude: st.coords.latitude,
                    longitude: st.coords.longitude,
                    accuracy: st.coords.accuracy,
                    placeName: st.placeName || prev?.placeName || '',
                  }));
                  if (st.distance != null) setGpsDistance(st.distance);
                }
              }}
            />

            {fetchedLocationInfo && (
              <div className="p-2.5 rounded-2xl bg-white/10 border border-white/15 text-[11px] space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
                  Fetched Location
                </span>
                <p className="font-bold text-white leading-snug">
                  {fetchedLocationInfo.placeName || 'Current GPS Coordinates Detected'}
                </p>
                <p className="text-[10px] font-mono text-slate-300">
                  {fetchedLocationInfo.latitude.toFixed(5)}, {fetchedLocationInfo.longitude.toFixed(5)} (±{fetchedLocationInfo.accuracy}m)
                </p>
              </div>
            )}

            {todayAtt?.marked ? (
              <div className="space-y-2.5">
                <div className="p-3 bg-emerald-500/20 border border-emerald-400/30 rounded-2xl text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-black text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      {todayAtt.record?.status?.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {todayAtt.record?.isLate && (
                        <span className="text-[10px] font-bold bg-amber-500/30 text-amber-200 px-2 py-0.5 rounded-full">
                          Late {todayAtt.record.lateMinutes}m
                        </span>
                      )}
                      <LiveWorkTimer
                        checkInTime={todayAtt.record?.checkInTime}
                        checkOutTime={todayAtt.record?.checkOutTime}
                        workingMinutes={todayAtt.record?.workingMinutes}
                        status={todayAtt.record?.status}
                      />
                    </div>
                  </div>
                  <div className="text-[11px] text-emerald-200 flex flex-wrap gap-x-3 gap-y-0.5">
                    {todayAtt.record?.checkInTime && (
                      <span>
                        In: {formatTime(todayAtt.record.checkInTime)}
                        {todayAtt.record.distanceMeters != null
                          ? ` (${todayAtt.record.distanceMeters}m)`
                          : ''}
                      </span>
                    )}
                    {todayAtt.record?.checkOutTime && (
                      <span>Out: {formatTime(todayAtt.record.checkOutTime)}</span>
                    )}
                  </div>
                </div>

                {['PRESENT', 'HALF_DAY'].includes(todayAtt.record?.status) &&
                  !todayAtt.record?.checkOutTime && (
                    <button
                      type="button"
                      disabled={markingSelf || isExpired}
                      onClick={() => handleGeoAction('CHECK_OUT')}
                      className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2 active:scale-98 transition-all"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{markingSelf ? 'Checking Out...' : 'Check Out'}</span>
                    </button>
                  )}
              </div>
            ) : todayAtt?.dayStatus === 'HOLIDAY' || todayAtt?.dayStatus === 'SUNDAY_OFF' ? (
              <div className="p-3 bg-amber-500/15 border border-amber-400/30 rounded-2xl text-xs text-amber-100 flex items-center gap-2">
                <Sun className="w-4 h-4 text-amber-300 flex-shrink-0" />
                <span>
                  {todayAtt.dayStatus === 'HOLIDAY'
                    ? 'School is closed today for holiday.'
                    : 'Sunday is weekly off unless enabled by Admin.'}
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={markingSelf || isExpired || !config?.isConfigured}
                  onClick={() => handleGeoAction('CHECK_IN')}
                  className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-900/40 flex items-center justify-center gap-2 active:scale-98 transition-all"
                >
                  {isExpired ? (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Locked (Subscription Expired)</span>
                    </>
                  ) : markingSelf ? (
                    <span>Verifying GPS & Working Hours...</span>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Check In (GPS)</span>
                    </>
                  )}
                </button>

                {!isExpired && (
                  <div>
                    {!showLeaveBox ? (
                      <button
                        type="button"
                        onClick={() => setShowLeaveBox(true)}
                        className="w-full py-2 bg-white/10 hover:bg-white/15 text-slate-200 text-[11px] font-bold rounded-xl transition-colors"
                      >
                        Not at school? Mark Leave / Absent
                      </button>
                    ) : (
                      <div className="p-2.5 bg-white/10 rounded-2xl space-y-2 border border-white/10">
                        <input
                          type="text"
                          placeholder="Reason (optional)"
                          value={leaveReason}
                          onChange={(e) => setLeaveReason(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-slate-900/70 border border-white/20 rounded-xl text-xs text-white placeholder-slate-400"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={markingSelf}
                            onClick={() => handleSelfLeaveOrAbsent('LEAVE')}
                            className="flex-1 py-1.5 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-[11px] font-bold rounded-xl"
                          >
                            {markingSelf ? 'Saving...' : 'Mark Leave'}
                          </button>
                          <button
                            type="button"
                            disabled={markingSelf}
                            onClick={() => handleSelfLeaveOrAbsent('ABSENT')}
                            className="flex-1 py-1.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white text-[11px] font-bold rounded-xl"
                          >
                            {markingSelf ? 'Saving...' : 'Mark Absent'}
                          </button>
                          <button
                            type="button"
                            disabled={markingSelf}
                            onClick={() => setShowLeaveBox(false)}
                            className="px-2.5 py-1.5 bg-white/10 disabled:opacity-50 text-slate-300 text-[11px] font-bold rounded-xl"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Attendance Request System (Teacher / Staff / Principal -> Request Any Date with Note) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center flex-shrink-0">
                  <MessageSquarePlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-black text-slate-900">
                    Attendance Request
                  </h3>
                  <p className="text-[10px] text-slate-500 truncate">
                    Request Present, Half Day, Leave or Absent for any date
                  </p>
                </div>
              </div>
              {!isExpired && (
                <button
                  type="button"
                  onClick={() => setShowRequestForm((v) => !v)}
                  className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[11px] flex-shrink-0"
                >
                  {showRequestForm ? 'Close' : '+ New Request'}
                </button>
              )}
            </div>

            {showRequestForm && (
              <form
                onSubmit={handleSubmitRequest}
                className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Select Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={reqForm.date}
                      onChange={(e) => setReqForm({ ...reqForm, date: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Request Type *
                    </label>
                    <select
                      value={reqForm.requestedStatus}
                      onChange={(e) => setReqForm({ ...reqForm, requestedStatus: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800"
                    >
                      <option value="PRESENT">Present</option>
                      <option value="HALF_DAY">Half Day</option>
                      <option value="LEAVE">Leave</option>
                      <option value="ABSENT">Absent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Note / Reason *
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Write reason (e.g. Was in school all day, GPS did not verify / On medical leave)"
                    value={reqForm.note}
                    onChange={(e) => setReqForm({ ...reqForm, note: e.target.value })}
                    className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black rounded-xl flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submittingRequest ? 'Sending Request...' : 'Submit Attendance Request'}</span>
                </button>
              </form>
            )}

            {/* My Submitted Requests History */}
            {loadingMyRequests ? (
              <p className="text-[11px] text-slate-400">Loading your requests...</p>
            ) : myRequests.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                No attendance requests submitted yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {myRequests.map((r) => (
                  <div
                    key={r.id || r._id}
                    className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-black text-slate-800">{r.date}</span>
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${statusBadgeStyle(
                            r.requestedStatus
                          )}`}
                        >
                          Req: {r.requestedStatus.replace('_', ' ')}
                        </span>
                      </div>
                      <span
                        className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${
                          r.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : r.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : 'bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        {r.status === 'APPROVED' && r.approvedStatus
                          ? `APPROVED (${r.approvedStatus.replace('_', ' ')})`
                          : r.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-700">{r.note}</p>
                    {r.reviewedByName && (
                      <p className="text-[10px] text-slate-500">
                        Reviewed by <strong>{r.reviewedByName}</strong>
                        {r.reviewNote ? ` • "${r.reviewNote}"` : ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <MonthlyAttendanceCalendar isExpired={isExpired} refreshTrigger={refreshKey} />
        </div>
      )}

      {/* ===================================================================== */}
      {/* ADMIN: DAILY STAFF & PRINCIPAL REGISTER                               */}
      {/* ===================================================================== */}
      {canManage && activeTab === 'daily' && (
        <div className="space-y-3">
          <div className="bg-white rounded-3xl border border-slate-200 p-3.5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Select Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-800"
                />
              </div>

              <div className="text-right pt-4">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black border ${
                    dailyData?.dayStatus === 'HOLIDAY'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : dailyData?.dayStatus === 'SUNDAY_OFF'
                      ? 'bg-slate-100 text-slate-600 border-slate-200'
                      : dailyData?.dayStatus === 'WORKING_SUNDAY'
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {dailyData?.dayStatus?.replace('_', ' ') || 'WORKING DAY'}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <input
                type="text"
                placeholder="Holiday title / reason (optional)"
                value={holidayNote}
                onChange={(e) => setHolidayNote(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={overridingDay || isExpired}
                  onClick={() => handleDayOverride('HOLIDAY')}
                  className="flex-1 py-1.5 px-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-[11px] font-bold rounded-xl inline-flex items-center justify-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{overridingDay ? 'Updating...' : 'Set Holiday'}</span>
                </button>
                {dailyData?.isSunday && (
                  <button
                    type="button"
                    disabled={overridingDay || isExpired}
                    onClick={() => handleDayOverride('WORKING_SUNDAY')}
                    className="flex-1 py-1.5 px-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[11px] font-bold rounded-xl inline-flex items-center justify-center gap-1"
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Turn Sunday ON</span>
                  </button>
                )}
                {(dailyData?.dayStatus === 'HOLIDAY' ||
                  dailyData?.dayStatus === 'WORKING_SUNDAY') && (
                  <button
                    type="button"
                    disabled={overridingDay || isExpired}
                    onClick={() => handleDayOverride('NORMAL')}
                    className="py-1.5 px-2.5 bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-slate-800 text-[11px] font-bold rounded-xl inline-flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Default</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {dailyData && (
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="bg-white border border-slate-200 rounded-2xl p-2">
                <span className="text-sm font-black text-slate-900 block">
                  {dailyData.summary.totalStaff}
                </span>
                <span className="text-[9px] font-bold text-slate-500 uppercase">Total</span>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-2">
                <span className="text-sm font-black text-emerald-700 block">
                  {dailyData.summary.present}
                </span>
                <span className="text-[9px] font-bold text-emerald-600 uppercase">Present</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-2">
                <span className="text-sm font-black text-blue-700 block">
                  {dailyData.summary.leave}
                </span>
                <span className="text-[9px] font-bold text-blue-600 uppercase">Leave</span>
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-2">
                <span className="text-sm font-black text-rose-700 block">
                  {dailyData.summary.absent}
                </span>
                <span className="text-[9px] font-bold text-rose-600 uppercase">Absent</span>
              </div>
            </div>
          )}

          {/* One-Click Check Out All (Admin or Permitted Principal) */}
          {dailyData?.canCheckOutAll && (
            <button
              type="button"
              disabled={checkingOutAll || isExpired}
              onClick={handleCheckOutAll}
              className="w-full py-2.5 px-3 bg-slate-900 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black rounded-2xl shadow-xs flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4 text-amber-300" />
              <span>
                {checkingOutAll ? 'Checking Out All...' : 'Check Out All Checked-In Staff'}
              </span>
            </button>
          )}

          {/* Search Filter for Daily Register */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search teacher, staff or principal by name, code, phone..."
              value={dailySearch}
              onChange={(e) => setDailySearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
            />
          </div>

          {/* Clean Staff & Principal Cards (No P/A/L clutter) */}
          <div className="space-y-2">
            {loadingDaily ? (
              <InlineLoader label="Loading daily attendance..." compact />
            ) : !dailyData?.staff || dailyData.staff.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-400">
                No active staff or principal found.
              </div>
            ) : (
              dailyData.staff
                .filter((s) => {
                  if (!dailySearch.trim()) return true;
                  const q = dailySearch.toLowerCase();
                  return (
                    s.name?.toLowerCase().includes(q) ||
                    s.designation?.toLowerCase().includes(q) ||
                    s.employeeCode?.toLowerCase().includes(q) ||
                    s.phone?.toLowerCase().includes(q)
                  );
                })
                .map((s) => {
                const historyCount = s.attendance?.editHistory?.length || 0;
                return (
                  <div
                    key={s.personKey}
                    className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-extrabold text-slate-900 truncate">
                            {s.name}
                          </h4>
                          {s.attendance?.isLate && (
                            <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded-full flex-shrink-0">
                              Late {s.attendance.lateMinutes}m
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                          <span className="font-bold text-emerald-700">{s.designation}</span>
                          {s.employeeCode && <span>• {s.employeeCode}</span>}
                          {s.attendance?.distanceMeters != null && (
                            <span className="font-mono text-slate-600">
                              • {s.attendance.distanceMeters}m
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span
                          className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${statusBadgeStyle(
                            s.status
                          )}`}
                        >
                          {s.status.replace('_', ' ')}
                        </span>

                        {s.canMarkRow ? (
                          <button
                            type="button"
                            onClick={() => openEditModal(s)}
                            title="Mark / Update Attendance & Audit History"
                            className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-extrabold flex items-center gap-1 relative ${
                              s.status === 'NOT_MARKED'
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border-slate-200'
                            }`}
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>{s.status === 'NOT_MARKED' ? 'Mark' : 'Edit'}</span>
                            {historyCount > 0 && (
                              <span className="ml-0.5 px-1 rounded-full bg-indigo-600 text-white text-[9px] font-black">
                                {historyCount}
                              </span>
                            )}
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            {s.kind === 'PRINCIPAL' && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 text-slate-600 border border-slate-200 text-[9px] font-bold">
                                <Lock className="w-2.5 h-2.5" />
                                <span>Owner Only</span>
                              </span>
                            )}
                            {historyCount > 0 && (
                              <button
                                type="button"
                                onClick={() => openEditModal(s)}
                                title="View Audit History"
                                className="px-2 py-1 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-black inline-flex items-center gap-1"
                              >
                                <History className="w-3 h-3" />
                                <span>{historyCount}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {s.pendingRequest && (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-[10px]">
                        <div className="min-w-0">
                          <span className="font-black text-amber-900 block">
                            Request: {s.pendingRequest.requestedStatus.replace('_', ' ')}
                          </span>
                          <span className="text-amber-800 truncate block">
                            "{s.pendingRequest.note}"
                          </span>
                        </div>
                        {s.canMarkRow && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('requests')}
                            className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-extrabold flex-shrink-0"
                          >
                            Review
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[10px]">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {s.attendance?.checkInTime
                            ? `In: ${formatTime(s.attendance.checkInTime)}${
                                s.attendance.checkOutTime
                                  ? ` • Out: ${formatTime(s.attendance.checkOutTime)}`
                                  : ''
                              }`
                            : s.attendance
                            ? `Marked (${s.attendance.markType?.replace('_', ' ')})`
                            : s.kind === 'PRINCIPAL'
                            ? 'Marked by School Owner only'
                            : 'Waiting for self check-in'}
                        </span>
                        {s.attendance?.markedByName && (
                          <span className="text-[9px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                            By: {s.attendance.markedByName} (
                            {s.attendance.markedByRole === 'SCHOOL_ADMIN'
                              ? 'Owner'
                              : s.attendance.markedByRole || 'Staff'}
                            )
                          </span>
                        )}
                        {s.attendance?.checkInTime && (
                          <LiveWorkTimer
                            compact
                            checkInTime={s.attendance.checkInTime}
                            checkOutTime={s.attendance.checkOutTime}
                            workingMinutes={s.attendance.workingMinutes}
                            status={s.status}
                          />
                        )}
                      </div>

                      {isAdminOwner && s.hasRegisteredDevice ? (
                        <button
                          type="button"
                          disabled={resettingDeviceKey === s.personKey}
                          onClick={() => handleResetDevice(s.personKey, s.name)}
                          className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 border border-amber-200 px-2 py-0.5 rounded-full font-bold"
                        >
                          <Smartphone className="w-3 h-3" />
                          <span>{resettingDeviceKey === s.personKey ? 'Resetting...' : 'Reset Phone'}</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 font-medium">
                          {s.hasRegisteredDevice ? 'Phone Bound' : 'No Phone Bound'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ADMIN / PRINCIPAL: ATTENDANCE REQUESTS QUEUE                          */}
      {/* ===================================================================== */}
      {canManage && activeTab === 'requests' && (
        <div className="space-y-3 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span className="font-black text-slate-900">Attendance Requests</span>
              </div>
              <span className="text-[10px] font-bold text-slate-500">
                {pendingRequestsCount} Pending
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl">
              {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRequestStatusFilter(st)}
                  className={`py-1.5 rounded-lg text-[10px] font-extrabold transition-all ${
                    requestStatusFilter === st
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by teacher name, date or note..."
                value={requestSearch}
                onChange={(e) => setRequestSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          {loadingRequests ? (
            <InlineLoader label="Loading attendance requests..." compact />
          ) : adminRequests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-400">
              No {requestStatusFilter === 'ALL' ? '' : requestStatusFilter.toLowerCase()} attendance requests found.
            </div>
          ) : (
            <div className="space-y-2.5">
              {adminRequests
                .filter((r) => {
                  if (!requestSearch.trim()) return true;
                  const q = requestSearch.toLowerCase();
                  return (
                    r.personName?.toLowerCase().includes(q) ||
                    r.note?.toLowerCase().includes(q) ||
                    r.date?.includes(q) ||
                    r.personRole?.toLowerCase().includes(q)
                  );
                })
                .map((r) => {
                  const rid = r.id || r._id;
                  const chosenStatus = reviewSelections[rid] || r.requestedStatus;
                  const isBusy = reviewingRequestId === rid;
                  return (
                    <div
                      key={rid}
                      className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-xs font-black text-slate-900">{r.personName}</h4>
                            <span className="text-[9px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                              {r.personRole}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[11px] font-mono font-bold text-slate-700">
                              Date: {r.date}
                            </span>
                            <span
                              className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${statusBadgeStyle(
                                r.requestedStatus
                              )}`}
                            >
                              Requested: {r.requestedStatus.replace('_', ' ')}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full border flex-shrink-0 ${
                            r.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : r.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700">
                        <span className="text-[9px] font-bold uppercase text-slate-400 block mb-0.5">
                          Teacher / Staff Note
                        </span>
                        <p className="font-medium">{r.note}</p>
                      </div>

                      {r.status === 'PENDING' && r.canReview && !isExpired ? (
                        <div className="space-y-2 pt-1 border-t border-slate-100">
                          <div>
                            <span className="text-[10px] font-bold text-slate-600 block mb-1">
                              Mark Attendance On Behalf Of Request:
                            </span>
                            <div className="grid grid-cols-4 gap-1">
                              {['PRESENT', 'HALF_DAY', 'LEAVE', 'ABSENT'].map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    setReviewSelections((prev) => ({ ...prev, [rid]: st }))
                                  }
                                  className={`py-1.5 px-1 rounded-lg border text-[10px] font-extrabold transition-all ${
                                    chosenStatus === st
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  {st === 'HALF_DAY' ? 'Half Day' : st.charAt(0) + st.slice(1).toLowerCase()}
                                </button>
                              ))}
                            </div>
                          </div>

                          <input
                            type="text"
                            disabled={isBusy}
                            placeholder="Approval / rejection note (optional)"
                            value={reviewNotes[rid] || ''}
                            onChange={(e) =>
                              setReviewNotes((prev) => ({ ...prev, [rid]: e.target.value }))
                            }
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px]"
                          />

                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewRequest(r, 'APPROVE')}
                              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold rounded-xl flex items-center justify-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>
                                {isBusy
                                  ? 'Saving...'
                                  : `Approve & Mark ${chosenStatus.replace('_', ' ')}`}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewRequest(r, 'REJECT')}
                              className="px-3 py-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 border border-rose-200 font-extrabold rounded-xl flex items-center justify-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      ) : r.status === 'PENDING' && !r.canReview ? (
                        <p className="text-[10px] font-semibold text-amber-700">
                          Awaiting School Owner review.
                        </p>
                      ) : (
                        <div className="pt-1 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between flex-wrap gap-1">
                          <span>
                            {r.status === 'APPROVED' && r.approvedStatus
                              ? `Marked ${r.approvedStatus.replace('_', ' ')} by ${r.reviewedByName || 'Admin'}`
                              : `Rejected by ${r.reviewedByName || 'Admin'}`}
                            {r.reviewNote ? ` • "${r.reviewNote}"` : ''}
                          </span>
                          {r.reviewedAt && (
                            <span className="font-mono text-slate-400">
                              {new Date(r.reviewedAt).toLocaleDateString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* ADMIN: STAFF MONTHLY CALENDAR VIEWER                                  */}
      {/* ===================================================================== */}
      {canManage && activeTab === 'calendar' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs space-y-2">
            <label className="block text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
              <Users2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Search & Select Teacher / Staff / Principal</span>
            </label>

            {/* Selected Person Pill + Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={
                  (() => {
                    const current = (dailyData?.staff || []).find((s) => s.personKey === selectedPersonKey);
                    return current
                      ? `${current.name} (${current.designation}) — Tap to search...`
                      : 'Search by name, designation, code or phone...';
                  })()
                }
                value={calendarSearch}
                onFocus={() => setShowPersonList(true)}
                onChange={(e) => {
                  setCalendarSearch(e.target.value);
                  setShowPersonList(true);
                }}
                className="w-full pl-8 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {calendarSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setCalendarSearch('');
                    setShowPersonList(true);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {showPersonList && (
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white shadow-sm">
                {(dailyData?.staff || [])
                  .filter((s) => {
                    if (!calendarSearch.trim()) return true;
                    const q = calendarSearch.toLowerCase();
                    return (
                      s.name?.toLowerCase().includes(q) ||
                      s.designation?.toLowerCase().includes(q) ||
                      s.employeeCode?.toLowerCase().includes(q) ||
                      s.phone?.toLowerCase().includes(q)
                    );
                  })
                  .map((s) => {
                    const isSelected = s.personKey === selectedPersonKey;
                    return (
                      <button
                        key={s.personKey}
                        type="button"
                        onClick={() => {
                          setSelectedPersonKey(s.personKey);
                          setCalendarSearch('');
                          setShowPersonList(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors ${
                          isSelected
                            ? 'bg-emerald-50 text-emerald-900 font-extrabold'
                            : 'hover:bg-slate-50 text-slate-700 font-semibold'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block truncate">{s.name}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            {s.designation}
                            {s.employeeCode ? ` • ${s.employeeCode}` : ''}
                          </span>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          {selectedPersonKey && (
            <MonthlyAttendanceCalendar
              personKey={selectedPersonKey}
              canManage={canManage}
              isExpired={isExpired}
              refreshTrigger={refreshKey}
            />
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* ADMIN: DYNAMIC GEO-FENCE LOCATION, WORKING HOURS & PHONE POLICY       */}
      {/* ===================================================================== */}
      {canConfigureLocation && activeTab === 'settings' && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs space-y-3.5 text-xs"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-900">
                School Location & Working Hours
              </h3>
              <p className="text-[10px] text-slate-500">
                Dynamic radius, arrival timings & phone lock rules
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={detectingGps}
            onClick={handleUseCurrentGps}
            className="w-full py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 border border-emerald-200 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Navigation className="w-4 h-4" />
            <span>{detectingGps ? 'Detecting GPS & Address...' : 'Use My Current School GPS Location'}</span>
          </button>

          {(detectedCampusGps || (geoForm.latitude && geoForm.longitude)) && (
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-1 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-emerald-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>{detectedCampusGps ? 'Fetched Location' : 'Configured Campus Location'}</span>
                </span>
                {detectedCampusGps?.accuracy != null && (
                  <span className="text-[10px] font-mono font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-full border border-emerald-200">
                    ±{detectedCampusGps.accuracy}m
                  </span>
                )}
              </div>
              {(detectedCampusGps?.placeName || geoForm.locationName) && (
                <p className="font-bold text-slate-800 leading-snug">
                  {detectedCampusGps?.placeName || geoForm.locationName}
                </p>
              )}
              <p className="text-[10px] font-mono text-slate-600">
                Lat: {Number(geoForm.latitude).toFixed(5)} • Lng: {Number(geoForm.longitude).toFixed(5)}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                Latitude *
              </label>
              <input
                type="number"
                step="any"
                required
                value={geoForm.latitude}
                onChange={(e) => setGeoForm({ ...geoForm, latitude: e.target.value })}
                placeholder="e.g. 28.6139"
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                Longitude *
              </label>
              <input
                type="number"
                step="any"
                required
                value={geoForm.longitude}
                onChange={(e) => setGeoForm({ ...geoForm, longitude: e.target.value })}
                placeholder="e.g. 77.2090"
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                Allowed Radius (Meters)
              </label>
              <input
                type="number"
                min={10}
                max={5000}
                value={geoForm.radiusMeters}
                onChange={(e) => setGeoForm({ ...geoForm, radiusMeters: e.target.value })}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                Campus Label
              </label>
              <input
                type="text"
                value={geoForm.locationName}
                onChange={(e) => setGeoForm({ ...geoForm, locationName: e.target.value })}
                placeholder="Main Campus Gate"
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* Working Hours Configuration */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-[11px] font-black text-slate-800 block">
              School Working Hours (IST)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  School Start Time
                </label>
                <input
                  type="time"
                  value={geoForm.schoolStartTime}
                  onChange={(e) => setGeoForm({ ...geoForm, schoolStartTime: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  School End Time
                </label>
                <input
                  type="time"
                  value={geoForm.schoolEndTime}
                  onChange={(e) => setGeoForm({ ...geoForm, schoolEndTime: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Late After Time
                </label>
                <input
                  type="time"
                  value={geoForm.lateAfterTime}
                  onChange={(e) => setGeoForm({ ...geoForm, lateAfterTime: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Half-Day After Time
                </label>
                <input
                  type="time"
                  value={geoForm.halfDayAfterTime}
                  onChange={(e) => setGeoForm({ ...geoForm, halfDayAfterTime: e.target.value })}
                  className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <label className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-2xl cursor-pointer">
            <div className="pr-3">
              <span className="font-extrabold text-slate-800 block flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Single Phone Per Person</span>
              </span>
              <span className="text-[10px] text-slate-500">
                1 phone can mark attendance for only 1 staff/principal account
              </span>
            </div>
            <input
              type="checkbox"
              checked={geoForm.enforceSingleDevice}
              onChange={(e) => setGeoForm({ ...geoForm, enforceSingleDevice: e.target.checked })}
              className="w-4 h-4 accent-emerald-600"
            />
          </label>

          <button
            type="submit"
            disabled={savingConfig || isExpired}
            className="w-full py-3 bg-slate-900 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs rounded-2xl shadow-md transition-colors"
          >
            {savingConfig ? 'Saving...' : 'Save Location & Working Hours'}
          </button>
        </form>
      )}

      {/* ===================================================================== */}
      {/* ADMIN EDIT MODAL & AUDIT HISTORY                                      */}
      {/* ===================================================================== */}
      {editingRow && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-[400px] bg-white rounded-3xl p-4 shadow-2xl border border-slate-200 space-y-3 max-h-[88vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-black text-slate-900">{editingRow.name}</h3>
                <p className="text-[10px] text-slate-500">
                  {editingRow.designation} • {selectedDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editingRow.canMarkRow !== false && (
              <form onSubmit={handleSaveEdit} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                    Mark / Update Attendance
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {['PRESENT', 'HALF_DAY', 'LEAVE', 'ABSENT'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setEditStatus(st)}
                        className={`py-2 px-2.5 rounded-xl border text-xs font-extrabold transition-all ${
                          editStatus === st
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Reason / Remarks
                  </label>
                  <input
                    type="text"
                    placeholder="Why is attendance being updated?"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingEdit}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black rounded-2xl flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingEdit ? 'Updating...' : 'Save Attendance Update'}</span>
                </button>
              </form>
            )}

            {/* Update Audit History */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-800">
                <History className="w-3.5 h-3.5 text-indigo-600" />
                <span>Action &amp; Audit History</span>
              </div>

              {(!editingRow.attendance?.editHistory ||
                editingRow.attendance.editHistory.length === 0) ? (
                <p className="text-[11px] text-slate-400">No actions recorded for this day yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {editingRow.attendance.editHistory.map((h, i) => (
                    <div
                      key={i}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-0.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-800 gap-2">
                        <span>
                          {h.previousStatus} &rarr; {h.newStatus}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {new Date(h.updatedAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                        <span>
                          By <strong>{h.updatedByName || 'Admin'}</strong> (
                          {h.updatedByRole === 'SCHOOL_ADMIN' ? 'Owner' : h.updatedByRole})
                        </span>
                        {h.actionType && (
                          <span className="px-1.5 py-0.2 rounded bg-white border border-slate-200 text-[9px] font-bold text-slate-600">
                            {h.actionType.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                      {h.reason && <p className="text-[10px] text-slate-600 italic">"{h.reason}"</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
