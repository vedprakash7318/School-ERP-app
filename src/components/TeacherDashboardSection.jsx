import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LocationGuardBanner from './LocationGuardBanner';
import { DashboardSkeleton } from './SkeletonLoader';
import LiveWorkTimer from './LiveWorkTimer';
import { getCached, setCached } from '../utils/fastCache';
import { getDeviceId, getDeviceLabel, getCurrentGPS } from '../utils/deviceId';
import {
  CalendarCheck,
  Navigation,
  MapPin,
  CheckCircle2,
  Sun,
  GraduationCap,
  BookOpen,
  User,
  ChevronRight,
  Lock,
  Smartphone,
} from 'lucide-react';
import api from '../services/api';

const TeacherDashboardSection = () => {
  const { user, isExpired: authExpired } = useAuth();
  const { toast } = useToast();

  const sub = user?.subscription;
  const isDateValid = sub?.endDate ? new Date(sub.endDate) >= new Date() : false;
  const isExpired = sub
    ? sub.status === 'EXPIRED' || sub.isExpired === true || !isDateValid
    : authExpired;

  const cachedOverview = getCached('teacher-overview');
  const [overview, setOverview] = useState(cachedOverview);
  const [loading, setLoading] = useState(!cachedOverview);
  const [marking, setMarking] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.get('/school-admin/teacher-portal/overview');
      if (res.data.success) {
        setOverview(res.data.data);
        setCached('teacher-overview', res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleGeoAction = async (action) => {
    if (isExpired) {
      toast.lock('Subscription expired. Marking attendance is locked.');
      return;
    }
    setMarking(true);
    try {
      const pos =
        action === 'CHECK_OUT'
          ? await getCurrentGPS().catch(() => null)
          : await getCurrentGPS();
      const res = await api.post('/school-admin/attendance/mark-self', {
        action,
        ...(pos ? { latitude: pos.latitude, longitude: pos.longitude } : {}),
        deviceId: getDeviceId(),
        deviceLabel: getDeviceLabel(),
      });
      if (res.data.success) {
        toast.success(res.data.message, action === 'CHECK_OUT' ? 'Checked Out' : 'Checked In');
        await loadOverview();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Attendance action failed');
    } finally {
      setMarking(false);
    }
  };

  if (loading && !overview) {
    return <DashboardSkeleton />;
  }

  const staff = overview?.staff;
  const todayAtt = overview?.todayAttendance;
  const attConfig = overview?.attendanceConfig;
  const classTeacherOf = overview?.classTeacherOf || [];
  const assignedSubjects = overview?.assignedSubjects || [];

  return (
    <div className="p-4 space-y-4 pb-36">
      {/* Teacher Hero & Quick GPS Attendance */}
      <div className="bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 text-white rounded-3xl p-4 shadow-md space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold text-emerald-300">
              Faculty Portal
            </span>
            <h2 className="text-lg font-black leading-tight mt-0.5">
              {staff?.name || user?.name}
            </h2>
            <p className="text-[11px] text-emerald-200/80 font-medium">
              {staff?.designation || 'Teacher'}
              {staff?.employeeCode ? ` • ${staff.employeeCode}` : ''}
            </p>
          </div>
          <Link
            to="/attendance"
            className="inline-flex items-center gap-1 text-[11px] font-bold bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full border border-white/20"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-emerald-300" />
            <span>Calendar</span>
          </Link>
        </div>

        {/* Today's Attendance Status & 1-Tap GPS Button */}
        <div className="bg-black/25 rounded-2xl p-3 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-emerald-200">
              Today ({todayAtt?.date})
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <MapPin className="w-3 h-3 text-emerald-300" />
              {attConfig?.isConfigured
                ? `${attConfig.radiusMeters || 50}m radius`
                : 'Location not set'}
            </span>
          </div>

          <LocationGuardBanner config={attConfig} />

          {todayAtt?.marked ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-emerald-300">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  {todayAtt.record?.status?.replace('_', ' ')} •{' '}
                  {todayAtt.record?.checkInTime
                    ? `In ${new Date(todayAtt.record.checkInTime).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : 'Marked'}
                  {todayAtt.record?.checkOutTime
                    ? ` • Out ${new Date(todayAtt.record.checkOutTime).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : ''}
                </span>
                <LiveWorkTimer
                  checkInTime={todayAtt.record?.checkInTime}
                  checkOutTime={todayAtt.record?.checkOutTime}
                  workingMinutes={todayAtt.record?.workingMinutes}
                  status={todayAtt.record?.status}
                />
              </div>
              {['PRESENT', 'HALF_DAY'].includes(todayAtt.record?.status) &&
                !todayAtt.record?.checkOutTime && (
                  <button
                    type="button"
                    disabled={marking || isExpired}
                    onClick={() => handleGeoAction('CHECK_OUT')}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{marking ? 'Checking Out...' : 'Check Out'}</span>
                  </button>
                )}
            </div>
          ) : todayAtt?.dayStatus === 'HOLIDAY' || todayAtt?.dayStatus === 'SUNDAY_OFF' ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
              <Sun className="w-4 h-4 text-amber-300 flex-shrink-0" />
              <span>
                {todayAtt.dayStatus === 'HOLIDAY'
                  ? `Holiday: ${todayAtt.overrideTitle || 'School Closed'}`
                  : 'Sunday (Weekly Off)'}
              </span>
            </div>
          ) : (
            <button
              type="button"
              disabled={marking || isExpired || !attConfig?.isConfigured}
              onClick={() => handleGeoAction('CHECK_IN')}
              className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              {isExpired ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Locked (Expired)</span>
                </>
              ) : marking ? (
                <span>Checking GPS & Working Hours...</span>
              ) : (
                <>
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Check In (GPS)</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Class Teacher Section */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-900">Class Teacher Assignment</h3>
              <p className="text-[10px] text-slate-500">
                Manage students in your assigned class
              </p>
            </div>
          </div>
          {classTeacherOf.length > 0 && (
            <Link
              to="/teacher/my-class"
              className="text-xs font-extrabold text-emerald-700 hover:underline inline-flex items-center gap-0.5"
            >
              <span>Open</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {classTeacherOf.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">
            You are not assigned as Class Teacher for any class yet.
          </p>
        ) : (
          <div className="space-y-2">
            {classTeacherOf.map((cls) => (
              <Link
                key={cls.id}
                to="/teacher/my-class"
                className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200 hover:bg-emerald-50 transition-colors"
              >
                <div>
                  <span className="text-xs font-black text-emerald-950 block">
                    {cls.name} - {cls.section}
                  </span>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    {cls.studentCount} Admitted Students • Tap to view & update
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-600" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Assigned Classes & Subjects */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-black text-slate-900">Assigned Subjects & Classes</h3>
            <p className="text-[10px] text-slate-500">
              {assignedSubjects.length} Teaching Assignments
            </p>
          </div>
        </div>

        {assignedSubjects.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">No subject assignments found.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {assignedSubjects.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80"
              >
                <div>
                  <span className="text-xs font-extrabold text-slate-900 block">
                    {a.subject?.name || 'Subject'}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {a.classRoom
                      ? `${a.classRoom.name} - ${a.classRoom.section}`
                      : 'Classroom'}
                  </span>
                </div>
                {a.subject?.code && (
                  <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                    {a.subject.code}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* My Profile Summary */}
      {staff && (
        <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs space-y-2 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-slate-600" />
              <h3 className="font-black text-slate-900">My Profile</h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
              <Smartphone className="w-3 h-3" />
              {staff.hasRegisteredDevice ? 'Phone Bound' : 'Not Bound'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <span className="text-[10px] text-slate-400 block">Email</span>
              <span className="font-semibold text-slate-800 break-all">{staff.email || 'N/A'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Phone</span>
              <span className="font-mono font-semibold text-slate-800">{staff.phone}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Department</span>
              <span className="font-semibold text-slate-800">{staff.department || 'General'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Qualification</span>
              <span className="font-semibold text-slate-800">{staff.qualification || 'N/A'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboardSection;
